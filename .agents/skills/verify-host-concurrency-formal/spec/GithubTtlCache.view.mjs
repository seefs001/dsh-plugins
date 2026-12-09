export const title = "GitHub Panel TtlCache (Fixed: Generation, Epoch, Raw Inflight, DeletePrefix)"

export const colors = {
  idle: "blue",
  loading: "purple",
  ready: "teal",
  cleared: "tan",
  broken: "orange",
}

const flags = (v) => ({
  stale: v.cacheVal > 0 && v.cacheVal < v.maxCommitted,
  strict: v.strictWaiter === "got_stale_on_err",
  resurrect: v.cleared && v.cacheVal > 0,
  deleteResurrect: v.prefixDeleted && !(v.f2StartedAfterDelete && v.f2State === "done") && v.cacheVal > 0,
})

export const group = (v) => {
  const f = flags(v)
  if (f.stale || f.strict || f.resurrect || f.deleteResurrect) return "broken"
  if (v.cleared) return "cleared"
  if (v.f1State === "bg" || v.f1State === "norm" || v.f2State === "inflight") return "loading"
  if (v.cacheFresh) return "ready"
  return "idle"
}

export const state = (v) => {
  const f = flags(v)
  if (f.stale || f.strict || f.resurrect || f.deleteResurrect) {
    const tags = []
    if (f.stale) tags.push("Stale v1 overwrote fresh v2")
    if (f.strict) tags.push("Strict caller got stale on error")
    if (f.resurrect) tags.push("Cleared cache resurrected")
    if (f.deleteResurrect) tags.push("Deleted prefix resurrected")
    return tags.join(" + ")
  }

  if (v.cleared) {
    const active = v.f1State === "bg" || v.f1State === "norm" || v.f2State === "inflight"
    return active ? "Cleared, fetch still settling" : "Cleared and empty"
  }

  if (v.prefixDeleted && v.cacheVal === 0) {
    const active = v.f1State === "bg" || v.f1State === "norm" || v.f2State === "inflight"
    return active ? "Prefix deleted, old fetch settling" : "Prefix deleted and empty"
  }

  if (v.f1State === "bg" && v.f2State === "idle") {
    return v.strictWaiter === "waiting_f1"
      ? "SWR refreshing, strict caller joined"
      : "SWR refreshing in background"
  }

  if (v.f1State === "norm" && v.f2State === "idle") {
    return "Normal load in flight"
  }

  if ((v.f1State === "bg" || v.f1State === "norm") && v.f2State === "done" && v.cacheVal === 2) {
    return "Fresh v2 cached, old load settling"
  }

  if (v.f1State === "bg" || v.f1State === "norm" || v.f2State === "inflight") {
    return "Old load + force refresh racing"
  }

  if (v.cacheFresh) return "Fresh entry cached"
  if (v.strictWaiter === "got_error") return "Expired v1 cached (strict got error)"
  return "Expired v1 cached"
}

export const step = (action, from, to) => {
  switch (action) {
    case "StartSwrRevalidate": return "SWR caller starts background refresh"
    case "StartNormalLoad": return "caller starts normal load"
    case "StrictCallerCoalesce": return "strict caller joins raw inflight"
    case "AbortStrictCaller": return "strict caller aborts"
    case "StartForceRefresh": return "force refresh bumps epoch"
    case "CompleteF1Success":
      if (to.cleared || to.prefixDeleted || to.cacheVal === 2) return "stale load skipped (epoch/gen mismatch)"
      return "load commits fresh value"
    case "FailF1":
      if (to.strictWaiter === "got_error") return "raw inflight rejects strict caller"
      return "in-flight load fails"
    case "CompleteForceRefresh":
      if (to.cleared || (to.prefixDeleted && !to.f2StartedAfterDelete)) return "force refresh skipped (epoch/gen mismatch)"
      return "force refresh commits fresh v2"
    case "FailForceRefresh": return "force refresh fails"
    case "DeletePrefix": return "deletePrefix invalidates inflight & epoch"
    case "ClearCache": return "clear() increments generation"
    case "Done": return "quiescent"
    default: return action
  }
}
