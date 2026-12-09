export const title = "Task Board Runtime Tracker Fixed (Overlay Attention, Deferred Ready, Clean Dispose)"

export const colors = {
  running: "blue",
  waiting: "purple",
  ready: "teal",
  error: "yellow",
  disposed: "tan",
  broken: "orange",
}

const snapshotOf = (v) => {
  if (v.attnPending === "active") return "approval"
  if (v.agentState === "running" || v.waitSub === "waiting") return "running"
  if (v.entry === "running") return "idle"
  return v.entry
}

const breaksReady = (v) =>
  v.turnOutcome === "completed" &&
  v.attnPending !== "active" &&
  v.agentState === "idle" &&
  v.waitSub !== "waiting" &&
  !(snapshotOf(v) === "ready" && v.readyNotified)

const breaksError = (v) =>
  v.turnOutcome === "errored" &&
  v.attnPending !== "active" &&
  v.agentState === "idle" &&
  !(snapshotOf(v) === "error" && v.errorNotified)

const breaksDisposed = (v) =>
  v.agentState === "disposed" && snapshotOf(v) === "approval"

export const group = (v) => {
  if (breaksReady(v) || breaksError(v) || breaksDisposed(v)) return "broken"
  if (v.agentState === "disposed") return "disposed"
  if (v.attnPending === "active" || v.waitSub === "waiting") return "waiting"
  if (v.entry === "ready") return "ready"
  if (v.entry === "error") return "error"
  return "running"
}

export const state = (v) => {
  if (breaksReady(v)) return "Broken: ready lost"
  if (breaksError(v)) return "Broken: error lost"
  if (breaksDisposed(v)) return "Broken: disposed stuck in approval"

  if (v.agentState === "disposed") return "Disposed (cleared)"

  if (v.attnPending === "active") {
    if (v.pendingReady) return "Approval active (ready deferred)"
    if (v.waitSub === "waiting") return "Approval active (subagents running)"
    if (v.turnOutcome === "errored") return "Approval active (error preserved)"
    return "Awaiting approval"
  }

  if (v.waitSub === "waiting") return "Waiting for subagents"
  if (v.agentState === "running") {
    return v.agentErrorEmitted ? "Running (error preserved)" : "Turn running"
  }
  if (v.entry === "ready") return "Turn ready (notified)"
  if (v.entry === "error") return "Turn errored (needs attention)"
  return "Idle (subagent wait failed)"
}

export const step = (action) => {
  switch (action) {
    case "ApprovalRequested": return "approval prompt opens"
    case "ApprovalMicrotaskSettles": return "approval settles"
    case "AgentError": return "agent emits error"
    case "TurnEndNormalNoSubagents": return "turn ends normally"
    case "TurnEndNormalWithSubagents": return "turn ends with subagents"
    case "SubagentWaitResolves": return "subagents finish"
    case "SubagentWaitRejects": return "subagent wait rejects"
    case "TurnEndAbnormalError": return "turn ends with error"
    case "AgentDisposed": return "agent is disposed"
    case "Done": return "quiescent"
    default: return action
  }
}
