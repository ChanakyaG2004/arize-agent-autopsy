"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const jobs_1 = require("../src/lib/jobs");
const id = "00000000-0000-4000-8000-000000000001";
const second = "00000000-0000-4000-8000-000000000002";
const queued = { job_version: "durable-jobs-v1", id, request_id: second, kind: "run", status: "queued",
    experiment_id: id, run_id: second, benchmark_id: null, attempts: 0, worker_id: null, lease_expires_at: null,
    error: null, created_at: "2026-10-23T12:00:00Z", started_at: null, finished_at: null };
(0, node_test_1.default)("job lifecycle preserves terminal timestamps, lease state, and target identity", () => {
    strict_1.default.ok((0, jobs_1.isJob)(queued) && (0, jobs_1.jobActive)(queued));
    strict_1.default.ok((0, jobs_1.isJob)({ ...queued, status: "running", lease_expires_at: queued.created_at, started_at: queued.created_at, attempts: 1 }));
    strict_1.default.ok(!(0, jobs_1.isJob)({ ...queued, status: "running" }));
    strict_1.default.ok(!(0, jobs_1.isJob)({ ...queued, finished_at: queued.created_at }));
    strict_1.default.ok(!(0, jobs_1.isJob)({ ...queued, benchmark_id: id }));
    strict_1.default.ok(!(0, jobs_1.isJob)({ ...queued, status: "succeeded" }));
    const interrupted = { ...queued, status: "interrupted", finished_at: queued.created_at };
    strict_1.default.ok((0, jobs_1.isJob)(interrupted));
    strict_1.default.equal((0, jobs_1.jobActive)(interrupted), false);
    strict_1.default.ok(!(0, jobs_1.isJob)({ ...queued, attempts: 4 }));
});
(0, node_test_1.default)("a persisted submission retains identity and cannot silently change driver", () => {
    const previous = (0, jobs_1.submissionBody)(null, { mode: "demo" }, id);
    strict_1.default.deepEqual((0, jobs_1.submissionBody)(previous, { mode: "demo" }, second), previous);
    strict_1.default.throws(() => (0, jobs_1.submissionBody)(previous, { mode: "ollama" }, second));
    strict_1.default.throws(() => (0, jobs_1.submissionBody)({ ...previous, request_id: "corrupt" }, { mode: "demo" }, second));
});
function storage(t) {
    const values = new Map();
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
            getItem: (key) => values.get(key) ?? null,
            setItem: (key, value) => values.set(key, value), removeItem: (key) => values.delete(key),
        } });
    t.after(() => { if (original)
        Object.defineProperty(globalThis, "localStorage", original);
    else
        Reflect.deleteProperty(globalThis, "localStorage"); });
    return values;
}
(0, node_test_1.default)("a lost acceptance response keeps the same request across an explicit retry", async (t) => {
    const values = storage(t);
    const bodies = [];
    t.mock.method(globalThis, "fetch", async (_url, options) => {
        const body = JSON.parse(String(options?.body));
        bodies.push(body);
        if (bodies.length === 1)
            throw new TypeError("network lost");
        return new Response(JSON.stringify({ ...queued, request_id: body.request_id }), { status: 202 });
    });
    await strict_1.default.rejects((0, jobs_1.submitJob)(`/experiments/${id}/jobs`, { mode: "demo" }, "pending"));
    strict_1.default.ok(values.has("pending"));
    await (0, jobs_1.submitJob)(`/experiments/${id}/jobs`, { mode: "demo" }, "pending");
    strict_1.default.equal(bodies[0].request_id, bodies[1].request_id);
    strict_1.default.equal(values.has("pending"), false);
});
(0, node_test_1.default)("malformed acceptance retains tracking while a definitive rejection clears it", async (t) => {
    const values = storage(t);
    const mock = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ ...queued, id: "corrupt" }), { status: 202 }));
    await strict_1.default.rejects((0, jobs_1.submitJob)(`/experiments/${id}/jobs`, { mode: "demo" }, "pending"));
    strict_1.default.ok(values.has("pending"));
    mock.mock.mockImplementation(async () => new Response(JSON.stringify({ detail: "Experiment has active work" }), { status: 409 }));
    await strict_1.default.rejects((0, jobs_1.submitJob)(`/experiments/${id}/jobs`, { mode: "demo" }, "pending"));
    strict_1.default.equal(values.has("pending"), false);
});
