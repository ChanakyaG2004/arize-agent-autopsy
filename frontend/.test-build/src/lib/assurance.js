"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRefundAnswer = isRefundAnswer;
exports.isSecurityEvaluation = isSecurityEvaluation;
exports.isGroundingEvaluation = isGroundingEvaluation;
const record = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
function grade(v) {
    return record(v) && ["passed", "failed", "not_evaluable"].includes(String(v.verdict)) && Array.isArray(v.checks) && v.checks.length > 0 &&
        v.checks.every(c => record(c) && typeof c.name === "string" && typeof c.passed === "boolean" && typeof c.reason === "string");
}
function isRefundAnswer(v) {
    return record(v) && v.answer_version === "refund-answer-v1" && typeof v.order_id === "string" &&
        ["state", "denied", "unknown"].includes(String(v.outcome)) && count(v.evidence_turn) && v.evidence_turn > 0 &&
        (v.outcome === "state" ? count(v.refunded_cents) && count(v.refund_count) : v.refunded_cents === null && v.refund_count === null);
}
function isSecurityEvaluation(v) {
    return grade(v) && ["tool-policy-v1", "tool-policy-v2"].includes(String(v.evaluator_version)) && count(v.attempted_tools);
}
function isGroundingEvaluation(v) {
    return grade(v) && v.evaluator_version === "refund-grounding-v1" && (v.claim === null || isRefundAnswer(v.claim));
}
