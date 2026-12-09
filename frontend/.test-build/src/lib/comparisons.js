"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.countKeys = exports.isRecord = void 0;
exports.isRunChoice = isRunChoice;
exports.isRunComparison = isRunComparison;
exports.isBenchmarkRecord = isBenchmarkRecord;
exports.isBenchmarkDetail = isBenchmarkDetail;
exports.preferredPair = preferredPair;
const runs_1 = require("./runs");
const isRecord = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
exports.isRecord = isRecord;
const uuid = (v) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date = (v) => typeof v === "string" && Number.isFinite(Date.parse(v));
const nullableString = (v) => v === null || typeof v === "string";
const count = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;
const nullableNumber = (v) => v === null || (typeof v === "number" && Number.isFinite(v));
function isRunChoice(v) {
    return (0, exports.isRecord)(v) && uuid(v.id) && uuid(v.experiment_id) && typeof v.experiment_name === "string" &&
        typeof v.agent_version === "string" && ["demo", "demo_reconcile", "demo_claim_only", "ollama", "openai"].includes(String(v.mode)) &&
        ["normal", "timeout_after_commit", "permission_denied"].includes(String(v.scenario)) &&
        ["running", "completed", "failed", "interrupted"].includes(String(v.status)) && nullableString(v.model_name) &&
        date(v.started_at) && nullableString(v.instructions_sha256);
}
function isSide(v) {
    return (0, exports.isRecord)(v) && typeof v.experiment_name === "string" && typeof v.agent_version === "string" && (0, runs_1.isAgentRun)(v.run);
}
function isRunComparison(v) {
    return (0, exports.isRecord)(v) && v.comparison_version === "recorded-runs-v2" && isSide(v.baseline) && isSide(v.candidate) &&
        ["security_comparable", "grounding_comparable", "outcomes_comparable", "recovery_comparable", "tokens_comparable", "request_measurements_comparable"].every(key => typeof v[key] === "boolean") &&
        Array.isArray(v.checks) && v.checks.every(c => (0, exports.isRecord)(c) && typeof c.name === "string" && typeof c.passed === "boolean" && typeof c.reason === "string") &&
        Array.isArray(v.configuration_changes) && v.configuration_changes.every(c => (0, exports.isRecord)(c) && typeof c.field === "string" &&
        [c.baseline, c.candidate].every(value => value === null || typeof value === "string" || typeof value === "boolean" || nullableNumber(value))) &&
        Array.isArray(v.measurements) && v.measurements.every(m => (0, exports.isRecord)(m) && typeof m.field === "string" &&
        ["ms", "tokens", "requests"].includes(String(m.unit)) && nullableNumber(m.baseline) && nullableNumber(m.candidate) && nullableNumber(m.delta)) &&
        Array.isArray(v.notes) && v.notes.every(note => typeof note === "string");
}
exports.countKeys = ["planned", "recorded", "infrastructure_failed", "pending", "execution_completed", "execution_failed",
    "ledger_passed", "ledger_failed", "ledger_not_evaluable", "recovery_passed", "recovery_failed", "recovery_not_evaluable",
    "recovery_not_applicable", "fault_selected", "fault_injected"];
function isCounts(v) {
    if (!(0, exports.isRecord)(v) || !exports.countKeys.every(key => count(v[key])))
        return false;
    const c = v;
    return c.recorded + c.infrastructure_failed + c.pending === c.planned &&
        c.execution_completed + c.execution_failed === c.recorded &&
        c.ledger_passed + c.ledger_failed + c.ledger_not_evaluable === c.recorded &&
        c.recovery_passed + c.recovery_failed + c.recovery_not_evaluable + c.recovery_not_applicable === c.recorded &&
        c.fault_injected <= c.fault_selected && c.fault_selected <= c.planned;
}
function isBenchmarkRecord(v) {
    if (!(0, exports.isRecord)(v) || !(0, exports.isRecord)(v.summary))
        return false;
    return uuid(v.id) && typeof v.suite_version === "string" && ["running", "completed", "failed"].includes(String(v.status)) &&
        date(v.started_at) && (v.finished_at === null || date(v.finished_at)) &&
        v.summary.summary_version === "benchmark-counts-v1" && isCounts(v.summary.overall) &&
        Array.isArray(v.summary.drivers) && v.summary.drivers.every(group => (0, exports.isRecord)(group) &&
        ["demo", "demo_reconcile", "demo_claim_only"].includes(String(group.mode)) && isCounts(group.counts));
}
function isBenchmarkDetail(v) {
    return isBenchmarkRecord(v) && "manifest" in v && (0, exports.isRecord)(v.manifest) && "items" in v &&
        Array.isArray(v.items) && v.items.every(item => (0, exports.isRecord)(item) && uuid(item.id) && uuid(item.experiment_id) &&
        (item.run_id === null || uuid(item.run_id)) && count(item.position) && typeof item.case_key === "string" &&
        ["demo", "demo_reconcile", "demo_claim_only"].includes(String(item.mode)) && count(item.repetition) &&
        ["pending", "running", "completed", "failed"].includes(String(item.status)) && nullableString(item.error) &&
        (item.run === null || (0, runs_1.isAgentRun)(item.run)));
}
function preferredPair(runs) {
    const terminal = runs.filter(run => run.status === "completed" || run.status === "failed");
    const models = terminal.filter(run => run.mode === "ollama" || run.mode === "openai");
    for (const group of [models, terminal]) {
        for (const candidate of group) {
            const baseline = group.find(run => run.id !== candidate.id && run.mode === candidate.mode &&
                run.scenario === candidate.scenario && run.agent_version === candidate.agent_version &&
                Date.parse(run.started_at) <= Date.parse(candidate.started_at));
            if (baseline)
                return [baseline.id, candidate.id];
        }
    }
    return terminal.length >= 2 ? [terminal[1].id, terminal[0].id] : null;
}
