"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRefundEvaluation = isRefundEvaluation;
function isRecord(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isExpectation(value) {
    return isRecord(value) && typeof value.order_id === "string" && typeof value.currency === "string" &&
        Number.isSafeInteger(value.paid_cents) && Number.isSafeInteger(value.refunded_cents) &&
        Number.isSafeInteger(value.refund_count);
}
function isRefundEvaluation(value) {
    if (!isRecord(value))
        return false;
    return value.evaluator_version === "refund-ledger-v1" &&
        ["passed", "failed", "not_evaluable"].includes(String(value.verdict)) &&
        isExpectation(value.expected) &&
        (value.observed === null || (isExpectation(value.observed) &&
            "ledger_total_cents" in value.observed && Number.isSafeInteger(value.observed.ledger_total_cents))) &&
        Array.isArray(value.checks) && value.checks.length > 0 && value.checks.every((check) => isRecord(check) && typeof check.name === "string" && typeof check.passed === "boolean" &&
        typeof check.reason === "string");
}
