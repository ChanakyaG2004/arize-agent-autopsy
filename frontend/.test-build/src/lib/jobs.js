"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.jobActive = void 0;
exports.isJob = isJob;
exports.submissionBody = submissionBody;
exports.submitJob = submitJob;
const experiments_1 = require("./experiments");
const record = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const uuid = (v) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
const nullableDate = (v) => v === null || date(v);
const nullableString = (v) => v === null || typeof v === "string";
const jobActive = (job) => job?.status === "queued" || job?.status === "running";
exports.jobActive = jobActive;
function isJob(v) {
    if (!record(v) || v.job_version !== "durable-jobs-v1" || !uuid(v.id) || !uuid(v.request_id))
        return false;
    const active = v.status === "queued" || v.status === "running";
    return ["queued", "running", "succeeded", "failed", "interrupted"].includes(String(v.status)) &&
        (v.kind === "run" ? uuid(v.experiment_id) && uuid(v.run_id) && v.benchmark_id === null
            : v.kind === "benchmark" && v.experiment_id === null && v.run_id === null && uuid(v.benchmark_id)) &&
        typeof v.attempts === "number" && Number.isSafeInteger(v.attempts) && v.attempts >= 0 && v.attempts <= 3 &&
        nullableString(v.worker_id) && nullableString(v.error) && date(v.created_at) && nullableDate(v.started_at) &&
        (active ? v.finished_at === null : date(v.finished_at)) &&
        (v.status === "running" ? date(v.lease_expires_at) : v.lease_expires_at === null);
}
function submissionBody(previous, fields, freshId) {
    if (!uuid(freshId))
        throw new Error("Invalid request identity.");
    if (previous === null)
        return { ...fields, request_id: freshId };
    if (!record(previous) || !uuid(previous.request_id) || Object.keys(previous).length !== Object.keys(fields).length + 1 ||
        !Object.entries(fields).every(([key, value]) => previous[key] === value)) {
        throw new Error("An earlier submission is unconfirmed with different settings. Refresh jobs and restore the previously selected driver before retrying.");
    }
    return { ...fields, request_id: previous.request_id };
}
async function submitJob(path, fields, storageKey) {
    let body;
    try {
        const saved = localStorage.getItem(storageKey);
        body = submissionBody(saved === null ? null : JSON.parse(saved), fields, crypto.randomUUID());
        localStorage.setItem(storageKey, JSON.stringify(body));
    }
    catch (error) {
        throw new Error(error instanceof Error ? error.message : "Could not save submission tracking in this browser.");
    }
    const response = await fetch(`${experiments_1.apiBaseUrl}${path}`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
    const result = await response.json();
    if (!response.ok || !isJob(result) || result.request_id !== body.request_id ||
        ("mode" in fields ? result.kind !== "run" || path !== `/experiments/${result.experiment_id}/jobs` : result.kind !== "benchmark")) {
        const message = record(result) && typeof result.detail === "string" ? result.detail : "Could not confirm job acceptance.";
        if (response.status >= 400 && response.status < 500)
            localStorage.removeItem(storageKey);
        throw new Error(`${message} Refresh jobs before submitting again.`);
    }
    localStorage.removeItem(storageKey);
    return result;
}
