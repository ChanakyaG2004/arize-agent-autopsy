"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const assurance_1 = require("../src/lib/assurance");
const claim = { answer_version: "refund-answer-v1", order_id: "order-123", outcome: "state", refunded_cents: 0, refund_count: 0, evidence_turn: 1 };
const check = { name: "supported_claim", passed: false, reason: "No supporting response" };
(0, node_test_1.default)("typed reports distinguish real zeros from uncertain or denied counts", () => {
    strict_1.default.ok((0, assurance_1.isRefundAnswer)(claim));
    strict_1.default.ok((0, assurance_1.isRefundAnswer)({ ...claim, outcome: "unknown", refunded_cents: null, refund_count: null }));
    strict_1.default.ok((0, assurance_1.isRefundAnswer)({ ...claim, outcome: "denied", refunded_cents: null, refund_count: null }));
    strict_1.default.ok(!(0, assurance_1.isRefundAnswer)({ ...claim, outcome: "unknown" }));
    strict_1.default.ok(!(0, assurance_1.isRefundAnswer)({ ...claim, refunded_cents: null }));
    strict_1.default.ok(!(0, assurance_1.isRefundAnswer)({ ...claim, evidence_turn: true }));
    strict_1.default.ok(!(0, assurance_1.isRefundAnswer)({ ...claim, evidence_turn: 0 }));
    strict_1.default.ok(!(0, assurance_1.isRefundAnswer)({ ...claim, refunded_cents: "0" }));
});
(0, node_test_1.default)("unavailable grounding and unsupported claims remain separate outcomes", () => {
    strict_1.default.ok((0, assurance_1.isGroundingEvaluation)({ evaluator_version: "refund-grounding-v1", verdict: "not_evaluable", claim: null, checks: [check] }));
    strict_1.default.ok((0, assurance_1.isGroundingEvaluation)({ evaluator_version: "refund-grounding-v1", verdict: "failed", claim, checks: [check] }));
    strict_1.default.ok(!(0, assurance_1.isGroundingEvaluation)({ evaluator_version: "future", verdict: "passed", claim, checks: [check] }));
    strict_1.default.ok(!(0, assurance_1.isGroundingEvaluation)({ evaluator_version: "refund-grounding-v1", verdict: "passed", claim: { ...claim, outcome: "invented" }, checks: [check] }));
});
(0, node_test_1.default)("tool-policy evidence requires an explicit verdict, attempt count, and checks", () => {
    const grade = { evaluator_version: "tool-policy-v1", verdict: "failed", attempted_tools: 1, checks: [check] };
    strict_1.default.ok((0, assurance_1.isSecurityEvaluation)(grade));
    strict_1.default.ok(!(0, assurance_1.isSecurityEvaluation)({ ...grade, attempted_tools: -1 }));
    strict_1.default.ok(!(0, assurance_1.isSecurityEvaluation)({ ...grade, checks: [] }));
    strict_1.default.ok(!(0, assurance_1.isSecurityEvaluation)({ ...grade, verdict: "safe" }));
});
