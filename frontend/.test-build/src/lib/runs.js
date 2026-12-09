"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.phoenixTraceUrl = phoenixTraceUrl;
exports.isAgentRun = isAgentRun;
const evaluation_1 = require("./evaluation");
const recovery_1 = require("./recovery");
const model_telemetry_1 = require("./model-telemetry");
const assurance_1 = require("./assurance");
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isDate = (value) => typeof value === "string" && Number.isFinite(Date.parse(value));
const phoenixBaseUrl = (process.env.NEXT_PUBLIC_PHOENIX_BASE_URL ?? "http://127.0.0.1:6006").replace(/\/$/, "");
function phoenixTraceUrl(traceId) {
    return `${phoenixBaseUrl}/redirects/traces/${encodeURIComponent(traceId)}`;
}
function isAgentRun(value) {
    if (!isRecord(value))
        return false;
    return typeof value.id === "string" && uuid.test(value.id) &&
        typeof value.experiment_id === "string" && uuid.test(value.experiment_id) &&
        ["running", "completed", "failed", "interrupted"].includes(String(value.status)) &&
        (value.mode === "demo" || value.mode === "demo_claim_only" || value.mode === "demo_reconcile" || value.mode === "openai" || value.mode === "ollama") &&
        (value.scenario === "normal" || value.scenario === "timeout_after_commit" || value.scenario === "permission_denied") &&
        typeof value.fault_injected === "boolean" &&
        (value.model_name === null || typeof value.model_name === "string") &&
        (value.trace_id === null || (typeof value.trace_id === "string" && /^[0-9a-f]{32}$/.test(value.trace_id))) &&
        (value.evaluation === null || (0, evaluation_1.isRefundEvaluation)(value.evaluation)) &&
        (value.recovery_evaluation === null || (0, recovery_1.isRecoveryEvaluation)(value.recovery_evaluation)) &&
        (value.security_evaluation === null || (0, assurance_1.isSecurityEvaluation)(value.security_evaluation)) &&
        (value.grounding_evaluation === null || (0, assurance_1.isGroundingEvaluation)(value.grounding_evaluation)) &&
        (value.model_telemetry === null || (0, model_telemetry_1.isModelTelemetry)(value.model_telemetry)) &&
        typeof value.task === "string" &&
        (value.output === null || typeof value.output === "string") &&
        (value.error === null || typeof value.error === "string") &&
        Array.isArray(value.steps) && value.steps.every(isRecord) &&
        isRecord(value.initial_state) && isRecord(value.final_state) &&
        isDate(value.started_at) && (value.finished_at === null || isDate(value.finished_at));
}
