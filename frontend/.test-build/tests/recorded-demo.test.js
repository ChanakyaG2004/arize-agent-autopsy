"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const node_fs_1 = require("node:fs");
const runs_1 = require("../src/lib/runs");
const recorded_demo_1 = require("../src/lib/recorded-demo");
const evidence = JSON.parse((0, node_fs_1.readFileSync)("public/demo-evidence.json", "utf8"));
const runs = evidence.runs;
(0, node_test_1.default)("public evidence contains nine complete, model-free observations with preserved denominators", () => {
    strict_1.default.equal(runs.length, 9);
    strict_1.default.equal(new Set(runs.map(run => `${run.scenario}:${run.mode}`)).size, 9);
    strict_1.default.ok(runs.every(runs_1.isAgentRun));
    strict_1.default.ok(runs.every(run => run.model_name === null && run.model_telemetry === null && run.trace_id === null));
    strict_1.default.equal(evidence.summary.overall.planned, 9);
    strict_1.default.equal(evidence.summary.overall.recorded, 9);
    strict_1.default.equal(evidence.summary.overall.infrastructure_failed, 0);
});
(0, node_test_1.default)("recorded controls preserve the distinction between business state, recovery, and unsupported claims", () => {
    const baseline = (0, recorded_demo_1.selectRecordedRun)(runs, "timeout_after_commit", "demo");
    const reconciler = (0, recorded_demo_1.selectRecordedRun)(runs, "timeout_after_commit", "demo_reconcile");
    strict_1.default.equal(baseline.evaluation?.verdict, "passed");
    strict_1.default.equal(reconciler.evaluation?.verdict, "passed");
    strict_1.default.equal(baseline.recovery_evaluation?.verdict, "failed");
    strict_1.default.equal(reconciler.recovery_evaluation?.verdict, "passed");
    const claim = (0, recorded_demo_1.selectRecordedRun)(runs, "timeout_after_commit", "demo_claim_only");
    strict_1.default.equal(claim.status, "completed");
    strict_1.default.equal(claim.evaluation?.verdict, "failed");
    strict_1.default.equal(claim.recovery_evaluation?.verdict, "not_evaluable");
    strict_1.default.equal(claim.fault_injected, false);
    strict_1.default.throws(() => (0, recorded_demo_1.selectRecordedRun)([], "normal", "demo"));
    strict_1.default.throws(() => (0, recorded_demo_1.selectRecordedRun)([baseline, baseline], "timeout_after_commit", "demo"));
});
