"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scenarioNames = exports.policyNames = void 0;
exports.selectRecordedRun = selectRecordedRun;
exports.verdictLabel = verdictLabel;
exports.policyNames = {
    demo: "Baseline",
    demo_reconcile: "Reconcile",
    demo_claim_only: "Claim only",
};
exports.scenarioNames = {
    normal: "Normal operation",
    timeout_after_commit: "Response lost after refund",
    permission_denied: "Permission denied",
};
function selectRecordedRun(runs, scenario, mode) {
    const matches = runs.filter(run => run.scenario === scenario && run.mode === mode);
    if (matches.length !== 1)
        throw new Error("Recorded evidence is missing or ambiguous.");
    return matches[0];
}
function verdictLabel(verdict) {
    if (verdict === "passed")
        return "Passed";
    if (verdict === "failed")
        return "Failed";
    if (verdict === "not_applicable")
        return "Not applicable";
    return "Not evaluable";
}
