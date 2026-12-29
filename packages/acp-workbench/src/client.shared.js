window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.shared.js',
  factory() {
    const en = {
      startWithPort: "Run with loopback port", confirmPort: "Assign a free loopback port to PASEO_PORT with HOST=127.0.0.1 and start this command?",
      watchPort: "Watch port", unwatchPort: "Stop watching", portPending: "Waiting for port", portCheckAgain: "Retrying port check",
      portAccepts: "TCP connection accepted", portRefused: "TCP connection refused", portTimeout: "No TCP response", portFailed: "Port check unavailable",
      portHint: "Checks TCP connectivity on the assigned loopback port.", refreshComparison: "Refresh comparison", commitScope: "Branch commits",
      commitStart: "Commit to review", commitEnd: "Through commit", chooseCommit: "Choose a commit", commitOnly: "Just this commit", rangeSize: "{n} commits",
      commitHint: "Shows Git history from the first commit’s parent through the selected commit.",
      noBranchCommits: "No commits after this base. Choose an earlier base branch to look further back.", commitTruncated: "Showing the newest {n} commits.",
      commitMissing: "The selected commits no longer form one first-parent range. Choose a commit again.",
      commitHeadMoved: "The branch head changed while reading commits. Refresh the comparison.", commitVersion: "Committed file · {sha}",
      recordedFile: "File on disk now", recordedLocation: "Opens the current file on disk at the recorded line.", reportedHits: "Go to search results ({n})",
      moreTargets: "Show more locations", lineGone: "Line {n} no longer exists in this file.", fileStart: "Read from the first line",
      fileChanged: "The file changed while reading. Reopen its location to reload.", beforeFile: "View old side", beforeAt: "View old {path} at line {n}",
      beforePatch: "Old lines in this patch", beforeWhole: "Deleted text from this patch",
      beforeHint: "Captured patch lines with line numbers from the old file.", beforeFull: "Read full old version",
      beforeNone: "This patch has no old text lines.", beforeIndex: "Old side · Git index", beforeCommit: "Old side · commit {sha}",
      beforeSnapshot: "Read-only Git snapshot.", beforeIndexHint: "Read-only Git index snapshot.", beforeGap: "Old lines {from}–{to} are not in the patch.",
      beforeLimited: "Exact old commit unavailable; showing captured patch lines only.", reviewFile: "View file", reviewIndex: "Staged version (Git index)",
      reviewDisk: "Current checkout file", reviewAt: "View {path} at line {n}", reviewFull: "Open in Files sidebar",
      reviewDeleted: "Deleted in this comparison.", reviewStale: "This file no longer matches the patch. Refresh the comparison.",
      reviewPath: "Cannot locate this file in the reviewed checkout.", reviewEmpty: "Empty file", reviewPatch: "Copyable patch", reviewNext: "Next lines",
      reviewPrev: "Previous lines", reviewBack: "Close file preview", reviewBinary: "No text lines to navigate.", cliTasks: "CLI tasks in this trace",
      cliTaskCount: "{n} launch calls", cliLaunchStatus: "Launch call: {status}", cliTask: "CLI task", cliOnly: "View task", cliAll: "Full trace",
      cliCalls: "{n} direct calls", cliProgress: "Task update", cliInput: "Task input", cliMedia: "{type} · see raw events", cliPreview: "Preview {type}",
      cliNoMedia: "The recorded content is unavailable.", cliLimit: "Excerpt only · see raw events", cliScope: "Direct CLI task activity (read-only).",
      cliOrigin: "From {task}", cliMissing: "Launch not in this trace: {task}", cliConflict: "Conflicting task IDs", permitRequested: "Permission requested",
      permitLive: "Needs approval", permitAllowed: "Allowed", permitAutomatic: "Allowed by preset", permitAutoBypass: "Bypassed automatically",
      permitDenied: "Denied", permitExpired: "Request expired", permitAnswered: "Decision recorded", callView: "Tool call display", compactCalls: "Overview",
      detailedCalls: "Individual calls", exploration: "Exploration", readCount: "Reads: {n}", searchCount: "Searches: {n}", webCount: "Web: {n}",
      distinctPaths: "Distinct read paths: {n}", groupCalls: "{n} calls",
      panelHint: "Configure local ACP CLI providers, inspect capabilities, and manage models shown in the DSH picker.", schedules: "Scheduled agents",
      schDescription: "Delivers instructions to a DSH conversation on schedule. Delivery does not wait for completion.", schNew: "Create schedule",
      schName: "Task name", schPrompt: "Instructions at delivery", schTarget: "Destination", schExisting: "An existing conversation (heartbeat)",
      schOnce: "Create a conversation on the first delivery", schFresh: "A fresh conversation at every delivery", schChoose: "Choose a conversation",
      schPreset: "DSH agent preset", schDefault: "Host default",
      schRouteHint: "Existing conversations keep their engine and directory. New ones use the project directory and DSH preset.", schTiming: "Repeat",
      schAfter: "Once, after a delay", schEvery: "At a fixed interval", schDaily: "Daily at a local time", schCron: "Cron in a time zone",
      schMinutes: "Minutes", schZone: "IANA time zone", schTime: "Local time", schExpr: "Cron (5 fields)",
      schConfirm: "Arm this schedule? Each delivery triggers an agent turn.", schUnknown: "No confirmation received. Refresh the list before trying again.",
      schEmpty: "No tasks target this project.", schRefresh: "Refresh schedules", schActive: "Active", schPaused: "Paused", schEnded: "Ended",
      schNext: "Next delivery", schDelivered: "Last delivery", schQueued: "Queued or running", schManage: "Manage task", schPause: "Pause", schResume: "Resume",
      schRun: "Deliver now", schRunConfirm: "Deliver these instructions now?",
      schIncomplete: "Enter a title, instructions, a valid time and an available destination.",
      schMissing: "This task was removed or changed. Refresh before retrying.", schFloor: "Can deliver again after",
      schBusy: "Delivery is already queued, or the minimum delivery interval has not elapsed.", schCadence: "Cadence", schHistory: "Delivery history",
      schNoHistory: "No saved deliveries yet.", schMore: "Earlier deliveries", schPruned: "Some older deliveries are unavailable.", schDelete: "Delete task",
      schDeleteConfirm: "Delete this task and its delivery history? Messages already delivered remain in their conversations.", termList: "Session terminals",
      termRetry: "Retry terminal list", termScope: "Terminals retained by DSH for this conversation.",
      termEmpty: "No terminal is retained for this conversation.", termAgent: "Started by agent", termUser: "Started by user",
      termAgentControl: "Agent control", termLost: "Terminal roster disconnected.", termMissing: "This terminal cannot be opened in its conversation.",
      scripts: "Project scripts",
      scriptsHint: "Commands in paseo.json run in the session sandbox. Services using $PASEO_PORT can launch with an assigned loopback port and TCP check.",
      scriptNone: "No named scripts in this checkout’s paseo.json.", scriptStart: "Run", scriptStop: "Stop process", scriptLog: "Read output",
      scriptTerminal: "Open terminal", scriptConfirm: "Run this command in a new DSH terminal?", stopScriptConfirm: "Stop this script and close its terminal?",
      scriptService: "Service", scriptTask: "Script", runHere: "Owner conversation", scriptUnavailable: "Terminal no longer retained", scriptExited: "Exited",
      scriptStopped: "Stopped", scriptRunning: "Running", scriptStarting: "Starting", scriptFailed: "Failed", scriptOwner: "Under manual control",
      noOutput: "No output retained", scriptRefresh: "Refresh scripts", scriptLoading: "Reading scripts…", scriptExit: "Exit code", projects: "Projects",
      addProject: "Add directory", chooseProject: "Workspace", agents: "Conversations", newAgent: "New agent", local: "Project directory",
      worktree: "Isolated worktree", checkout: "Isolation", branchName: "New branch (optional)", baseRef: "Start from (default: HEAD)",
      agentName: "Conversation title (optional)", createAgent: "Create and open chat", launchHint: "Creates a new conversation without sending a message.",
      noProject: "Add a project directory to start an agent.", noAgents: "No conversations here yet.",
      projectFailed: "Setup stopped. The conversation was kept.", nativeChat: "DSH conversation", cliDefault: "CLI default", projectArchive: "Archived",
      profiles: "Launch profile", customLaunch: "Custom settings", profileName: "Profile name", saveProfile: "Save launch settings",
      removeProfile: "Delete profile", removeProfileConfirm: "Delete this launch profile? Existing conversations are unchanged.",
      unavailableProfile: "This profile is unavailable. Check its provider, model and worktree support.", effortChoice: "Reasoning effort",
      projectTools: "Workspace tools", filesTab: "Files", terminalTab: "New terminal", changesTab: "Git changes", archiveChat: "Archive conversation",
      archiveChatConfirm: "Archive this DSH conversation? DSH may reclaim an unused, clean managed worktree.", restoreChat: "Restore conversation",
      shareCheckout: "Start another agent here", shareHeading: "Agents in this worktree", sharedCheckout: "Shared worktree", shareOwner: "Creator",
      shareCurrent: "Selected conversation", shareOpen: "Create and open conversation", shareDismiss: "Close form",
      switchShared: "Switch agent in this worktree", noSharedPeers: "No other active participants in this checkout.",
      shareHint: "Shared worktree: each agent edits the same files with its own conversation, CLI context, and approvals.",
      shareArchive: "Archive this conversation? Its shared worktree belongs to another conversation and will remain intact.",
      sharePartial: "This conversation did not finish joining the checkout. Start a new conversation from an active participant.",
      treeInspect: "Working directory", treeActual: "Effective directory", treeSource: "Source checkout", treeRecorded: "Recorded branch",
      treeBase: "Base commit", treeOwned: "Created here", treeInherited: "Inherited reference", treeOther: "Not the current directory",
      treeDirectory: "Directory exists", treeMissing: "Directory missing", treeIncomplete: "Directory present without a linked-checkout marker",
      treeOccupied: "Occupied by a non-directory or symlink", treeEmpty: "No managed worktree creation in this session’s history.",
      treeScheduled: "Checking whether the checkout can be reclaimed…", treeRetained: "DSH kept the checkout.",
      treeRemoved: "DSH removed the checkout directory (branch kept).",
      treeFailed: "Cleanup failed. A partial directory may remain; inspect it before continuing.", treeNoReceipt: "No cleanup receipt from this Host session.",
      treeRestoreFirst: "Restore the conversation first before rebuilding its worktree.", treeRestore: "Rebuild missing worktree",
      treeRestoreAsk: "Rebuild the missing directory from its recorded branch? If the branch is gone, DSH recreates it at the base commit. Uncommitted changes cannot be recovered.",
      treeRebuilt: "Restored the checkout from its existing branch.", treeRecreated: "Original branch was gone; recreated at the base commit.",
      treeBusy: "Rebuilding the worktree…", treePolicy: "The conversation must be idle and writable to rebuild its checkout.",
      treeArchiveRisk: "Modified or untracked files and active peer sessions prevent reclamation. Git-ignored files are not protected; back them up or enable retain-on-archive first.",
      projectResults: "Project review", unseen: "Awaiting review", reviewed: "Reviewed", markSeen: "Mark reviewed", resultHistory: "All results",
      resultTurn: "Turn {n}", previousPage: "Previous page", nextPage: "Next page", noResults: "No results to review.",
      noAllResults: "No finished ACP runs in this project yet.",
      reviewHint: "Each finished run is listed separately. Opening a card does not mark it reviewed or answer requests.", runTrace: "Run trace",
      checkoutDiff: "Checkout changes", gitScope: "Compare", uncommitted: "Working tree vs HEAD", staged: "Staged", unstaged: "Unstaged",
      branchDiff: "Branch vs base", baseBranch: "Base branch", autoBase: "Forge default", findBase: "Find a branch",
      checkoutHint: "Live Git status of this checkout (may include changes from other agents).", diffClean: "No changes in this comparison.",
      diffOmitted: "{n} untracked files omitted by Forge.", binaryDiff: "Binary file", largeDiff: "File exceeds the diff limit", noHunks: "No text hunks",
      moreLines: "Show more lines", moreFiles: "Show more files", projectRequests: "Waiting for your response",
      checkoutUnavailable: "Git changes are unavailable.", attention: "Needs you", working: "In progress", review: "Review", recent: "Recent",
      history: "History", all: "Current", attentionHint: "Actions here reply directly to the waiting CLI.",
      recoveryHint: "Check the last turn before continuing; reconnecting does not resend input.",
      firstTurn: "Send your first message in the composer to start. The CLI uses its own tools and file access.",
      archivedHint: "This binding is archived. Restore it to continue using its context.", openConversation: "Open conversation", openRoot: "Open parent tree",
      retry: "Refresh", cliOptions: "CLI settings", hideOptions: "Close CLI settings", connectOnly: "Connect without sending a message",
      forkHere: "Continue in a copy", forkHint: "Copies the CLI’s latest saved history into a new context without modifying the original.",
      forkSource: "Copied from CLI history", resumeExisting: "Continue a CLI session", resumeHere: "Continue here", closeHistory: "Hide sessions",
      previousMessages: "Previous CLI messages", hidePrevious: "Hide previous messages", noReplay: "No earlier messages returned in this page of CLI history.",
      resumePick: "Connects to a CLI session in this directory; your next message continues that thread.",
      firstUse: "Choose an ACP model in the DSH model picker and send a message. Its activity will appear here.", setup: "Manage providers",
      answeredByPreset: "Full access · automatic", answeredByBypass: "Bypass permissions · automatic", answeredByUser: "Human response",
      bypassModeName: "Bypass permissions", bypassModeDesc: "Auto-approve all tool permission requests without asking.",
      bypassModeConfirmTitle: "Enable “{mode}”?",
      bypassModeConfirmDesc: "External CLI commands and file edits will run without interactive tool-permission prompts.",
      bypassModeConfirmBody: "Switching to “{mode}” disables interactive tool-permission approvals for this external CLI. This choice is saved as the provider’s default mode for new sessions and also propagates to spawned subagents.",
      bypassModeConfirmAction: "Enable mode", bypassModeConfirmAck: "I understand external CLI tool calls will run without approval prompts",
      quietChildren: "Other subagents ({n})", requestCount: "{n} waiting",
      scopeOnce: "Full access auto-approves one-time requests; persistent choices still ask.", tabProviders: "Providers", tabRecords: "Activity",
      engine: "ACP engine", engineHint: "Pick an ACP model in the normal model picker to use the standard composer, attachments, and Stop button.",
      delegateHint: "Delegate across native DSH and ACP CLIs (Grok Build, Antigravity, Claude Code, Pi) in any direction via spawn_agent, list_providers, send_message, list_agents, and read_agent_result.",
      warning: "External CLIs run outside the DSH sandbox with their own login, tools, and file access.", connect: "Connect", reconnect: "Reconnect",
      disconnect: "Disconnect", newContext: "New external context",
      newContextConfirm: "Start a new external context from the next message? DSH history and earlier records are kept.", configuration: "Configuration",
      commands: "CLI commands", directory: "Directory", noConfig: "Connect to load the models, modes and options this CLI advertises.", model: "Model",
      mode: "Mode", commandPick: "Command…", commandArgs: "Arguments", commandRun: "Run",
      commandHint: "Sent to the external CLI as a normal message. Slash commands typed in the composer stay in DSH.", "notice.feed": "CLI session notices",
      "notice.recent": "Latest 8 off-turn notices on this connection.", "notice.info": "Info", "notice.warning": "Warning", "notice.error": "Error",
      "notice.level": "CLI · {level}", "notice.turn": "Received during this prompt", "notice.connect": "Received while connecting",
      "notice.session": "Received between prompts", "notice.fromTask": "CLI task: {id}",
      "notice.unavailable": "Could not find this notice in the local record.", "compact.late": "Updated by the CLI after this turn.",
      "compact.title": "CLI context compaction", "compact.replay": "Replayed CLI compaction", "compact.summary": "Reported summary",
      "compact.noSummary": "No summary in these reports.", "compact.in_progress": "Compacting", "compact.unsettled": "Last reported in progress",
      "compact.completed": "Compacted", "compact.failed": "Compaction failed", "compact.cancelled": "Compaction cancelled", "compact.automatic": "Automatic",
      "compact.manual": "Manual", "compact.idle": "While idle", "compact.preTokens": "Before: {n} tokens", "compact.postTokens": "After: {n} tokens",
      "compact.durationMs": "Duration: {n} ms", "compact.attachment": "Preview attachment · {type}",
      "compact.noMedia": "The recorded attachment is unavailable.", contextRecent: "CLI context · last report", contextRecorded: "Reported CLI context",
      contextReplay: "Context in replayed history", ctxAt: "Reported at {time}", ctxScope: "Context window usage (not billing or quota).",
      ctxCost: "Cumulative session cost: {amount} {unit}", ctxTotals: "CLI token usage",
      ctxTotalsScope: "Token usage reported by the CLI at the end of this turn.", ctxTotal: "Total", ctxInput: "Input", ctxOutput: "Output",
      ctxCacheRead: "Cache read", ctxCacheWrite: "Cache write", ctxThought: "Reasoning", ctxModel: "Reported model: {model}", ctxEstimate: "Estimated context",
      ctxEstimatedUsage: "Estimated context: {used} / {size} ({percent}%)", ctxReportedUsage: "Last CLI report: {used} / {size} ({percent}%)",
      usageContext: "Context {used} / {size} ({percent}%)", usageCost: "Cost {amount} {currency}", unknownUsage: "Not reported by this agent.",
      children: "ACP subagents", childrenWaiting: "{n} waiting", childrenRunning: "{n} in progress", childrenReview: "{n} to review",
      childrenDone: "{n} completed", childrenIdle: "{n} idle", stop: "Stop", pending: "Needs you", expand: "Show trace", collapse: "Hide trace",
      interruptedByUser: "Interrupted by user", interruptedByParent: "Interrupted by parent agent", interruptedByHook: "Interrupted: {reason}",
      interruptedDisposed: "Interrupted · Session closed", interruptedArchived: "Interrupted · Session archived",
      interruptedUnloaded: "Interrupted · Plugin unloaded", trace: "{name} execution", traceTools: "{n} tool calls", traceTool: "1 tool call",
      traceFiles: "{n} files in diffs", traceFile: "1 file in diffs", replyCollapsed: "{name} reply collapsed", replyLines: "{n} lines",
      replyImages: "{n} images", collapseReply: "Collapse result", expandReply: "Expand result", collapseExcerpt: "Collapse reply",
      expandExcerpt: "Show full excerpt", collapseTrace: "Collapse trace", handoff: "DSH context handed off", sameContext: "Same external context",
      viewTimeline: "Timeline", viewRaw: "Raw events", older: "Load earlier", noEvents: "No execution events yet.",
      noActivity: "No tool activity in this turn.", stderr: "CLI log output", stopReason: "Turn ended: {reason}", turnError: "Agent error: {message}",
      configError: "Setting refused: {message}", planItems: "Task checklist", planDocument: "Plan document", planRemoved: "Plan removed by CLI",
      planRecorded: "Plan reported by the CLI.", planOpenFile: "View current file", planDone: "Done", planDoing: "In progress", planPending: "Pending",
      planEmpty: "No listed steps.", morePlanItems: "Show more steps", plan: "Plan", highPriority: "High", planProgress: "{done} of {total}",
      "call.read": "Read file", "call.search": "Search", "call.edit": "Edit file", "call.write": "Write file", writeView: "Write details",
      writeInput: "Requested file content", writePatch: "Reported patch", writeEmpty: "The requested content is empty.", "call.delete": "Delete",
      "call.move": "Move", "call.execute": "Terminal", "call.fetch": "Web", "call.think": "Reasoning", "call.switch_mode": "Switch mode",
      "call.pending": "Queued", "call.unfinished": "No final status", "patch.launch": "Launch preview", "patch.update": "Patch from a CLI update",
      "patch.completed": "Patch in completion report", "patch.failed": "Patch in failure report", "patch.permission": "Patch in this permission request",
      "patch.recorded": "Reported patch", patchCurrent: "Open current file at a reported location", patchFiles: "Patch files ({n})",
      patchAll: "All reported fragments", patchParts: "{n} fragments", patchNoParts: "No structured text diff for this file.", "patch.add": "Add file",
      "patch.delete": "Delete file", "patch.move": "Move file", "patch.updateFile": "Edit file", webSearch: "Web search", webPage: "Fetch page",
      webFind: "Find in page", webQuery: "Reported queries", webAddress: "Page address", webPattern: "Find on page", webPrompt: "Requested extraction",
      webOffset: "Starting character offset", webAllow: "Allowed domains", webDeny: "Blocked domains", webPreview: "Request preview",
      webResponse: "Tool report", webRaw: "Raw tool output", webUpdate: "Update from the tool", webFailure: "Reported failure",
      webNoReport: "No result text accompanied this call.", webMore: "Show more sources ({n} remaining)", webSourceCount: "{n} reported sources",
      fileByName: "Find by name", fileByDirectory: "Browse folders", dirRoot: "Checkout root", dirBack: "Back to folder",
      dirHint: "Lists one folder at a time. Dotfiles are hidden; Git-ignored entries are shown.", dirRefresh: "Refresh folder",
      dirRestart: "Reopen current checkout root", dirCount: "{n} visible entries", dirEmpty: "No visible entries returned.",
      dirPartial: "DSH returned only part of this directory.", dirFolder: "Folder", dirFile: "File", dirOther: "Other", dirBytes: "{n} B",
      dirMore: "Show more entries", fileRefresh: "Repeat search", findFile: "Find a file", fileQuery: "File name or path",
      findFileHint: "Searches this conversation’s current directory, excluding dotfiles and Git-ignored files.", foundFiles: "{n} files returned",
      fileHitsLimit: "Result limit reached; narrow the search", fileScanCut: "Only part of the directory was searched", moreFileHits: "Show more files",
      fileHitsBack: "Back to file results", "batch.archive": "Archive several conversations", "batch.restore": "Restore several conversations",
      "batch.confirm": "Review selected conversations", "batch.choose": "Check at least one eligible conversation first.",
      "batch.archiveNote": "Archives selected conversations and removes pins. Active sessions and worktree sessions are skipped.",
      "batch.restoreNote": "Restores selected conversations without opening them or rebuilding worktrees.", "batch.active": "Active or awaiting input",
      "batch.denied": "No permission", "batch.changed": "Membership or archive state changed; refresh and check again.",
      "batch.tree": "Use the individual archive action to review this worktree.", "batch.result": "Results by conversation", "batch.archived": "Archived",
      "batch.restored": "Restored", "batch.skipped": "Not changed", findAgent: "Find conversations",
      findAgentHint: "Name, project, engine, directory or DSH session ID", hereProjects: "This project", everyProject: "All projects",
      finderScope: "Search scope", onlyPinned: "Pinned only", isPinned: "Pinned", finderCount: "{n} conversations",
      finderNoMatch: "No conversations match these filters.", finderReset: "Clear filters", projectRename: "Rename project", projectTitle: "Project name",
      sameProjectTitle: "Another project already has this name.", cancelEdit: "Cancel", agentMenu: "Actions for conversation {name}",
      archivedOpen: "Restore this conversation before opening it.", "call.mcp": "MCP tool", mcpArgs: "Arguments", mcpOutput: "Reported output",
      mcpContent: "Display content", mcpStructured: "Structured result", mcpRequest: "Request details", mcpDisplayArgs: "Arguments as displayed by the request",
      mcpAbsent: "Raw arguments not provided", mcpTable: "Records with the same fields", mcpEmpty: "The tool returned no content blocks.",
      mcpEmptyDisplay: "The CLI supplied no display blocks here.", mcpFields: "{n} fields", mcpItems: "{n} items", mcpMore: "Show more", mcpLess: "Collapse",
      mcpSource: "MCP server", streamReport: "Reported terminal output", finalReport: "Output reported by the tool", outputView: "Command output",
      outputTail: "Earlier output omitted; showing the last 32 Ki characters.",
      outputPartial: "Unknown packet format: showing the latest report and subsequent explicit deltas.", awaitingExit: "No terminal exit reported",
      inspectData: "Technical details", proposed: "Requested change", imageResult: "Tool result image", "decision.accepted": "Accepted",
      "decision.rejected": "Rejected", "decision.cancelled": "Cancelled", "decision.skipped": "Skipped", "decision.answered": "Answered", resource: "Resource",
      pathMore: "+{n} more", clearField: "Clear selection", form: "Question from the CLI", formOptional: "Optional", formRequired: "Required",
      formSubmit: "Submit answers", formDecline: "Decline to answer", formPreview: "Preview option",
      formHelp: "Submitted fields are sent to the CLI. Do not enter passwords or tokens.", formMin: "Minimum: {n}", formMax: "Maximum: {n}",
      "form.accept": "Answers submitted", "form.decline": "Declined to answer", "form.cancel": "Dismissed", formWithdrawn: "Withdrawn by the CLI",
      permission: "Permission request", question: "Question from the agent", "kind.plan": "Plan for approval", permitLaunch: "Inspect original tool call",
      permitEarlier: "Snapshot from when the tool call started.",
      permitEmpty: "The CLI did not include arguments, file locations or a preview in this request.", permitPast: "Inspect permission request",
      permitReadOnly: "Recorded request · read only", permitUnavailable: "The matching permission record is unavailable.", permitCallId: "Call ID",
      permitCwd: "CLI directory", permitOptions: "Choices offered by the CLI", permitScopeOnce: "This request only",
      permitScopeRemember: "May apply to later requests", permitGrant: "Allow", permitRefuse: "Deny", permitSelection: "Recorded decision: {choice}",
      permitAutoSelection: "Preset decision: {choice}", permitBypassSelection: "Bypass decision: {choice}",
      permanent: "An “always” choice may be remembered by the CLI for later requests.", approve: "Approve plan", reject: "Reject",
      rejectReason: "Reason (optional)", answer: "Submit answers", skip: "Skip", dismiss: "Cancel request", "event.interaction": "Asked: {title}",
      "event.expired": "Request expired", input: "Input", output: "Output", terminal: "Terminal {id}", tool: "Tool call", user: "You", assistant: "Agent",
      thinking: "Reasoning", replay: "History replay", providerList: "Providers", addProvider: "New provider", editProvider: "Edit provider",
      newProviderTitle: "New provider", providerTemplates: "Preset templates",
      providerTemplatesHint: "Click a template to prefill command and arguments, then customize as needed.",
      providerTemplatesEditHint: "Click a template to apply its default command and arguments while keeping this provider’s ID and name.",
      templateAdded: "Added", templateBlank: "Blank", fieldId: "ID", fieldLabel: "Display name", fieldCommand: "Executable",
      fieldCommandHint: "Absolute path or a name on PATH.", fieldArgs: "Arguments",
      fieldArgsHint: "One argument per line, for example acp. Pasting a JSON array also works. Do not put secrets here.", save: "Save", saved: "Saved",
      remove: "Remove", removeConfirm: "Remove the configuration for “{label}”? Its records are kept.",
      argsInvalid: "Enter one argument per line, or paste a JSON array of strings.",
      providerHint: "Sign in with the CLI in a terminal first. Changes take effect on the next connection.", check: "Check this provider",
      checkHint: "Checks this provider in this directory to inspect its capabilities.", cwd: "Working directory", cwdPlaceholder: "/absolute/path/to/project",
      diagnose: "Check capabilities", discover: "Find CLI sessions", capabilities: "Capabilities", agent: "Agent", protocol: "Protocol",
      refreshModels: "Refresh models", modelsHint: "Reads candidate models via an empty ACP session without changing your current selection.",
      modelsLoaded: "{n} candidate models found.", modelPickerHint: "Choose this conversation’s model in the normal DSH model picker.",
      visibleModels: "Models in the picker",
      modelSelectionHint: "All discovered models appear in the DSH model picker by default. Uncheck models you want to hide, then save.",
      saveModels: "Save model visibility", modelsSaved: "Model picker updated.", noModels: "Refresh models to load the choices.",
      modelInfoHint: "Models appear in the DSH model picker with CLI-reported metadata, reasoning levels, context sizes, and fast mode.",
      modelSearch: "Search models by name, ID, or description…", showAllModels: "Show all", hideAllModels: "Hide all",
      modelCountShown: "{shown} / {total} visible", modelFast: "Fast", modelUltracode: "Ultracode", modelContextOptions: "{values}", fast: "Fast",
      context: "Context", draftOptionHint: "Selected options apply automatically on the next message.", providerConfig: "CLI config", hideConfig: "Hide config",
      closeDiag: "Close", modesLabel: "Modes", filterAll: "All", filterVisible: "Visible", filterHidden: "Hidden", filterThinking: "Thinking",
      filterFast: "Fast", filterUltracode: "Ultracode", filterMultiCtx: "Multi-context", unsavedChanges: "{n} unsaved changes", revertChanges: "Revert",
      saveChanges: "Save changes", activeConnected: "{n} active", activeWorking: "{n} running", activeWaiting: "{n} waiting",
      noModelsYet: "No models loaded for this provider yet.", fetchModelsNow: "Fetch models from CLI",
      noMatchingModels: "No models match the current search or filter.", resetFilters: "Reset filters", probeDirLabel: "Test in folder (optional)",
      probeDirHint: "Folder used when refreshing models or checking this CLI. Defaults to your active workspace or home folder.",
      modelsBadgeCount: "{shown}/{total} models", modelsNotFetched: "Not fetched", cancelNew: "Cancel", modelContext: "Context: {n} tokens",
      modelOutput: "Output limit: {n} tokens", modelInput: "Input: {types}", modelEfforts: "Reasoning: {levels}",
      modelInfoUnknown: "No model details advertised", modalityText: "text", modalityImage: "image", supported: "Advertised", unsupported: "Not supported",
      unreported: "Not reported", authMethods: "Sign-in methods", rawResult: "Raw result", none: "None advertised", tierLabel: "Plan tier",
      authLabel: "Account", authSignedIn: "Signed in", authSignedOut: "Signed out", authUnknown: "Not checked", authMethodLabel: "Auth method",
      authSignIn: "Authenticate", authSigningIn: "Authenticating…", authSignOut: "Sign out", authSigningOut: "Signing out…",
      authSignOutConfirm: "Sign out of {label}? Active sessions must be disconnected first.", authSignedInDone: "Authenticated via {method}.",
      authSignedOutDone: "Signed out of {label}.", fieldExtraDirs: "Additional workspace directories (optional)",
      fieldExtraDirsHint: "One absolute path per line. Sent when the CLI supports additional workspace directories (e.g. Antigravity).",
      fieldExtraDirsPlaceholder: "/path/to/another-repo", extraDirsInvalid: "Each additional directory must be an absolute path.",
      fieldExcludedMcp: "Excluded DSH MCP servers (optional)",
      fieldExcludedMcpHint: "Checked servers are not forwarded to this CLI (e.g. nowledge_mem if the CLI already mounts it natively).",
      fieldExcludedMcpPlaceholder: "Other server name", excludedMcpAdd: "Add", advancedOptions: "Advanced",
      excludedMcpInvalid: "Excluded MCP server names may only contain letters, digits, hyphens, and underscores.",
      fieldSystemAppend: "Appended system instructions (optional)",
      fieldSystemAppendHint: "Sent via the CLI’s system-instruction extension when supported (applies to new and resumed sessions).",
      fieldSystemAppendPlaceholder: "Extra project conventions or guardrails…", subHeading: "Subscription & usage", refreshUsage: "Refresh usage",
      refreshingUsage: "Refreshing…", usageUpdated: "Subscription and usage updated.", usageUpdatedAt: "Updated {time}",
      usageOpenDashboard: "Usage dashboard ↗", quotaLimit5h: "5-hour window", quotaLimit7d: "7-day window", quotaLimitMonthly: "Monthly window",
      quotaLimitModel7d: "Weekly · {model}", quotaLimitDuration: "{hours}h window", quotaLimitExtra: "Extra usage", quotaStatusWarn: "Near limit",
      quotaStatusRejected: "Limit reached", quotaResetsAt: "Resets {time}", quotaResetCredits: "{n} reset credits available",
      quotaCreditsBalance: "Credits: {balance}", quotaCreditsUnlimited: "Unlimited credits", quotaExtraEnabled: "Extra usage enabled",
      quotaExtraActive: "Using extra usage", quotaHintUnfetched: "Click “Refresh usage” to read the signed-in account and subscription quota from this CLI.",
      quotaNoteCliNotExposed: "This CLI reports account tier only; real-time personal quota is not exposed via CLI or ACP.",
      quotaNoteAcpNotExposed: "This provider does not expose subscription quota over ACP or non-interactive CLI yet.",
      quotaNoteCustomOrApi: "No subscription rate limits returned (may be using an API key, custom endpoint, or disabled non-essential traffic).",
      quotaNoteSignedOut: "CLI is not signed in. Sign in from a terminal, then refresh.", localUsageLabel: "Local DSH activity",
      localUsage24h: "24h: {sessions} sessions · {turns} turns", localUsage7d: "7d: {sessions} sessions · {turns} turns",
      localUsageTotal: "Total: {sessions} sessions · {turns} turns", cliActivityLabel: "This machine (CLI)",
      cliActivityPeriod: "{period}: {requests} reqs · {sessions} sessions", urlElicitation: "External link confirmation", urlOpen: "Open link",
      urlAccept: "Confirm", urlDecline: "Decline", urlHelp: "Inspect the link before opening or confirming.", "cap.loadSession": "Load session",
      "cap.resume": "Resume", "cap.fork": "Fork", "cap.close": "Close", "cap.options": "Session options", "cap.steering": "Steering",
      "cap.additionalDirs": "Extra dirs", "cap.image": "Image input", "cap.audio": "Audio input", "cap.embeddedContext": "Embedded context",
      "cap.list": "Session list", "cap.mcpHttp": "MCP over HTTP", "cap.mcpSse": "MCP over SSE", "cap.authLogout": "Auth logout",
      "cap.systemPromptAppend": "System prompt append", discovered: "CLI sessions in this directory", more: "More", noDiscovered: "No sessions found.",
      loginHint: "If sign-in fails, run the CLI login command in a terminal, then reconnect.", search: "Search name, provider, directory or session ID",
      noRecords: "No execution records yet.", noMatch: "No records match.", nativeTag: "DSH conversation", childTag: "Subagent", retiredTag: "Retired",
      archivedTag: "Archived", remoteId: "Remote session", dshSession: "DSH session", updated: "Updated", provider: "Provider", rename: "Rename",
      archive: "Archive", unarchive: "Restore", stopTurn: "Stop turn", back: "All records",
      archiveHint: "Disconnect before archiving. Workspace files and CLI history are kept.",
      nativeReadOnly: "This record belongs to a DSH conversation. Send messages from that conversation.", storageError: "History could not be saved: {message}",
      confirmTitle: "Confirm action", confirmAction: "Confirm", cancelAction: "Cancel", turnTrace: "ACP trace", turnTraceHide: "Hide ACP trace",
      turnTraceHint: "Inspect ACP execution trace, MCP payloads, compactions, and CLI logs", turnShowTrace: "Show trace", turnHideTrace: "Hide trace",
      turnFailed: "This turn failed.", turnInterrupted: "This turn was interrupted.", stopEndTurn: "Finished", "tool.grepPaths": "Search",
      "tool.enterPlanMode": "Enter plan mode", "tool.exitPlanMode": "Exit plan mode", "tool.memoryRecall": "Memory recall",
      "tool.semanticSearch": "Semantic search", "tool.searchTool": "Search tools", "tool.toolSearch": "Search tools", "tool.codemode": "Code mode",
      "tool.workflow": "Workflow", "tool.task": "Manage task", "tool.TaskGet": "View task", "tool.TaskCreate": "Create task", "tool.TaskUpdate": "Update task",
      "tool.TaskList": "List tasks", "tool.TaskStop": "Stop task", "task.pending": "Pending", "task.in_progress": "In progress", "task.completed": "Completed",
      "task.deleted": "Deleted", "task.cancelled": "Cancelled", "task.failed": "Failed", "tool.schedule": "Schedule", "tool.swarm": "Swarm",
      "tool.subagents": "Subagents", "tool.defineSubagent": "Define subagent", "tool.monitor": "Monitor", "tool.spawnAgent": "Delegate agent",
      "tool.listProviders": "List engines", "tool.readAgentResult": "Read agent result", "tool.openPlanFile": "Open plan file", "tool.inspect": "Inspect",
      "tool.stopped": "Stopped", openInSidebar: "Open in sidebar", attentionIndicator: "{n} ACP subagents waiting for your response",
      panelMore: "Show {n} more", panelLess: "Show less", panelFoldAria: "{label} (subagents)", panelOpenAsideAria: "Open {name} in sidebar",
      panelTokens: "{value} tok", panelContextUsage: "{used} / {size} ({pct}%)", panelReasoning: "Reasoning {value}", panelExpandBranch: "Expand {name}",
      panelCollapseBranch: "Collapse {name}", panelLoadError: "Could not load subagents", headerSubagents: "Subagents", headerModeContinuable: "Continuable",
      headerModeOneShot: "One-shot", headerModeExternal: "External", headerStatusRunning: "Running", headerStatusDone: "Completed", headerStatusIdle: "Idle",
      childrenExternal: "{n} external", subagentsRunningIndicator: "{n} subagents running", archiveSubagent: "Archive subagent",
      archiveSubagentAria: "Archive {name}", restoreSubagent: "Restore subagent", restoreSubagentAria: "Restore {name}", archivedSubagents: "Archived {n}",
      childrenArchived: "{n} archived", archiveSubagentActiveTitle: "Stop and archive subagent",
      archiveSubagentActiveConfirm: "“{name}” is still running. Stop its active work and archive this subagent session?",
      archiveSubagentStopAction: "Stop and archive", archiveSubagentFailed: "Could not archive subagent: {message}",
      restoreSubagentFailed: "Could not restore subagent: {message}", qRecommended: "Recommended", qCustomPlaceholder: "Type your answer", qNext: "Next",
      qPrev: "Previous question", qNextAria: "Next question", qSubmit: "Submit", qMinimize: "Collapse the question card", qMaximize: "Expand the question card",
      qCancel: "Dismiss all questions", qIncomplete: "Please complete this question first.", qUnanswered: "Please select an option or enter a custom answer.",
      qRangeInvalid: "Enter a value within the allowed range.", qYes: "Yes", qNo: "No", approvalWaiting: "Waiting for approval",
      approvalDetailAria: "Approval details", planReviewHeader: "Plan review", planApprove: "Approve", planReject: "Reject", permitAllowOnce: "Allow once",
      permitAllowAlways: "Always allow", permitReject: "Reject", permitRejectAlways: "Always reject", prevRequest: "Previous request",
      nextRequest: "Next request", collapseApproval: "Collapse approval card", expandApproval: "Expand approval card", onLabel: "On", offLabel: "Off",
      waitNext: "Waiting for {name} next step", waitNextElapsed: "Waiting for {name} next step · {duration}", waitNextGeneric: "Waiting for external agent",
      waitNextGenericElapsed: "Waiting for external agent · {duration}", waitBgSingle: "Waiting for background task: {label}",
      waitBgSingleElapsed: "Waiting for background task: {label} · {duration}", waitBgMany: "Waiting for {n} background tasks · {label}",
      waitBgManyElapsed: "Waiting for {n} background tasks · {label} · {duration}", waitChildApproval: "Waiting for approval in {n} subagent(s)",
      waitSilent: "no output for {duration}", waitDetach: "Run in background", waitStop: "Stop", waitRestartCli: "Restart CLI",
      retryRateLimit: "{name} hit rate limit / quota (HTTP {status}) · retry #{attempt} in {duration}",
      retryRateLimitNow: "{name} hit rate limit / quota (HTTP {status}) · retrying (#{attempt})",
      retryRateLimitNoCode: "{name} hit rate limit / quota · retry #{attempt} in {duration}",
      retryRateLimitNoCodeNow: "{name} hit rate limit / quota · retrying (#{attempt})",
      retryTransport: "{name} upstream error ({detail}) · retry #{attempt} in {duration}",
      retryTransportNow: "{name} upstream error ({detail}) · retrying (#{attempt})", retryGeneric: "External agent", bgTasksRunning: "{n} running",
      bgTasksIndicator: "{n} ACP background tasks running", bgTasksSettled: "Finished {n}", bgTasksClear: "Clear", bgTasksMoreRunning: "Show {n} more running",
      bgTasksMoreSettled: "Show {n} more finished", bgTasksFoldRunningAria: "{label} (running ACP background tasks)",
      bgTasksFoldSettledAria: "{label} (finished ACP background tasks)", bgTasksExpandAria: "Expand {label}", bgTasksCollapseAria: "Collapse {label}",
      bgTaskSubCalls: "{n} steps", bgTaskLastActive: "Active {duration} ago",
      bgTaskRunningHint: "Running in external CLI. Output will appear here when it completes.",
      bgTaskRunningOpaque: "Running inside external CLI. Live output is not exposed over ACP; use the actions below to continue chatting or stop it.",
      bgTaskUncertainStop: "This turn was canceled, but external CLI background processes may still be running. Restart the CLI connection to terminate them.",
      bgTaskWakeupTitle: "Background completion update", bgTaskActionDetach: "Stop waiting", bgTaskActionAgentStop: "Ask CLI to stop",
      bgTaskActionRestart: "Restart CLI", bgTaskActionDismiss: "Dismiss", bgTaskRestartTitle: "Restart external CLI connection",
      bgTaskRestartBody: "Stop the external CLI process to terminate all active background commands and daemons in this conversation. Conversation history is preserved and reconnects automatically on your next message.",
      bgTaskRestartAction: "Stop & restart", bgTaskTruncated: "Earlier output was truncated (showing last 16 KiB).", engineConnected: "{n} connected",
      engineReady: "Ready", engineConfigured: "Standby", engineUnchecked: "Unchecked", engineError: "Unavailable", probeLatency: "Probe latency",
      probeRetry: "Retry", ctxReceiptTitle: "Context receipt", ctxSummarySent: "{n} sent", ctxSummaryCompacted: "{n} compacted",
      ctxSummarySkipped: "{n} skipped", ctxSummaryMcp: "MCP {n}", ctxActionSent: "Forwarded", ctxActionCompacted: "Compacted", ctxActionDropped: "Skipped",
      ctxActionIgnored: "CLI-owned", ctxReasonHostOnly: "DSH host only", ctxReasonCliOwned: "Owned by external CLI", ctxReasonPolicyOff: "Disabled in settings",
      ctxReasonEmpty: "Empty snapshot", ctxReasonMarkdownOnly: "Folded JSON to Markdown", ctxReasonHandoff: "Initial handoff",
      ctxReasonDelta: "Incremental sync", ctxReasonSystemPromptAppend: "Appended via CLI extension",
      ctxReasonDedupWorkspace: "Deduplicated CLI-owned root file", ctxReasonBudgetTrim: "Trimmed to fit ACP handoff budget",
      ctxKindSystemPrompt: "DSH system prompt", ctxKindHostBridge: "DSH ACP bridge instructions", ctxKindRuntimeContext: "Runtime context",
      ctxKindSkillCatalog: "DSH skill catalog", ctxKindAgentInstructions: "Workspace instructions", ctxKindTimeContext: "Time & time zone",
      ctxKindNowledge: "DSH Nowledge bundle", ctxKindDshHistory: "DSH conversation history", ctxKindSkillInvocation: "Invoked DSH skill",
      ctxKindSessionReference: "Referenced session", ctxKindDeveloper: "DSH developer notice", ctxChars: "{n} chars", ctxCharsReduced: "{before} → {after}",
      ctxHistoryCount: "{n} msgs", ctxMcpMounted: "MCP bridge", ctxMcpProxied: "Proxies DSH MCP: {names}", ctxMcpNone: "No MCP bridge",
      ctxExcludedMcpLabel: "Excluded MCP", ctxScopeTitle: "DSH context forwarding",
      ctxScopeOwned: "Owned by CLI: system prompt, built-in tools, skills, permissions (DSH runtime-context and skill catalog are skipped).",
      ctxScopeHint: "Applies to this provider from the next turn. Turn off items the CLI already loads to avoid duplicates.",
      ctxPolicyAgentInstructions: "Forward workspace instructions (AGENTS.md)", ctxPolicyTimeContext: "Forward time & time zone snapshots",
      ctxPolicyNowledge: "Forward DSH Nowledge Mem bundle",
      ctxPolicySystemPromptAppend: "Append DSH system prompt via CLI extension (Antigravity / Grok Build / Pi)", ctxExtraDirsLabel: "Extra dirs",
    }
    const zh = {
      startWithPort: "带回环端口启动", confirmPort: "分配空闲回环端口写入 PASEO_PORT（HOST=127.0.0.1）并启动？", watchPort: "监测端口", unwatchPort: "结束监测", portPending: "等待端口就绪",
      portCheckAgain: "复查端口中", portAccepts: "TCP 已接通", portRefused: "TCP 连接被拒绝", portTimeout: "TCP 无响应", portFailed: "无法检查端口", portHint: "检测所分配回环端口的 TCP 连通性。",
      refreshComparison: "刷新比较", commitScope: "分支上的提交", commitStart: "选择提交", commitEnd: "比较到", chooseCommit: "请选择提交", commitOnly: "仅此提交", rangeSize: "{n} 次提交",
      commitHint: "显示从起始提交第一父提交到所选提交的 Git 历史。", noBranchCommits: "此基线到 HEAD 没有提交，可切换更早的基线分支。", commitTruncated: "仅列出最近 {n} 个提交。",
      commitMissing: "所选提交不再构成连续的第一父提交范围，请重新选择。", commitHeadMoved: "读取提交时分支 HEAD 已变更，请刷新比较。", commitVersion: "提交中的文件 · {sha}", recordedFile: "当前磁盘文件",
      recordedLocation: "在当前磁盘文件中打开记录的行号。", reportedHits: "定位搜索结果（{n}）", moreTargets: "显示更多位置", lineGone: "当前文件里已没有第 {n} 行。", fileStart: "从第一行读",
      fileChanged: "阅读期间文件已变化，请重新打开定位。", beforeFile: "查看旧版本", beforeAt: "查看旧版 {path} 第 {n} 行", beforePatch: "补丁中的旧行", beforeWhole: "补丁中的完整删除文本",
      beforeHint: "仅显示补丁捕获的旧行，行号对应旧文件。", beforeFull: "读取完整旧版本", beforeNone: "补丁没有记录旧文本行。", beforeIndex: "旧版本 · Git 索引", beforeCommit: "旧版本 · 提交 {sha}",
      beforeSnapshot: "只读 Git 快照。", beforeIndexHint: "只读 Git 索引快照。", beforeGap: "补丁未包含旧版第 {from} 至 {to} 行。", beforeLimited: "无法定位精确旧提交，仅显示补丁中的旧行。",
      reviewFile: "查看文件", reviewIndex: "已暂存版本（Git 索引）", reviewDisk: "当前工作树文件", reviewAt: "查看 {path} 第 {n} 行", reviewFull: "在文件侧栏打开",
      reviewDeleted: "文件在本次比较中被删除。", reviewStale: "文件与补丁不再一致，请刷新比较。", reviewPath: "无法在当前工作树中定位此文件。", reviewEmpty: "空文件", reviewPatch: "可复制的补丁",
      reviewNext: "后续行", reviewPrev: "前面的行", reviewBack: "关闭文件预览", reviewBinary: "没有可定位的文本行。", cliTasks: "本轮 CLI 子任务", cliTaskCount: "{n} 个启动调用",
      cliLaunchStatus: "启动调用：{status}", cliTask: "CLI 子任务", cliOnly: "查看子任务", cliAll: "完整轨迹", cliCalls: "{n} 次直接调用", cliProgress: "任务进展", cliInput: "任务输入",
      cliMedia: "{type} · 见原始事件", cliPreview: "预览 {type}", cliNoMedia: "该条记录的内容不可用。", cliLimit: "仅显示摘录，全文见原始事件", cliScope: "CLI 子任务的直接活动（只读）。",
      cliOrigin: "来自 {task}", cliMissing: "本段未见启动调用：{task}", cliConflict: "子任务归属冲突", permitRequested: "已请求权限", permitLive: "等你审批", permitAllowed: "已允许",
      permitAutomatic: "预设自动允许", permitAutoBypass: "全跳过自动允许", permitDenied: "已拒绝", permitExpired: "请求已失效", permitAnswered: "已记录决定", callView: "工具调用视图",
      compactCalls: "概览", detailedCalls: "逐条", exploration: "查阅记录", readCount: "读取 {n} 次", searchCount: "搜索 {n} 次", webCount: "网页查询 {n} 次",
      distinctPaths: "读取路径 {n} 个", groupCalls: "{n} 次调用", panelHint: "管理本机 ACP CLI 提供方、检测协议能力，并配置出现在 DSH 模型选择器中的模型。", schedules: "定时任务",
      schDescription: "到点后把指令发进对话（只负责投递，不等待任务完成）。", schNew: "创建定时任务", schName: "任务名称", schPrompt: "到期发送的指令", schTarget: "投递目标", schExisting: "已有会话（定时唤回）",
      schOnce: "首次到期建一个会话，后续复用", schFresh: "每次到期都新建会话", schChoose: "选择会话", schPreset: "DSH Agent 预设", schDefault: "Host 默认预设",
      schRouteHint: "已有会话沿用原来的引擎和目录；新建会话使用项目目录和 DSH 预设。", schTiming: "触发方式", schAfter: "延时一次", schEvery: "固定间隔", schDaily: "每天定时", schCron: "Cron 表达式",
      schMinutes: "分钟", schZone: "IANA 时区", schTime: "当地时间", schExpr: "五字段 Cron", schConfirm: "启用这个定时任务？每次到点都会触发 Agent 执行。", schUnknown: "未收到操作回执，请刷新列表确认。",
      schEmpty: "这个项目还没有定时任务。", schRefresh: "刷新任务", schActive: "已启用", schPaused: "已暂停", schEnded: "已结束", schNext: "下次投递", schDelivered: "最近投递",
      schQueued: "已入队或还在执行", schManage: "管理任务", schPause: "暂停", schResume: "恢复", schRun: "立即投递", schRunConfirm: "立即把这条指令发给 Agent？",
      schIncomplete: "请填好任务名称、指令、有效时间和投递目标。", schMissing: "任务已被删除或改动，请刷新后再试。", schFloor: "最早再次投递", schBusy: "上次投递还没结束，或还没到最小间隔时间。", schCadence: "触发规则",
      schHistory: "投递历史", schNoHistory: "暂无投递记录。", schMore: "更早的投递", schPruned: "部分早期记录已不可用。", schDelete: "删除任务", schDeleteConfirm: "删掉这个任务和投递历史？已发进对话的消息保留。",
      termList: "会话终端", termRetry: "重新连接列表", termScope: "DSH 为本会话保留的终端。", termEmpty: "本会话没有保留的终端。", termAgent: "Agent 启动", termUser: "用户启动",
      termAgentControl: "Agent 控制", termLost: "终端列表已断开。", termMissing: "无法在所属会话中打开这个终端。", scripts: "项目脚本",
      scriptsHint: "运行当前目录 paseo.json 里的脚本（在会话沙箱内执行）。使用 $PASEO_PORT 的服务支持自动分配回环端口并监测 TCP 连通。", scriptNone: "当前目录的 paseo.json 没有定义脚本。", scriptStart: "运行",
      scriptStop: "停止进程", scriptLog: "查看输出", scriptTerminal: "打开终端", scriptConfirm: "在新的 DSH 终端中运行这条命令？", stopScriptConfirm: "停止此脚本并关闭它的终端？",
      scriptService: "服务", scriptTask: "脚本", runHere: "打开所属会话", scriptUnavailable: "终端已不再保留", scriptExited: "已退出", scriptStopped: "已停止", scriptRunning: "运行中",
      scriptStarting: "启动中", scriptFailed: "失败", scriptOwner: "由用户接管", noOutput: "暂无保留的输出", scriptRefresh: "刷新脚本", scriptLoading: "正在读取脚本…", scriptExit: "退出码",
      projects: "项目", addProject: "添加目录", chooseProject: "工作区", agents: "项目会话", newAgent: "新建 Agent", local: "使用项目目录", worktree: "独立工作树", checkout: "隔离方式",
      branchName: "新分支名（可选）", baseRef: "起点（默认 HEAD）", agentName: "会话名称（可选）", createAgent: "创建并打开聊天", launchHint: "创建新会话，不自动发送消息。",
      noProject: "先添加项目目录，再启动 Agent。", noAgents: "这里还没有会话。", projectFailed: "准备未完成，DSH 会话已保留。", nativeChat: "DSH 会话", cliDefault: "CLI 默认",
      projectArchive: "已归档", profiles: "启动配置", customLaunch: "自定义设置", profileName: "配置名称", saveProfile: "保存启动配置", removeProfile: "删除配置",
      removeProfileConfirm: "删除这套启动配置？已有会话不受影响。", unavailableProfile: "这套启动配置目前不可用，请核对提供方、模型和工作树能力。", effortChoice: "思考强度", projectTools: "工作区工具",
      filesTab: "文件", terminalTab: "新建终端", changesTab: "Git 改动", archiveChat: "归档会话", archiveChatConfirm: "归档这个 DSH 会话？空闲且干净的托管工作树可能被 DSH 回收。",
      restoreChat: "恢复会话", shareCheckout: "在这里新建 Agent", shareHeading: "此工作树的 Agent", sharedCheckout: "共享工作树", shareOwner: "创建者", shareCurrent: "所选会话",
      shareOpen: "创建并打开会话", shareDismiss: "收起", switchShared: "切换同工作树 Agent", noSharedPeers: "当前工作树没有其他活跃会话。",
      shareHint: "共享工作树：多个 Agent 直接编辑同一份代码，各自保留独立会话、CLI 上下文和审批。", shareArchive: "归档这个会话？它共享的工作树归另一个会话所有，不会被回收。", sharePartial: "此会话未成功加入工作树，请从有效的参与会话重新创建。",
      treeInspect: "工作目录", treeActual: "生效目录", treeSource: "来源仓库", treeRecorded: "记录的分支", treeBase: "起点提交", treeOwned: "本会话创建", treeInherited: "继承的工作树",
      treeOther: "不是当前目录", treeDirectory: "目录存在", treeMissing: "目录缺失", treeIncomplete: "目录存在，但缺少链接工作树标记", treeOccupied: "路径被其他文件或符号链接占用",
      treeEmpty: "该会话没有托管工作树的创建记录。", treeScheduled: "正在检查是否可以回收工作树…", treeRetained: "DSH 保留了工作树。", treeRemoved: "DSH 已回收工作树目录（分支保留）。",
      treeFailed: "回收失败，可能留有不完整目录，请检查后再继续。", treeNoReceipt: "本次 Host 运行期间没有回收回执。", treeRestoreFirst: "请先恢复会话，再重建工作树。", treeRestore: "重建缺失的工作树",
      treeRestoreAsk: "按记录的分支重建缺失目录？若原分支已删除，则从起点提交重建；未提交改动无法找回。", treeRebuilt: "已从现有分支恢复工作树目录。", treeRecreated: "原分支已不存在，已从起点提交重建。", treeBusy: "工作树重建中…",
      treePolicy: "需要会话空闲且允许写入才能重建工作树。", treeArchiveRisk: "未提交修改、未跟踪文件或其他活跃会话会阻止回收。Git 忽略文件不受保护，请先备份或开启归档保留。", projectResults: "项目审阅", unseen: "待审阅",
      reviewed: "已审阅", markSeen: "标为已审阅", resultHistory: "全部结果", resultTurn: "第 {n} 轮", previousPage: "上一页", nextPage: "下一页", noResults: "没有待审阅的结果。",
      noAllResults: "这个项目还没有结束的 ACP 运行。", reviewHint: "每轮结果单独列出；点开查看不会自动标为已审阅或放行审批。", runTrace: "本轮轨迹", checkoutDiff: "工作树改动", gitScope: "对比范围",
      uncommitted: "工作树与 HEAD", staged: "已暂存", unstaged: "未暂存", branchDiff: "当前分支与基线", baseBranch: "基线分支", autoBase: "Forge 默认", findBase: "搜索基线分支",
      checkoutHint: "当前工作目录的实时 Git 状态（可能包含其他 Agent 的改动）。", diffClean: "当前对比范围没有改动。", diffOmitted: "Forge 省略了 {n} 个未跟踪文件。", binaryDiff: "二进制文件",
      largeDiff: "文件超出差异大小限制", noHunks: "没有文本差异块", moreLines: "显示更多行", moreFiles: "显示更多文件", projectRequests: "等待你回应", checkoutUnavailable: "无法读取 Git 改动。",
      attention: "等你回应", working: "进行中", review: "需查看", recent: "最近活动", history: "历史", all: "当前记录", attentionHint: "在这里操作会直接把决定发给等待中的 CLI。",
      recoveryHint: "请先核对最后一轮再继续，重新连接不会重发输入。", firstTurn: "在输入框发送第一条消息即可开始。CLI 使用自己的工具和文件权限。", archivedHint: "此绑定已归档，恢复后可继续使用原外部上下文。", openConversation: "打开会话",
      openRoot: "打开所属会话树", retry: "刷新", cliOptions: "CLI 设置", hideOptions: "收起 CLI 设置", connectOnly: "仅连接，不发送消息", forkHere: "从副本继续",
      forkHint: "复制 CLI 已保存的最新历史到新上下文，不影响原会话。", forkSource: "复制自 CLI 历史", resumeExisting: "接续 CLI 会话", resumeHere: "在这里接续", closeHistory: "收起会话列表",
      previousMessages: "查看 CLI 前文", hidePrevious: "收起前文", noReplay: "这页 CLI 历史中没有更早的消息。", resumePick: "连接到此目录的 CLI 会话，下一条消息直接接在该上下文后继续。",
      firstUse: "在 DSH 模型选择器选一个 ACP 模型并发送消息，执行活动就会出现在这里。", setup: "管理提供方", answeredByPreset: "完全访问 · 自动回应", answeredByBypass: "跳过全部权限 · 自动允许",
      answeredByUser: "人工回应", bypassModeName: "跳过全部权限", bypassModeDesc: "自动放行所有工具权限请求，不再逐条询问。", bypassModeConfirmTitle: "启用「{mode}」模式？",
      bypassModeConfirmDesc: "外部 CLI 执行命令与修改文件时将不再逐条弹窗请求权限审批。", bypassModeConfirmBody: "切换到「{mode}」将关闭此外部 CLI 的交互式工具权限审批。该选择会保存为当前提供方新建会话的默认模式，并自动传递给派生的子智能体。",
      bypassModeConfirmAction: "确认启用", bypassModeConfirmAck: "我了解外部 CLI 工具调用将在无审批提示的情况下直接执行", quietChildren: "其他子任务（{n}）", requestCount: "{n} 项待回应",
      scopeOnce: "完全访问预设会自动放行单次权限请求，持久授权仍需手动确认。", tabProviders: "提供方", tabRecords: "活动", engine: "ACP 引擎", engineHint: "在模型选择器中选择 ACP 模型，照常使用输入框、附件和停止按钮。",
      delegateHint: "原生 DSH 与 ACP CLI（Grok Build、Antigravity、Claude Code、Pi）之间均可通过 spawn_agent、list_providers、send_message、list_agents、read_agent_result 双向互调。",
      warning: "外部 CLI 不受 DSH 沙箱限制，使用自身的登录态、工具和文件权限。", connect: "连接", reconnect: "重新连接", disconnect: "断开", newContext: "新建外部上下文",
      newContextConfirm: "从下一条消息开始新建外部上下文？DSH 历史和旧记录保留。", configuration: "配置", commands: "CLI 命令", directory: "目录", noConfig: "连接后会载入此 CLI 公布的模型、模式和选项。",
      model: "模型", mode: "模式", commandPick: "选择命令…", commandArgs: "参数", commandRun: "运行", commandHint: "作为普通消息发给外部 CLI；输入框里的斜杠命令仍由 DSH 处理。",
      "notice.feed": "CLI 会话提醒", "notice.recent": "本次连接轮次外收到的最近 8 条提醒。", "notice.info": "提示", "notice.warning": "警告", "notice.error": "错误",
      "notice.level": "CLI · {level}", "notice.turn": "本轮收到", "notice.connect": "连接时收到", "notice.session": "轮次间收到", "notice.fromTask": "CLI 任务：{id}",
      "notice.unavailable": "本地记录中找不到这条提醒。", "compact.late": "CLI 在该轮结束后补充了回报。", "compact.title": "CLI 上下文压缩", "compact.replay": "回放中的 CLI 压缩",
      "compact.summary": "CLI 报告的摘要", "compact.noSummary": "这些回报没有提供摘要。", "compact.in_progress": "压缩中", "compact.unsettled": "最后报告为进行中",
      "compact.completed": "压缩完成", "compact.failed": "压缩失败", "compact.cancelled": "压缩已取消", "compact.automatic": "自动压缩", "compact.manual": "手动压缩",
      "compact.idle": "空闲时压缩", "compact.preTokens": "压缩前：{n} token", "compact.postTokens": "压缩后：{n} token", "compact.durationMs": "耗时：{n} 毫秒",
      "compact.attachment": "预览附件 · {type}", "compact.noMedia": "找不到对应的历史附件。", contextRecent: "CLI 上下文 · 最近报告", contextRecorded: "CLI 报告的上下文",
      contextReplay: "回放中的上下文报告", ctxAt: "报告时间：{time}", ctxScope: "当前上下文窗口占用（非计费或额度）。", ctxCost: "会话累计费用：{amount} {unit}", ctxTotals: "CLI token 用量",
      ctxTotalsScope: "本轮结束时 CLI 返回的 token 用量。", ctxTotal: "总计", ctxInput: "输入", ctxOutput: "输出", ctxCacheRead: "缓存读取", ctxCacheWrite: "缓存写入", ctxThought: "推理",
      ctxModel: "报告模型：{model}", ctxEstimate: "上下文估算", ctxEstimatedUsage: "上下文估算：{used} / {size}（{percent}%）",
      ctxReportedUsage: "CLI 最近上报的上下文：{used} / {size}（{percent}%）", usageContext: "上下文 {used} / {size}（{percent}%）", usageCost: "费用 {amount} {currency}",
      unknownUsage: "此 Agent 尚未上报。", children: "ACP 子任务", childrenWaiting: "{n} 待回应", childrenRunning: "{n} 进行中", childrenReview: "{n} 需查看",
      childrenDone: "{n} 已完成", childrenIdle: "{n} 未运行", stop: "停止", pending: "待处理", expand: "展开轨迹", collapse: "收起轨迹", interruptedByUser: "已手动中断",
      interruptedByParent: "已被父智能体中断", interruptedByHook: "已中断：{reason}", interruptedDisposed: "已中断 · 会话已结束", interruptedArchived: "已中断 · 会话已归档",
      interruptedUnloaded: "已中断 · 插件已卸载", trace: "{name} 执行轨迹", traceTools: "{n} 次工具调用", traceTool: "1 次工具调用", traceFiles: "{n} 个文件有差异", traceFile: "1 个文件有差异",
      replyCollapsed: "{name} 回复已折叠", replyLines: "{n} 行", replyImages: "{n} 张图片", collapseReply: "收起结果", expandReply: "展开结果", collapseExcerpt: "收起回复",
      expandExcerpt: "展开全文", collapseTrace: "收起轨迹", handoff: "已交接 DSH 上下文", sameContext: "延续外部上下文", viewTimeline: "时间线", viewRaw: "原始事件", older: "加载更早记录",
      noEvents: "尚无执行事件。", noActivity: "本轮没有工具活动。", stderr: "CLI 日志输出", stopReason: "本轮结束：{reason}", turnError: "Agent 报错：{message}",
      configError: "设置被拒绝：{message}", planItems: "任务清单", planDocument: "方案正文", planRemoved: "CLI 已移除计划", planRecorded: "CLI 回报的计划原文。", planOpenFile: "查看当前文件",
      planDone: "已完成", planDoing: "进行中", planPending: "待开始", planEmpty: "没有列出步骤。", morePlanItems: "显示更多步骤", plan: "计划", highPriority: "高",
      planProgress: "{done}/{total} 项完成", "call.read": "读取文件", "call.search": "搜索", "call.edit": "编辑文件", "call.write": "写入文件", writeView: "写入详情",
      writeInput: "请求写入的正文", writePatch: "报告的补丁", writeEmpty: "请求写入的正文为空。", "call.delete": "删除", "call.move": "移动", "call.execute": "运行命令",
      "call.fetch": "访问网页", "call.think": "思考", "call.switch_mode": "切换模式", "call.pending": "等待执行", "call.unfinished": "未报告最终状态", "patch.launch": "启动时的预览",
      "patch.update": "CLI 更新中的补丁", "patch.completed": "完成回报中的补丁", "patch.failed": "失败回报中的补丁", "patch.permission": "本次审批中的补丁", "patch.recorded": "报告的补丁",
      patchCurrent: "在当前文件中查看报告的位置", patchFiles: "补丁文件（{n}）", patchAll: "全部报告片段", patchParts: "{n} 个片段", patchNoParts: "该文件没有结构化文本差异。", "patch.add": "新增文件",
      "patch.delete": "删除文件", "patch.move": "移动文件", "patch.updateFile": "修改文件", webSearch: "网页搜索", webPage: "抓取网页", webFind: "页内查找", webQuery: "报告的查询",
      webAddress: "网页地址", webPattern: "页内查找内容", webPrompt: "要求提取的内容", webOffset: "起始字符偏移", webAllow: "允许的域名", webDeny: "排除的域名", webPreview: "请求预览",
      webResponse: "工具回报", webRaw: "原始工具输出", webUpdate: "工具进度更新", webFailure: "失败回报", webNoReport: "此调用未附带结果文本。", webMore: "显示更多来源（剩余 {n} 项）",
      webSourceCount: "报告了 {n} 条来源", fileByName: "按名称查找", fileByDirectory: "浏览目录", dirRoot: "工作目录", dirBack: "返回目录", dirHint: "逐层列出当前目录，隐藏点文件，显示 Git 忽略项。",
      dirRefresh: "刷新目录", dirRestart: "重新打开当前工作目录", dirCount: "{n} 个可见条目", dirEmpty: "未返回可见条目。", dirPartial: "DSH 仅返回了部分目录内容。", dirFolder: "目录", dirFile: "文件",
      dirOther: "其他", dirBytes: "{n} 字节", dirMore: "显示更多条目", fileRefresh: "重新搜索", findFile: "查找文件", fileQuery: "文件名或路径",
      findFileHint: "按名称搜索当前工作目录，排除隐藏文件和 Git 忽略项。", foundFiles: "返回 {n} 个文件", fileHitsLimit: "结果已截断，请缩小范围", fileScanCut: "只检索了部分目录", moreFileHits: "显示更多文件",
      fileHitsBack: "返回文件结果", "batch.archive": "批量归档会话", "batch.restore": "批量恢复会话", "batch.confirm": "核对所选会话", "batch.choose": "请先勾选至少一个可操作的会话。",
      "batch.archiveNote": "归档所选会话并取消置顶；运行中、待回应或带工作树的会话将跳过。", "batch.restoreNote": "恢复所选会话，不自动打开或重建工作树。", "batch.active": "正在工作或等待回应", "batch.denied": "无操作权限",
      "batch.changed": "项目归属或归档状态已变化，请重新核对。", "batch.tree": "请在单个会话的归档入口核对工作树。", "batch.result": "各会话处理结果", "batch.archived": "已归档", "batch.restored": "已恢复",
      "batch.skipped": "未更改", findAgent: "查找会话", findAgentHint: "名称、项目、引擎、目录或 DSH 会话 ID", hereProjects: "当前项目", everyProject: "全部项目", finderScope: "查找范围",
      onlyPinned: "只看置顶", isPinned: "置顶", finderCount: "{n} 个会话", finderNoMatch: "没有符合这些条件的会话。", finderReset: "清除筛选", projectRename: "重命名项目",
      projectTitle: "项目名称", sameProjectTitle: "已有同名项目。", cancelEdit: "取消", agentMenu: "会话「{name}」的操作", archivedOpen: "先恢复此会话，再打开聊天。", "call.mcp": "MCP 工具",
      mcpArgs: "调用参数", mcpOutput: "报告的输出", mcpContent: "CLI 展示内容", mcpStructured: "结构化结果", mcpRequest: "请求附带的说明", mcpDisplayArgs: "请求中展示的参数",
      mcpAbsent: "未附原始参数", mcpTable: "相同字段的记录", mcpEmpty: "工具返回了空内容列表。", mcpEmptyDisplay: "CLI 在这里没有附展示内容。", mcpFields: "{n} 个字段", mcpItems: "{n} 项",
      mcpMore: "显示更多", mcpLess: "收起", mcpSource: "MCP 服务", streamReport: "终端回报", finalReport: "工具另报的输出", outputView: "命令输出",
      outputTail: "较早输出已省略，仅显示末尾 32 Ki 字符。", outputPartial: "未知的分包方式：只显示最近一次回报和之后的明确增量。", awaitingExit: "尚无终端退出回报", inspectData: "技术详情", proposed: "请求的改动",
      imageResult: "工具返回的图片", "decision.accepted": "已接受", "decision.rejected": "已拒绝", "decision.cancelled": "已取消", "decision.skipped": "已跳过",
      "decision.answered": "已回答", resource: "资源", pathMore: "另 {n} 处", clearField: "清除选择", form: "CLI 提问", formOptional: "选填", formRequired: "必填",
      formSubmit: "提交回答", formDecline: "不回答", formPreview: "查看选项示例", formHelp: "仅把填写的字段发给 CLI，请勿填写密码或令牌。", formMin: "最少 {n}", formMax: "最多 {n}",
      "form.accept": "已提交回答", "form.decline": "已拒绝回答", "form.cancel": "已取消", formWithdrawn: "CLI 已撤回", permission: "权限请求", question: "Agent 提问",
      "kind.plan": "计划审批", permitLaunch: "查看最初的工具调用", permitEarlier: "工具启动时的调用快照。", permitEmpty: "CLI 未随本次请求附带参数、文件位置或预览。", permitPast: "查看审批请求",
      permitReadOnly: "请求记录 · 只读", permitUnavailable: "无法读取对应的审批记录。", permitCallId: "调用 ID", permitCwd: "CLI 目录", permitOptions: "CLI 提供的选项",
      permitScopeOnce: "仅本次请求", permitScopeRemember: "后续请求可能沿用", permitGrant: "允许", permitRefuse: "拒绝", permitSelection: "当时的决定：{choice}",
      permitAutoSelection: "预设自动决定：{choice}", permitBypassSelection: "全跳过自动决定：{choice}", permanent: "选择“总是”类选项后，CLI 可能在后续请求中沿用。", approve: "批准计划", reject: "拒绝",
      rejectReason: "理由（可选）", answer: "提交答案", skip: "跳过", dismiss: "取消请求", "event.interaction": "请求：{title}", "event.expired": "请求已过期", input: "输入",
      output: "输出", terminal: "终端 {id}", tool: "工具调用", user: "你", assistant: "Agent", thinking: "思考", replay: "历史回放", providerList: "提供方", addProvider: "新增提供方",
      editProvider: "编辑提供方", newProviderTitle: "新增提供方", providerTemplates: "预设模板", providerTemplatesHint: "点击模板一键填入默认命令与参数，可继续按需修改。",
      providerTemplatesEditHint: "点击模板可套用默认命令与参数（保留当前 ID 与显示名称）。", templateAdded: "已添加", templateBlank: "空白配置", fieldId: "ID", fieldLabel: "显示名称",
      fieldCommand: "可执行文件", fieldCommandHint: "绝对路径或 PATH 中的名称。", fieldArgs: "参数", fieldArgsHint: "每行一个参数，例如 acp。也可直接粘贴 JSON 数组。请勿填写密钥。", save: "保存",
      saved: "已保存", remove: "删除", removeConfirm: "删除提供方「{label}」的配置？其执行记录仍然保留。", argsInvalid: "请每行填写一个参数，或粘贴 JSON 字符串数组。",
      providerHint: "先在终端完成 CLI 登录。修改在下次连接时生效。", check: "检查提供方", checkHint: "在该目录检测提供方连接并读取其能力列表。", cwd: "工作目录", cwdPlaceholder: "/项目/的/绝对路径", diagnose: "检查能力",
      discover: "查找 CLI 会话", capabilities: "能力", agent: "Agent", protocol: "协议", refreshModels: "刷新模型", modelsHint: "新建空 ACP 会话读取候选模型，不改变当前选择。",
      modelsLoaded: "发现 {n} 个候选模型。", modelPickerHint: "请在原 DSH 模型选择器中选择此会话使用的模型。", visibleModels: "显示在模型选择器中的模型",
      modelSelectionHint: "刷新或连接后默认在 DSH 模型选择器显示全部可用模型。取消勾选不想显示的模型并保存即可。", saveModels: "保存模型显示设置", modelsSaved: "模型列表已更新。", noModels: "请先刷新模型以载入候选项。",
      modelInfoHint: "模型会带着 CLI 公布的元信息、思考强度、上下文窗口和 Fast 属性出现在模型选择器中。", modelSearch: "搜索模型名称、ID 或说明…", showAllModels: "全部显示", hideAllModels: "全部隐藏",
      modelCountShown: "已显示 {shown} / {total}", modelFast: "Fast", modelUltracode: "Ultracode", modelContextOptions: "{values}", fast: "快速", context: "上下文",
      draftOptionHint: "所选属性会在发送下一条消息时自动应用。", providerConfig: "CLI 配置", hideConfig: "收起配置", closeDiag: "关闭", modesLabel: "模式", filterAll: "全部",
      filterVisible: "已显示", filterHidden: "已隐藏", filterThinking: "思考", filterFast: "Fast", filterUltracode: "Ultracode", filterMultiCtx: "多上下文",
      unsavedChanges: "{n} 项修改未保存", revertChanges: "撤销", saveChanges: "保存更改", activeConnected: "{n} 个已连接", activeWorking: "{n} 个运行中", activeWaiting: "{n} 个待审批",
      noModelsYet: "还没有为这个提供方拉取模型目录。", fetchModelsNow: "从 CLI 拉取模型列表", noMatchingModels: "没有符合当前搜索或筛选条件的模型。", resetFilters: "重置筛选", probeDirLabel: "测试目录（可选）",
      probeDirHint: "刷新模型或检测此 CLI 时使用的目录。留空时自动使用当前工作区或用户主目录。", modelsBadgeCount: "{shown}/{total} 模型", modelsNotFetched: "未拉取", cancelNew: "取消",
      modelContext: "上下文：{n} tokens", modelOutput: "输出上限：{n} tokens", modelInput: "输入：{types}", modelEfforts: "思考强度：{levels}", modelInfoUnknown: "CLI 未公布模型信息",
      modalityText: "文本", modalityImage: "图片", supported: "已公布", unsupported: "不支持", unreported: "未公布", authMethods: "登录方式", rawResult: "原始结果", none: "未公布",
      tierLabel: "订阅档位", authLabel: "登录状态", authSignedIn: "已登录", authSignedOut: "未登录", authUnknown: "未检测", authMethodLabel: "认证方式", authSignIn: "发起认证",
      authSigningIn: "认证中…", authSignOut: "退出登录", authSigningOut: "退出中…", authSignOutConfirm: "确定退出 {label} 的登录态？需先断开该提供方的活跃会话。",
      authSignedInDone: "已通过 {method} 完成认证。", authSignedOutDone: "已退出 {label} 登录态。", fieldExtraDirs: "附加工作区目录（可选）",
      fieldExtraDirsHint: "每行填写一个绝对路径；当 CLI 支持附加工作区目录（如 Antigravity）时自动传入。", fieldExtraDirsPlaceholder: "/path/to/another-repo",
      extraDirsInvalid: "每条附加目录都必须是绝对路径。", fieldExcludedMcp: "排除转发的 DSH MCP 服务器（可选）",
      fieldExcludedMcpHint: "勾选的服务器不会转发给此 CLI（如 CLI 已原生挂载 nowledge_mem 时勾选以防重复暴露）。", fieldExcludedMcpPlaceholder: "其他服务器名称", excludedMcpAdd: "添加",
      advancedOptions: "高级选项", excludedMcpInvalid: "排除的 MCP 名称只能包含字母、数字、连字符和下划线。", fieldSystemAppend: "追加系统指令（可选）",
      fieldSystemAppendHint: "当 CLI 支持附加系统指令扩展（如 Antigravity / Grok Build / Pi）时随会话创建或恢复传入。", fieldSystemAppendPlaceholder: "补充项目约定或约束说明…", subHeading: "订阅与用量",
      refreshUsage: "刷新用量", refreshingUsage: "刷新中…", usageUpdated: "订阅与用量已刷新。", usageUpdatedAt: "更新于 {time}", usageOpenDashboard: "查看网页用量 ↗",
      quotaLimit5h: "5 小时窗口", quotaLimit7d: "7 天总量", quotaLimitMonthly: "月度窗口", quotaLimitModel7d: "7 天 · {model}", quotaLimitDuration: "{hours} 小时窗口",
      quotaLimitExtra: "超额用量", quotaStatusWarn: "接近上限", quotaStatusRejected: "已达上限", quotaResetsAt: "重置于 {time}", quotaResetCredits: "可用免费重置次数：{n}",
      quotaCreditsBalance: "额度余额：{balance}", quotaCreditsUnlimited: "无限额度", quotaExtraEnabled: "已开启超额用量", quotaExtraActive: "正在使用超额用量",
      quotaHintUnfetched: "点击“刷新用量”读取当前 CLI 的登录账号与订阅配额。", quotaNoteCliNotExposed: "该 CLI 仅提供订阅档位与账号信息，未暴露个人订阅的实时配额接口。",
      quotaNoteAcpNotExposed: "该提供方目前未通过 ACP 或非交互 CLI 暴露订阅配额。", quotaNoteCustomOrApi: "未返回 claude.ai 订阅配额（当前可能使用 API Key、自定义网关，或关闭了非必要流量）。",
      quotaNoteSignedOut: "当前 CLI 未登录，请先在终端完成登录后再刷新。", localUsageLabel: "DSH 本地记录", localUsage24h: "近 24h：{sessions} 会话 · {turns} 轮",
      localUsage7d: "近 7d：{sessions} 会话 · {turns} 轮", localUsageTotal: "累计：{sessions} 会话 · {turns} 轮", cliActivityLabel: "本机 CLI 统计",
      cliActivityPeriod: "{period}：{requests} 请求 · {sessions} 会话", urlElicitation: "外部链接确认", urlOpen: "打开链接", urlAccept: "确认", urlDecline: "拒绝",
      urlHelp: "请核对链接后再打开或确认。", "cap.loadSession": "加载会话", "cap.resume": "恢复会话", "cap.fork": "分支会话", "cap.close": "关闭会话", "cap.options": "会话选项",
      "cap.steering": "运行中引导", "cap.additionalDirs": "附加目录", "cap.image": "图片输入", "cap.audio": "音频输入", "cap.embeddedContext": "嵌入上下文", "cap.list": "会话列表",
      "cap.mcpHttp": "HTTP MCP", "cap.mcpSse": "SSE MCP", "cap.authLogout": "协议登出", "cap.systemPromptAppend": "追加系统提示", discovered: "此目录下的 CLI 会话", more: "更多",
      noDiscovered: "没有找到会话。", loginHint: "若登录失败，请在终端执行 CLI 的登录命令后重新连接。", search: "搜索名称、提供方、目录或会话 ID", noRecords: "还没有执行记录。", noMatch: "没有匹配的记录。",
      nativeTag: "DSH 会话", childTag: "子任务", retiredTag: "已退役", archivedTag: "已归档", remoteId: "远端会话", dshSession: "DSH 会话", updated: "更新于", provider: "提供方",
      rename: "改名", archive: "归档", unarchive: "恢复归档", stopTurn: "停止本轮", back: "全部记录", archiveHint: "归档前请先断开，工作区文件和 CLI 历史保留。",
      nativeReadOnly: "这条记录属于 DSH 会话，请在该会话中发送消息。", storageError: "历史记录无法保存：{message}", confirmTitle: "确认操作", confirmAction: "确认", cancelAction: "取消",
      turnTrace: "ACP 轨迹", turnTraceHide: "收起 ACP 轨迹", turnTraceHint: "查看完整 ACP 执行轨迹、MCP 结构化输出、压缩记录与 CLI 日志", turnShowTrace: "查看轨迹", turnHideTrace: "收起轨迹",
      turnFailed: "本轮执行失败。", turnInterrupted: "本轮执行已中断。", stopEndTurn: "已完成", "tool.grepPaths": "搜索", "tool.enterPlanMode": "进入计划模式",
      "tool.exitPlanMode": "退出计划模式", "tool.memoryRecall": "召回记忆", "tool.semanticSearch": "语义搜索", "tool.searchTool": "搜索工具", "tool.toolSearch": "搜索工具",
      "tool.codemode": "代码执行", "tool.workflow": "工作流", "tool.task": "管理任务", "tool.TaskGet": "查看任务", "tool.TaskCreate": "创建任务", "tool.TaskUpdate": "更新任务",
      "tool.TaskList": "列出任务", "tool.TaskStop": "停止任务", "task.pending": "待处理", "task.in_progress": "进行中", "task.completed": "已完成", "task.deleted": "已删除",
      "task.cancelled": "已取消", "task.failed": "失败", "tool.schedule": "定时任务", "tool.swarm": "多代理协作", "tool.subagents": "子代理管理", "tool.defineSubagent": "定义子代理",
      "tool.monitor": "监控", "tool.spawnAgent": "委派子智能体", "tool.listProviders": "查询可用引擎", "tool.readAgentResult": "读取子任务结果", "tool.openPlanFile": "打开计划文件",
      "tool.inspect": "查看", "tool.stopped": "已中止", openInSidebar: "右侧分屏打开", attentionIndicator: "{n} 个 ACP 子任务等待回应", panelMore: "显示其余 {n} 个", panelLess: "收起",
      panelFoldAria: "{label}（子智能体）", panelOpenAsideAria: "在右侧分屏打开 {name}", panelTokens: "{value} tok", panelContextUsage: "{used} / {size} ({pct}%)",
      panelReasoning: "思考 {value}", panelExpandBranch: "展开 {name}", panelCollapseBranch: "收起 {name}", panelLoadError: "无法读取子智能体列表", headerSubagents: "子智能体",
      headerModeContinuable: "可继续", headerModeOneShot: "一次性", headerModeExternal: "外部", headerStatusRunning: "运行中", headerStatusDone: "已完成",
      headerStatusIdle: "未运行", childrenExternal: "{n} 外部", subagentsRunningIndicator: "{n} 个子智能体运行中", archiveSubagent: "归档子会话",
      archiveSubagentAria: "归档 {name}", restoreSubagent: "恢复子会话", restoreSubagentAria: "恢复 {name}", archivedSubagents: "已归档 {n}", childrenArchived: "{n} 已归档",
      archiveSubagentActiveTitle: "停止并归档子会话", archiveSubagentActiveConfirm: "「{name}」仍在运行。停止其当前任务并归档此子会话？", archiveSubagentStopAction: "停止并归档",
      archiveSubagentFailed: "归档子会话失败：{message}", restoreSubagentFailed: "恢复子会话失败：{message}", qRecommended: "推荐", qCustomPlaceholder: "输入你的答案", qNext: "下一题",
      qPrev: "上一题", qNextAria: "下一题", qSubmit: "提交", qMinimize: "收起问题卡片", qMaximize: "展开问题卡片", qCancel: "放弃整组问题", qIncomplete: "请先完成这道问题。",
      qUnanswered: "请选择一个选项或填写自定义答案。", qRangeInvalid: "请输入符合范围要求的数值。", qYes: "是", qNo: "否", approvalWaiting: "等待审批", approvalDetailAria: "审批详情",
      planReviewHeader: "计划待审", planApprove: "同意执行", planReject: "拒绝", permitAllowOnce: "允许一次", permitAllowAlways: "始终允许", permitReject: "拒绝",
      permitRejectAlways: "始终拒绝", prevRequest: "上一条请求", nextRequest: "下一条请求", collapseApproval: "收起审批卡片", expandApproval: "展开审批卡片", onLabel: "开启",
      offLabel: "关闭", waitNext: "正在等待 {name} 下一步", waitNextElapsed: "正在等待 {name} 下一步 · {duration}", waitNextGeneric: "正在等待外部代理下一步",
      waitNextGenericElapsed: "正在等待外部代理下一步 · {duration}", waitBgSingle: "正在等待后台任务：{label}", waitBgSingleElapsed: "正在等待后台任务：{label} · {duration}",
      waitBgMany: "正在等待 {n} 个后台任务 · {label}", waitBgManyElapsed: "正在等待 {n} 个后台任务 · {label} · {duration}", waitChildApproval: "正在等待 {n} 个子任务审批或回复",
      waitSilent: "已静默 {duration}", waitDetach: "转入后台", waitStop: "终止", waitRestartCli: "强停并重连",
      retryRateLimit: "{name} 触发限流或配额限制（HTTP {status}），第 {attempt} 次重试（{duration}后）", retryRateLimitNow: "{name} 触发限流或配额限制（HTTP {status}），正在第 {attempt} 次重试",
      retryRateLimitNoCode: "{name} 触发限流或配额限制，第 {attempt} 次重试（{duration}后）", retryRateLimitNoCodeNow: "{name} 触发限流或配额限制，正在第 {attempt} 次重试",
      retryTransport: "{name} 上游请求异常（{detail}），第 {attempt} 次重试（{duration}后）", retryTransportNow: "{name} 上游请求异常（{detail}），正在第 {attempt} 次重试",
      retryGeneric: "外部代理", bgTasksRunning: "{n} 运行中", bgTasksIndicator: "{n} 个 ACP 后台任务运行中", bgTasksSettled: "已结束 {n}", bgTasksClear: "清空",
      bgTasksMoreRunning: "显示其余 {n} 个运行中", bgTasksMoreSettled: "显示其余 {n} 个已结束", bgTasksFoldRunningAria: "{label}（运行中的 ACP 后台任务）",
      bgTasksFoldSettledAria: "{label}（已结束的 ACP 后台任务）", bgTasksExpandAria: "展开 {label} 的详情", bgTasksCollapseAria: "收起 {label} 的详情", bgTaskSubCalls: "{n} 步",
      bgTaskLastActive: "{duration}前有活动", bgTaskRunningHint: "正在外部 CLI 后台运行，完成后将在此展示输出。", bgTaskRunningOpaque: "正在外部 CLI 内运行，ACP 未暴露实时输出。可使用下方操作转后台继续对话或终止任务。",
      bgTaskUncertainStop: "本轮已取消，但外部 CLI 后台进程可能仍在运行。如需彻底清理，请强停并重连 CLI。", bgTaskWakeupTitle: "后台完成回报", bgTaskActionDetach: "不再等待",
      bgTaskActionAgentStop: "让代理终止", bgTaskActionRestart: "强停并重连", bgTaskActionDismiss: "清除", bgTaskRestartTitle: "强停并重连外部 CLI",
      bgTaskRestartBody: "将终止当前会话的外部 CLI 进程树，以彻底清理全部运行中的后台命令与守护进程。会话上下文会保留，下一次发送消息时自动重连恢复。", bgTaskRestartAction: "强停并重连",
      bgTaskTruncated: "较早输出已截断（仅保留末尾 16 KiB）。", engineConnected: "已连接 {n}", engineReady: "就绪", engineConfigured: "待命", engineUnchecked: "未检测",
      engineError: "不可用", probeLatency: "探测延迟", probeRetry: "重新检测", ctxReceiptTitle: "上下文回执", ctxSummarySent: "已转发 {n}", ctxSummaryCompacted: "已裁剪 {n}",
      ctxSummarySkipped: "未转发 {n}", ctxSummaryMcp: "MCP {n}", ctxActionSent: "已转发", ctxActionCompacted: "已裁剪", ctxActionDropped: "未转发",
      ctxActionIgnored: "CLI 接管", ctxReasonHostOnly: "仅 DSH 宿主有效", ctxReasonCliOwned: "由外部 CLI 接管", ctxReasonPolicyOff: "已在设置中关闭", ctxReasonEmpty: "空快照",
      ctxReasonMarkdownOnly: "已折叠 JSON 为 Markdown", ctxReasonHandoff: "首次交接", ctxReasonDelta: "增量同步", ctxReasonSystemPromptAppend: "通过 CLI 扩展追加",
      ctxReasonDedupWorkspace: "已去重 CLI 原生加载的根目录规则", ctxReasonBudgetTrim: "已裁剪以适配 ACP 交接上限", ctxKindSystemPrompt: "DSH 系统提示词",
      ctxKindHostBridge: "DSH ACP 桥接指令", ctxKindRuntimeContext: "运行时上下文", ctxKindSkillCatalog: "DSH 技能目录", ctxKindAgentInstructions: "工作区指令",
      ctxKindTimeContext: "时间与时区", ctxKindNowledge: "DSH Nowledge 上下文", ctxKindDshHistory: "跨引擎历史交接", ctxKindSkillInvocation: "手动调用的技能",
      ctxKindSessionReference: "引用的会话", ctxKindDeveloper: "DSH 开发者消息", ctxChars: "{n} 字符", ctxCharsReduced: "{before} → {after}", ctxHistoryCount: "{n} 条消息",
      ctxMcpMounted: "已挂载 MCP", ctxMcpProxied: "代理 DSH MCP：{names}", ctxMcpNone: "未挂载 MCP", ctxExcludedMcpLabel: "已排除 MCP", ctxScopeTitle: "DSH 上下文转发",
      ctxScopeOwned: "由外部 CLI 接管：系统提示词、内置工具、技能与权限（DSH 的运行时上下文与技能目录不会转发）。", ctxScopeHint: "对该提供方从下一轮起生效；关闭 CLI 自身已加载的项可避免重复注入。",
      ctxPolicyAgentInstructions: "转发工作区指令（AGENTS.md）", ctxPolicyTimeContext: "转发时间与时区快照", ctxPolicyNowledge: "转发 DSH 侧 Nowledge 上下文",
      ctxPolicySystemPromptAppend: "通过 CLI 扩展追加 DSH 系统提示词（Antigravity / Grok Build / Pi）", ctxExtraDirsLabel: "附加目录",
    }
    return { en, zh }
  },
  meta: () => ({
    stylesheets: {
      'client.shared.css': { text: () => `:where(.acpw) *,:where(.acpw) *::before,:where(.acpw) *::after{box-sizing:border-box}
:where(.acpw) :is(p,h1,h2,h3,ul,ol,dl,dd,fieldset,legend){margin:0;padding:0}
:where(.acpw) :is(ul,ol){list-style:none}
:where(.acpw) fieldset{border:0;min-width:0}
.acpw :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.aw-muted{color:var(--dsw-alias-label-tertiary)}
.aw-ellipsis{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.aw-row{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.aw-grow{flex:1 1 auto;min-width:0}
.aw-file-hit{display:grid;text-align:start;gap:2px;width:100%;padding:6px 8px;background:none;color:inherit;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,8px);font:inherit;cursor:pointer;overflow-wrap:anywhere}
.aw-directory-list{display:grid;gap:2px}
.aw-dir-entry{grid-template-columns:4em minmax(0,1fr) auto;align-items:center;gap:8px}
.aw-dir-entry:disabled{cursor:default}
.aw-file-hit[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}
@media (hover:hover){.aw-file-hit:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}}
.aw-strong{font-weight:500}
.aw-error{color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px;overflow-wrap:anywhere}
.aw-note{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.aw-warn{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.aw-warn>svg{flex:none;margin-top:1px;color:var(--dsw-alias-state-warn-primary)}
.aw-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;overflow-wrap:anywhere}
.aw-sel{display:inline-flex;min-width:0;max-width:220px}
.aw-sel-b.aw-sel-b{max-width:100%;min-width:0;justify-content:space-between;gap:6px;font-weight:400}
.aw-sel-l{flex:1 1 auto;min-width:0;text-align:left}
.aw-sel-c{display:inline-flex;flex:none;color:var(--dsw-alias-label-tertiary);transition:transform 120ms ease}
.aw-sel-c[data-open=true]{transform:rotate(180deg)}
.aw-sel-f{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:12px}
.aw-menu-item-copy{display:flex;flex-direction:column;gap:2px;min-width:0;max-width:260px;white-space:normal}
.aw-menu-item-label{font-size:13px;line-height:18px;font-weight:400;color:inherit}
.aw-menu-item-desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.aw-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.aw-field>span:first-child{font-size:12px;color:var(--dsw-alias-label-secondary)}
.aw-field .aw-input{width:100%}
.aw-textarea{width:100%;min-height:60px;resize:vertical;padding:8px 12px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;transition:border-color 120ms ease}
.aw-textarea:focus{border-color:var(--dsw-alias-state-business-primary)}
.aw-danger-text.aw-danger-text{color:var(--dsw-alias-state-error-primary)}
.aw-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
.aw-confirm-body{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);max-height:50dvh;overflow:auto;overscroll-behavior:contain}
.aw-dock{container-type:inline-size;display:flex;flex-direction:column;gap:var(--dsh-composer-stack-gap,6px);flex:none;margin:0 auto;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px))}
.aw-card{position:relative;isolation:isolate;border-radius:var(--dsw-radius-lg,12px);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-panel);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.aw-card::before{content:'';position:absolute;z-index:-1;inset:0;border-radius:inherit;pointer-events:none;background:var(--dsw-specific-menu,var(--dsw-alias-bg-base));backdrop-filter:var(--dsw-menu-backdrop-filter)}
@media (max-width:768px),(pointer:coarse){.aw-card::before{background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
.aw-card[data-tone=warn]{--dsw-elevation-stroke-color:var(--dsw-alias-state-warn-secondary)}
.aw-bar{display:flex;align-items:center;gap:8px;min-height:36px;padding:4px 6px 4px 12px;min-width:0}
.aw-bar-title{font-weight:500;white-space:nowrap}
.aw-quiet .aw-bar{min-height:32px;padding-left:4px}
.aw-quiet .aw-label{font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.aw-info{display:flex;flex-direction:column;gap:6px;padding:0 4px 6px}
.aw-panel{display:flex;flex-direction:column;gap:14px;padding:12px;border-top:.5px solid var(--dsw-alias-border-l1);max-height:min(46dvh,440px);overflow-y:auto;overscroll-behavior:contain}
.aw-section{display:flex;flex-direction:column;gap:8px;min-width:0}
.aw-section>h3{font-size:12px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.aw-config{display:flex;flex-wrap:wrap;gap:10px 16px}
.aw-config .aw-field{flex:1 1 160px;min-width:0;max-width:280px}
.aw-config .aw-sel,.aw-config .aw-sel-b{max-width:none;width:100%}
.aw-model-list{display:flex;flex-direction:column;max-height:280px;overflow-y:auto;overscroll-behavior:contain}
.aw-notice{min-width:0;border-inline-start:2px solid var(--dsw-alias-border-l4);padding-inline-start:6px;overflow-wrap:anywhere}
.aw-notice[data-level=warning]{border-color:var(--dsw-alias-state-warn-primary)}
.aw-notice[data-level=error]{border-color:var(--dsw-alias-state-error-primary)}
.aw-retry{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:var(--dsw-radius-sm);border:1px solid var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;min-width:0}
.aw-retry-icon{display:inline-flex;flex:none;color:var(--dsw-alias-state-warn-primary)}
.aw-retry-text{min-width:0;overflow-wrap:anywhere}
.aw-batch-choice{display:flex;align-items:center;gap:8px;padding-block:4px;min-width:0;overflow-wrap:anywhere}
.aw-batch-choice input{flex:none}
.aw-connection-notices{min-width:0}
.aw-connection-notices>.aw-section{margin-inline-start:8px}
.aw-compact-summary{display:grid;gap:4px;max-height:18rem;overflow:auto;overflow-wrap:anywhere;overscroll-behavior:contain}
.aw-usage-meter{width:50px;height:5px;border-radius:4px;background:var(--dsw-alias-border-l1);overflow:hidden}
.aw-usage-meter>i{display:block;height:100%;background:var(--dsw-alias-label-secondary)}
.aw-usage-meta,.aw-usage-detail{font-variant-numeric:tabular-nums}
.aw-usage-detail{display:grid;gap:5px;padding:6px 12px 8px 30px}
.aw-usage-detail dl{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:3px 14px;margin:0}
.aw-usage-detail dd{margin:0}
.aw-switch{display:inline-flex;align-items:center;gap:8px;font-size:13px;line-height:20px}
.aw-bar-error{padding:0 12px 8px}
@container (max-width:560px){.aw-bar .aw-hide-narrow{display:none}}
.aw-icon-btn{display:grid;place-items:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-icon-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-icon-btn:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}
.aw-q-card{display:flex;flex:none;flex-direction:column;width:100%;max-height:min(68dvh,520px);padding:0 0 10px;border:0;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-specific-input-major);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2-darkmode-thin,var(--dsw-alias-border-l2));box-shadow:var(--dsw-elevation-panel);color:var(--dsw-alias-label-primary);overflow:hidden;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.aw-q-card[data-inline=true]{border:.5px solid var(--dsw-alias-border-l2);box-shadow:none}
.aw-q-card[data-minimized=true]{max-height:none;padding-bottom:0}
.aw-q-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-shrink:0;padding:18px 20px 0 24px}
.aw-q-card[data-minimized=true] .aw-q-head{padding-bottom:14px}
.aw-q-heading{flex:1;min-width:0}
.aw-q-eyebrow{margin-bottom:4px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.aw-q-head-actions{display:flex;align-items:center;gap:4px;flex-shrink:0;margin-left:auto}
.aw-q-title{margin:0;font-size:16px;line-height:22px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;white-space:pre-wrap}
.aw-q-card[data-minimized=true] .aw-q-title{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.aw-q-body{display:flex;flex:1 1 auto;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain}
.aw-q-title-wrap{flex-shrink:0;margin:4px 24px 0}
.aw-q-desc{flex-shrink:0;margin:6px 24px 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;overflow-wrap:anywhere;white-space:pre-wrap}
.aw-q-options{display:flex;flex-direction:column;gap:2px;margin:8px 0 0;padding:4px 12px}
.aw-q-option-wrap{display:flex;flex-direction:column;gap:4px}
.aw-q-option-row{position:relative;width:100%;min-height:40px;flex-shrink:0;border:.5px solid transparent;border-radius:var(--dsw-radius-md,10px);background:transparent;transition:background-color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-q-option-row[data-interactive=true]:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-q-option-row[data-selected=true]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}
.aw-q-option{display:flex;align-items:flex-start;gap:8px;width:100%;min-width:0;min-height:40px;padding:8px 12px 8px 8px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.aw-q-option:disabled{cursor:default}
.aw-q-num{display:grid;place-items:center;flex:0 0 20px;width:20px;height:20px;margin-top:2px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;line-height:18px}
.aw-q-check{display:grid;place-items:center;flex:0 0 20px;width:20px;height:20px;margin-top:2px}
.aw-q-check::before{content:'';grid-area:1/1;width:14px;height:14px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-xs,4px);transition:background-color 120ms ease,border-color 120ms ease}
.aw-q-check>svg{grid-area:1/1}
.aw-q-check[data-checked=true]{color:var(--dsw-alias-label-primary-foreground)}
.aw-q-check[data-checked=true]::before{border-color:var(--dsw-alias-label-primary);background:var(--dsw-alias-label-primary)}
.aw-q-copy{display:flex;flex:1;flex-direction:column;gap:2px;min-width:0}
.aw-q-line{display:flex;max-width:100%;align-items:baseline;flex-wrap:wrap;gap:2px 6px}
.aw-q-label{font-size:14px;line-height:24px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.aw-q-badge{padding:0 4px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-specific-sidebar-nav-item-active-accent);color:var(--dsw-alias-button-info-fill);font-size:11px;line-height:18px;font-weight:500;white-space:nowrap}
.aw-q-opt-desc{display:block;color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:20px;font-weight:400;overflow-wrap:anywhere;white-space:pre-wrap}
.aw-q-preview{margin:0 12px 4px 36px}
.aw-q-custom-row{display:flex;align-items:flex-start;gap:8px;width:100%;min-height:40px;flex-shrink:0;padding:8px 12px 8px 8px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,10px);transition:background-color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-q-custom-row:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-q-custom-row:focus-within:not([data-yielded=true]),.aw-q-custom-row[data-active=true]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}
.aw-q-field{display:grid;min-width:0;--dsh-answer-field-padding:0;border-radius:var(--dsw-radius-xs,6px)}
.aw-q-field:focus-within{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.aw-q-field>*{grid-area:1/1;min-width:0;padding:var(--dsh-answer-field-padding);font:inherit;font-size:14px;line-height:24px;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}
.aw-q-field-mirror{box-sizing:content-box;max-height:144px;overflow:hidden;visibility:hidden}
.aw-q-field-input{resize:none;overflow-y:auto;border:0;outline:none;background:transparent;color:var(--dsw-alias-label-primary);caret-color:var(--dsw-alias-state-business-primary)}
.aw-q-field-input::placeholder{color:var(--dsw-alias-label-caption)}
.aw-q-inline{flex:1;min-width:0}
.aw-q-block{min-height:64px;flex-shrink:0;margin:0 12px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);--dsh-answer-field-padding:8px 12px;transition:border-color 120ms ease}
.aw-q-block:focus-within{border-color:var(--dsw-alias-state-business-primary)}
.aw-q-num-wrap{margin:0 12px}
.aw-q-footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-shrink:0;margin-top:12px;padding:0 24px 0 19px}
.aw-q-pager{display:flex;align-items:center;gap:6px;flex-shrink:0}
.aw-q-progress{padding:0 4px;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:24px;font-weight:500;white-space:nowrap;word-spacing:-2px;font-variant-numeric:tabular-nums}
.aw-q-feedback{flex:1;min-width:0;min-height:16px;color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px;text-align:right;overflow-wrap:anywhere}
.aw-q-actions{display:flex;align-items:center;gap:10px;flex-shrink:0}
.aw-composer-takeover{display:flex;flex-direction:column;align-items:center;width:100%;padding:8px calc(var(--dsh-composer-side-clearance,16px) + 16px) 12px}
.aw-composer-takeover>.aw-approval-card,.aw-composer-takeover>.aw-plan-card,.aw-composer-takeover>.aw-q-card{max-width:var(--dsh-chat-content-width,760px)}
.aw-approval-card{display:flex;flex:none;flex-direction:column;overflow:hidden;width:100%;max-height:min(68dvh,520px);border:1px solid var(--dsw-alias-state-warn-secondary);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-specific-input-major);box-shadow:var(--dsw-shadow-lv2);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.aw-approval-card[data-inline=true]{box-shadow:none}
.aw-approval-card[data-collapsed=true]{max-height:none}
.aw-dock .aw-approval-card,.aw-dock .aw-plan-card,.aw-dock .aw-q-card{max-height:min(48dvh,380px)}
.aw-approval-strip{display:flex;flex:none;align-items:center;gap:8px;min-width:0;padding:10px 16px;background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-primary);font-size:13px;line-height:18px}
.aw-approval-strip-title{flex:none;white-space:nowrap}
.aw-approval-strip-sub{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;opacity:.88}
.aw-approval-strip-end{display:inline-flex;flex:none;align-items:center;gap:2px;margin-left:auto}
.aw-approval-strip .aw-icon-btn{color:var(--dsw-alias-state-warn-primary)}
.aw-approval-pager{display:inline-flex;flex:none;align-items:center;gap:2px}
.aw-approval-count{padding:0 4px;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-approval-body{display:flex;flex:1 1 auto;flex-direction:column;gap:6px;box-sizing:border-box;min-width:0;min-height:0;max-height:min(var(--dsh-composer-text-max-height,336px),44dvh);overflow-y:auto;overscroll-behavior:contain;padding:12px 16px 4px}
.aw-approval-body .aw-call-detail{padding:0}
.aw-approval-headline{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:500;line-height:24px;overflow-wrap:anywhere}
.aw-approval-command{margin:0;color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:13px;line-height:20px;white-space:pre-wrap;word-break:break-all}
.aw-approval-actions{display:flex;flex:none;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;max-height:160px;overflow-y:auto;overscroll-behavior:contain;padding:14px 16px}
.aw-approval-opt-btn{max-width:100%}
.aw-approval-hint{margin-right:auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
@media (hover:hover){.aw-btn-reject.aw-btn-reject:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);--dsh-button-outline-color:transparent}}
.aw-permit-history{display:flex;flex-direction:column;gap:4px;min-width:0;max-width:100%}
.aw-permit-row{display:flex;align-items:center;gap:6px;min-height:24px;min-width:0;max-width:100%;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.aw-permit-icon{display:grid;flex:none;place-items:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-permit-title{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.aw-permit-toggle{display:inline-flex;flex:none;align-items:center;gap:3px;height:22px;margin-left:2px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-permit-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}}
.aw-permit-toggle[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
.aw-permit-chevron{flex:none;transition:transform 120ms ease;transform:rotate(-90deg)}
.aw-permit-toggle[aria-expanded=true] .aw-permit-chevron{transform:none}
.aw-permit-context{margin:2px 0 4px 8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-inline-start:2px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill)}
.aw-permit-context-head{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.aw-plan-card{display:flex;flex:none;flex-direction:column;overflow:hidden;width:100%;max-height:min(68dvh,520px);border:0;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-specific-input-major);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.aw-plan-card[data-inline=true]{border:.5px solid var(--dsw-alias-border-l2);box-shadow:none}
.aw-plan-card[data-collapsed=true]{max-height:none}
.aw-plan-strip{display:flex;flex:none;align-items:center;gap:8px;min-width:0;padding:12px 16px;background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-primary);font-size:14px;line-height:20px}
.aw-plan-strip .aw-icon-btn{color:var(--dsw-alias-state-warn-primary)}
.aw-plan-body{display:flex;flex:1 1 auto;flex-direction:column;gap:8px;min-width:0;min-height:0;max-height:min(45dvh,380px);overflow-y:auto;overscroll-behavior:contain;padding:14px 16px 8px}
.aw-plan-title{font-size:15px;font-weight:500;line-height:22px;color:var(--dsw-alias-label-primary)}
.aw-plan-overview{font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.aw-plan-footer{display:flex;flex:none;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;padding:8px 16px 12px}
.aw-plan-footer .aw-reason{flex:1 1 180px;min-width:0;max-width:320px;margin-right:auto}
.aw-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.aw-bg-head{display:flex;align-items:center;justify-content:space-between;min-height:24px;margin-top:4px;padding:0 6px;border-top:.5px solid var(--dsw-alias-border-l1)}
.aw-bg-head:first-child{margin-top:0;border-top:0}
.aw-bg-toggle,.aw-bg-clear{display:inline-flex;align-items:center;gap:2px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;cursor:pointer}
.aw-bg-toggle:focus-visible,.aw-bg-clear:focus-visible{color:var(--dsw-alias-label-secondary)}
.aw-bg-toggle-chev{transform:rotate(-90deg);transition:transform 120ms ease}
.aw-bg-toggle-chev[data-open=true]{transform:none}
.aw-bg-item{display:flex;flex-direction:column}
[data-acp-bg-row]{position:relative}
[data-acp-bg-row]>[data-row-part=body]::after{position:absolute;inset:0;border-radius:inherit;content:''}
[data-acp-bg-row]>[data-row-part=trailing]{pointer-events:none}
.aw-bg-label{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-bg-chev{display:grid;pointer-events:none;flex:none;align-self:center;place-items:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary);transition:transform 120ms ease}
.aw-bg-chev[data-open=true]{transform:rotate(180deg)}
.aw-bg-panel{margin:2px 6px 6px;--dsl-terminal-command-whitespace:pre-wrap;--dsl-terminal-line-whitespace:pre-wrap;--dsl-terminal-output-max-height:288px}
.aw-bg-panel [data-terminal]{--dsl-terminal-gutter:12px;--dsl-terminal-font:var(--dsw-font-markdown-code-block-small,12px/18px ui-monospace,SFMono-Regular,Menlo,monospace);--dsl-terminal-line-height:18px;margin:0;border:.5px solid var(--dsw-alias-border-l1)}
.aw-bg-note{margin:0 2px 6px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px}
.aw-bg-note[data-error]{color:var(--dsw-alias-state-error-primary)}
.aw-bg-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 2px 6px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.aw-bg-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 2px 6px}
.aw-bg-btn{display:inline-flex;align-items:center;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer}
.aw-bg-btn:disabled{opacity:.5;cursor:default}
.aw-bg-btn[data-tone=danger]{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.aw-bg-wakeup{margin:0 2px 6px;padding:6px 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:pre-wrap;word-break:break-word}
@media (hover:hover){.aw-bg-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-sp-progress{min-width:0;overflow:hidden;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;text-overflow:ellipsis;white-space:nowrap}
.aw-sp-progress-warn{color:var(--dsw-alias-state-warn-primary)}
.aw-sp-list{display:flex;flex-direction:column;min-width:0;margin:0;padding:0;list-style:none}
.aw-sp-meta{display:flex;align-items:center;gap:4px;min-width:0;margin-top:1px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.aw-sp-model{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-sp-detail-warn{color:var(--dsw-alias-state-warn-primary)!important}
.aw-sp-detail-error{color:var(--dsw-alias-state-error-primary)!important}
.aw-sp-duration{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:20px;font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-sp-badge-warn{flex:none;color:var(--dsw-alias-state-warn-primary);font-size:11px;font-weight:500;line-height:18px;white-space:nowrap}
.aw-sp-btn{display:inline-flex;flex:none;align-items:center;justify-content:center;width:24px;height:24px;margin:-2px -4px -2px 0;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:0 0;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:color 120ms ease,background-color 120ms ease,opacity 120ms ease}
.aw-sp-btn:disabled{opacity:.4;cursor:default}
.aw-sp-row-archived{opacity:.68}
.aw-sp-row-archived [data-row-part=body]{cursor:default}
.aw-sp-tree-toggle{position:relative;z-index:1;display:inline-flex;flex:none;align-items:center;justify-content:center;width:24px;height:24px;margin:-2px -6px -2px -4px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:0 0;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:color 120ms ease,transform 120ms ease}
.aw-sp-tree-toggle[data-open=true]>svg{transform:rotate(90deg)}
.aw-sp-nested{display:flex;flex-direction:column;margin:0;padding:0 0 0 14px;list-style:none}
.aw-sp-error{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 6px;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
.aw-hdr-sub{position:relative;display:inline-flex;align-items:center;min-width:0}
.aw-hdr-action-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.aw-hdr-action-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.aw-hdr-action-btn:disabled{opacity:.45;cursor:default}
.aw-hdr-err{margin:4px 6px 2px;font-size:11px;line-height:16px}
.aw-review-patch{overflow:auto;max-width:100%;font:12px/1.55 ui-monospace,monospace}
.aw-patch-line{display:grid;grid-template-columns:4em 4em minmax(max-content,1fr);min-width:max-content}
.aw-patch-line>span,.aw-patch-line>button{text-align:end;padding:0 6px;color:var(--dsw-alias-label-tertiary)}
.aw-patch-line>button{font:inherit;background:none;border:0;cursor:pointer;text-decoration:underline}
.aw-patch-line>code{font:inherit;white-space:pre;padding-inline-start:7px}
.aw-patch-line[data-side=add]{background:var(--dsw-alias-code-diff-added)}
.aw-patch-line[data-side=del]{background:var(--dsw-alias-code-diff-deleted)}
.aw-patch-hunk{color:var(--dsw-alias-label-secondary);white-space:pre;padding:3px 0}
.aw-review-preview{border-inline-start:2px solid var(--dsw-alias-border-l1);padding-inline-start:10px;min-width:0}
.aw-task-lane{min-width:0;border-inline-start:2px solid var(--dsw-alias-border-l1);padding-inline-start:8px;margin-inline-start:5px}
.aw-task-origin{font-size:11px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.aw-task-nav{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-width:0}
.aw-task-nav>.aw-strong{overflow-wrap:anywhere}
.aw-task-scope{display:grid;gap:4px;padding:7px 0;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.aw-task-progress{min-width:0;font-size:13px}
.aw-task-progress .aw-text{max-height:12em;overflow:auto}
.aw-trace{margin:2px 0;min-width:0}
.aw-trace-head{display:flex;align-items:center;gap:8px;min-height:28px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.aw-trace-toggle{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0;min-height:28px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:inherit;font:inherit;text-align:left;cursor:pointer}
.aw-trace-chevron{flex:none;margin-left:auto;color:var(--dsw-alias-label-tertiary)}
.aw-trace-body{display:flex;flex-direction:column;gap:8px;padding:4px 0 6px;min-width:0}
.aw-trace-foot{display:flex;justify-content:flex-end;padding-top:2px}
.aw-reply-toggle{display:flex;align-items:center;gap:8px;width:100%;min-height:28px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;text-align:left;cursor:pointer}
.aw-reply-toggle[data-open=true]{width:fit-content;padding:0 8px}
.aw-reply-clamped{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.aw-trace-meta{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);min-width:0}
.aw-trace-meta .aw-path{max-width:min(100%,360px)}
.aw-ctx-receipt{display:flex;flex-direction:column;gap:4px;min-width:0}
.aw-ctx-toggle{display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;min-height:24px;padding:2px 6px;border:0;border-radius:var(--dsw-radius-sm);background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer}
@media (hover:hover){.aw-bg-toggle:hover,.aw-bg-clear:hover{color:var(--dsw-alias-label-secondary)}.aw-sp-btn:hover:not(:disabled),.aw-sp-tree-toggle:hover{color:var(--dsw-alias-label-primary)}.aw-sp-stop:hover:not(:disabled){color:var(--dsw-alias-state-error-primary)}.aw-hdr-action-btn:hover:not(:disabled),.aw-trace-toggle:hover,.aw-reply-toggle:hover,.aw-ctx-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-ctx-list{display:flex;flex-direction:column;gap:4px;margin-inline-start:6px;padding:4px 0 4px 10px;border-inline-start:1.5px solid var(--dsw-alias-border-l1);min-width:0}
.aw-ctx-row{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;font-size:12px;line-height:18px;min-width:0}
.aw-ctx-name{color:var(--dsw-alias-label-primary);font-weight:500}
.aw-ctx-label{color:var(--dsw-alias-label-secondary);max-width:min(100%,320px)}
.aw-ctx-meta{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.aw-ctx-scope{display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l1);min-width:0}
.aw-ctx-switches{display:flex;flex-direction:column;gap:6px;min-width:0}
.aw-ctx-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.aw-summary{color:var(--dsw-alias-label-tertiary);font-size:12px;margin-left:8px;font-weight:400}
.aw-list{display:flex;flex-direction:column;gap:2px;min-width:0}
.aw-detail{display:flex;flex-direction:column;gap:8px;padding:2px 0 8px 26px;min-width:0}
.aw-patch-select{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;font-size:12px}
.aw-patch-select .aw-sel{max-width:100%}
.aw-locs{display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12px;min-width:0}
.aw-file-link{padding:2px 0;max-width:100%;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
@media (hover:hover){.aw-file-link:hover{text-decoration:underline}}
.aw-call,.aw-call-detail{min-width:0;max-width:100%}
.aw-call-meta{display:inline-flex;align-items:center;gap:7px;min-width:0;max-width:100%;margin-inline-start:7px;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:400}
.aw-call-view{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.aw-call-run{max-width:100%;min-width:0}
.aw-call-run-body{margin-inline-start:8px;padding-inline-start:12px;border-inline-start:.5px solid var(--dsw-alias-border-l1);display:grid;gap:3px}
.aw-run-summary{display:inline-flex;align-items:baseline;gap:7px;min-width:0;max-width:100%;flex-wrap:wrap;color:var(--dsw-alias-label-secondary);font-size:12px}
.aw-run-summary .aw-ellipsis{max-width:22em;min-width:0;color:var(--dsw-alias-label-tertiary)}
[data-animating][style*="grid-template-columns"],[data-animating][style*="grid-template-columns"]>[data-side]{transition:none!important}
.aw-call-focus{font-family:var(--ds-font-family-code,ui-monospace,monospace)}
.aw-call-status,.aw-exit,.aw-count,.aw-diff-totals{flex:none;white-space:nowrap;font-size:11px;font-variant-numeric:tabular-nums}
.aw-call-status{display:inline-flex;align-items:center;gap:4px}
.aw-call-status[data-quiet=true]{color:var(--dsw-alias-label-tertiary)}
.aw-call[data-state=failed] :is(.aw-exit,.aw-call-status),.aw-diff-totals span:last-child{color:var(--dsw-alias-state-error-primary)}
.aw-diff-totals span:first-child{color:var(--dsw-alias-state-success-primary)}
.aw-code-window,.aw-output{max-height:18rem;overflow:auto;overscroll-behavior:contain}
.aw-tech{font-size:12px;color:var(--dsw-alias-label-secondary)}
.aw-tech-b{display:grid;gap:6px;margin-top:6px;min-width:0}
.aw-params:not(:empty){display:grid;gap:3px}
.aw-params>div{display:grid;grid-template-columns:minmax(4em,max-content) minmax(0,1fr);gap:8px;font-size:12px}
.aw-params dt{color:var(--dsw-alias-label-secondary)}
.aw-params dd{white-space:pre-wrap;overflow-wrap:anywhere;max-height:8rem;overflow:auto}
.aw-call-detail audio{max-width:100%}
.aw-mcp{min-width:0;display:grid;gap:8px}
.aw-mcp-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;overflow-wrap:anywhere}
.aw-mcp-data{display:grid;gap:4px;min-width:0}
.aw-mcp-data dl{margin:0;display:grid;gap:2px}
.aw-mcp-data dl>div{display:grid;grid-template-columns:minmax(4em,27%) minmax(0,1fr);gap:8px;border-block-end:1px solid var(--dsw-alias-border-l1);padding-block:3px}
.aw-mcp-data dt,.aw-mcp-data dd{min-width:0;overflow-wrap:anywhere;margin:0}
.aw-mcp-data dt{color:var(--dsw-alias-label-secondary)}
.aw-mcp-value{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 ui-monospace,monospace}
.aw-mcp-content{display:grid;gap:6px;min-width:0}
.aw-mcp-grid{overflow-x:auto;max-width:100%}
.aw-mcp-grid table{border-collapse:collapse;font-size:12px;width:100%}
.aw-mcp-grid th,.aw-mcp-grid td{text-align:start;vertical-align:top;overflow-wrap:anywhere;min-width:3em;max-width:30em;padding:4px 6px;border-block-end:1px solid var(--dsw-alias-border-l1)}
.aw-mcp-grid th{color:var(--dsw-alias-label-secondary);font-weight:500}
.aw-mcp-grid th[scope=row]{width:2.5em;min-width:2em}
.aw-plan>ol{display:grid;gap:4px}
.aw-text{white-space:pre-wrap;overflow-wrap:anywhere}
.aw-plan{display:flex;flex-direction:column;gap:4px;padding:4px 0 4px 4px}
.aw-plan-id{min-width:0;max-width:24ch;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary);font-size:11px}
.aw-plan>h3{font-size:12px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.aw-plan li{display:flex;align-items:flex-start;gap:8px;min-width:0}
.aw-plan li>span:first-child{margin-top:4px;flex:none}
.aw-plan li[data-status=completed] .aw-plan-text{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}
.aw-event{display:flex;align-items:center;gap:8px;min-height:24px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);min-width:0;overflow-wrap:anywhere}
.aw-event[data-tone=error]{color:var(--dsw-alias-state-error-primary)}
.aw-event>svg,.aw-event>button{flex:none;white-space:nowrap}
.aw-log{margin:0;max-height:240px;overflow:auto;overscroll-behavior:contain;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-markdown-code-block);white-space:pre-wrap;overflow-wrap:anywhere;font:var(--dsw-font-markdown-code-block-small,12px/18px var(--ds-font-family-code,ui-monospace,Menlo,monospace));color:var(--dsw-alias-label-secondary)}
.aw-msg{display:flex;flex-direction:column;gap:2px;padding:8px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-card-fill);min-width:0}
.aw-msg[data-role=user]{background:var(--dsw-specific-bubble);border-color:transparent;margin-left:32px}
.aw-msg-head{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.aw-img{max-width:100%;max-height:360px;border-radius:var(--dsw-radius-md,10px)}
.aw-item-sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-url-link{color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));text-decoration:underline;overflow-wrap:anywhere;font-size:12px}
.aw-found{display:flex;flex-direction:column;gap:2px}
.aw-previous{max-height:12rem;overflow:auto;overscroll-behavior:contain}
:is(.aw-dock,.aw-options) .aw-found{max-height:12rem;overflow:auto;overscroll-behavior:contain}
.aw-menu-option{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;height:34px;padding:0 8px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:400;line-height:20px;text-align:start;white-space:nowrap;cursor:pointer;outline:none}
.aw-menu-value{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;text-align:end;color:var(--dsw-alias-label-tertiary)}
.aw-menu-option>svg{flex:none;color:var(--dsw-alias-label-tertiary)}
.aw-menu-option:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
@media (hover:hover){.aw-menu-option:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-options{position:fixed;position-area:top span-left;align-self:end;justify-self:end;inset:auto;margin:0 0 8px;width:min(420px,calc(100vw - 24px));width:min(420px,anchor-size(width));max-height:min(24rem,calc(100% - 8px - max(12px,var(--dsh-frame-overlay-top,12px))));padding:14px;border:0;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);overflow:auto;overscroll-behavior:contain;pointer-events:auto}
.aw-options:not(:popover-open){display:none}
@supports not (position-area:top){.aw-options{left:50%;right:auto;top:auto;bottom:max(12px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(420px,calc(100vw - 24px));max-height:min(24rem,calc(100dvh - 32px));margin:0}}
@media (pointer:coarse){.acpw :is(input,textarea,select),.aw-patch-select,.aw-patch-select .aw-sel-b,.aw-textarea,.aw-q-field>*{font-size:16px}.aw-page button,.aw-sel-b.aw-sel-b{min-height:36px}.aw-page .aw-primary{min-height:40px}.aw-icon-btn,.aw-sp-btn,.aw-child-action{width:32px;height:32px}.aw-permit-toggle,.aw-v2-trace-btn{min-height:34px;height:auto;padding:0 10px}.aw-sp-tree-toggle{width:34px;height:34px}.aw-hdr-action-btn{min-height:36px;height:auto;padding:0 10px}}
.aw-found li{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px);min-width:0}
@media (hover:hover){.aw-found li:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-tb{display:inline-flex;align-items:center;gap:4px;flex:none}
.aw-tb-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:0;max-width:220px;overflow:hidden;height:28px;padding:0 4px 0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);outline:none;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:400;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.aw-tb-btn[data-kind=mode]{padding:0 4px 0 10px;font-weight:500}
@media (hover:hover){.aw-tb-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.aw-tb-btn:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}
.aw-tb-btn:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.aw-tb-btn[data-active=true]{background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:500}
.aw-tb-btn[data-active=true][data-tone=fast]{background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-primary)}
.aw-tb-btn[data-tone=plan]{padding:0 8px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:500}
@media (hover:hover){.aw-tb-btn[data-tone=plan]:hover:not(:disabled),.aw-tb-btn[data-active=true]:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary),var(--dsw-alias-state-business-primary) 6%)}.aw-tb-btn[data-active=true][data-tone=fast]:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-warn-tertiary),var(--dsw-alias-state-warn-primary) 8%)}}
.aw-tb-icon{width:28px;padding:0}
.aw-tb-glyph{display:inline-flex;flex:none;align-items:center;justify-content:center}
.aw-tb-glyph>svg{width:16px;height:16px}
.aw-tb-btn[data-tone=plan] .aw-tb-glyph>svg{width:14px;height:14px}
.aw-tb-chev{display:inline-flex;flex:none;color:var(--dsw-alias-label-caption);transition:transform 120ms ease}
.aw-tb-btn[data-tone=plan] .aw-tb-chev{color:currentColor}
.aw-tb-chev[data-open=true]{transform:rotate(180deg)}
@container (max-width:460px){.aw-tb{gap:2px}.aw-tb-btn{max-width:120px;padding:0 5px;gap:3px}.aw-tb-btn[data-has-icon=true] .aw-tb-label{display:none}}
.aw-ctx-root{display:inline-flex;align-items:center;flex:none}
.aw-ctx-btn{--aw-ctx-tint:var(--dsw-alias-label-tertiary);display:inline-flex;align-items:center;gap:6px;padding:1px 8px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--aw-ctx-tint);font:inherit;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);font-weight:400;font-variant-numeric:tabular-nums;line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px));white-space:nowrap;cursor:pointer}
.aw-ctx-btn[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);--aw-ctx-tint:var(--dsw-alias-label-secondary)}
@media (hover:hover){.aw-ctx-btn:hover{background:var(--dsw-alias-interactive-bg-hover);--aw-ctx-tint:var(--dsw-alias-label-secondary)}}
.aw-ctx-btn[data-tone=warn],.aw-ctx-btn[data-tone=warn][aria-expanded=true]{--aw-ctx-tint:var(--dsw-alias-state-warn-primary)}
@media (hover: hover){.aw-ctx-btn[data-tone=warn]:hover{--aw-ctx-tint:var(--dsw-alias-state-warn-primary)}}
.aw-ctx-btn[data-tone=danger],.aw-ctx-btn[data-tone=danger][aria-expanded=true]{--aw-ctx-tint:var(--dsw-alias-state-error-primary)}
@media (hover: hover){.aw-ctx-btn[data-tone=danger]:hover{--aw-ctx-tint:var(--dsw-alias-state-error-primary)}}
.aw-ctx-track{fill:none;stroke:var(--dsw-alias-border-l3);stroke-width:2}
.aw-ctx-fill{fill:none;stroke:var(--aw-ctx-tint);stroke-width:2;stroke-linecap:round;transition:stroke 120ms ease,stroke-dasharray 180ms ease}
.aw-ctx-pop{box-sizing:border-box;width:min(280px,calc(100vw - 24px));position-try-fallbacks:flip-inline,flip-block;padding:12px;border-radius:var(--dsw-radius-lg);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;--aw-ctx-tint:var(--dsw-alias-label-secondary)}
.aw-ctx-pop[data-tone=warn]{--aw-ctx-tint:var(--dsw-alias-state-warn-primary)}
.aw-ctx-pop[data-tone=danger]{--aw-ctx-tint:var(--dsw-alias-state-error-primary)}
.aw-ctx-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.aw-ctx-title{color:var(--dsw-alias-label-tertiary);font-size:12px}
.aw-ctx-pct{font-weight:500;color:var(--dsw-alias-label-primary)}
.aw-ctx-pop[data-tone] .aw-ctx-pct{color:var(--aw-ctx-tint)}
.aw-ctx-nums{margin-top:4px;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.aw-ctx-bar{height:4px;margin:8px 0 10px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);overflow:hidden}
.aw-ctx-bar>i{display:block;height:100%;border-radius:999px;corner-shape:round;background:var(--aw-ctx-tint)}
.aw-ctx-meta{display:flex;flex-direction:column;gap:3px}
.aw-v2-trace{display:flex;flex-direction:column;gap:6px;margin-top:4px;min-width:0}
.aw-v2-trace-btn{display:inline-flex;align-items:center;align-self:flex-start;gap:6px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;corner-shape:round;background:var(--dsw-alias-turn-trigger-bg);color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-v2-trace-btn:hover{background:var(--dsw-alias-turn-trigger-bg-hover);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}}
.aw-v2-trace-btn[aria-expanded=true]{background:var(--dsw-alias-turn-trigger-bg-hover);color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l2)}
.aw-v2-alert{display:flex;align-items:baseline;gap:8px;min-width:0;padding-left:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.aw-v2-alert[data-tone=warn]{color:var(--dsw-alias-state-warn-primary)}
.aw-v2-alert-text{min-width:0;overflow-wrap:anywhere}
.aw-link-btn{flex:none;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
@media (hover:hover){.aw-link-btn:hover{color:var(--dsw-alias-label-primary)}}
.aw-tv-card{display:flex;flex-direction:column;min-width:0}
.aw-tv-row{min-width:0}
.aw-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.aw-tv-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.aw-tv-suffix{flex:none;margin-left:4px;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));font-variant-numeric:tabular-nums}
.aw-tv-diff-stat{margin-left:10px;font-family:var(--ds-font-family-code);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 2px);transform:translateY(.5px)}
.aw-tv-row[aria-expanded=true] .aw-tv-diff-added{color:var(--dsw-alias-state-success-primary)}
.aw-tv-row[aria-expanded=true] .aw-tv-diff-removed{color:var(--dsw-alias-state-error-primary)}
@media (hover:hover){.aw-tv-row:hover .aw-tv-diff-added{color:var(--dsw-alias-state-success-primary)}.aw-tv-row:hover .aw-tv-diff-removed{color:var(--dsw-alias-state-error-primary)}}
.aw-tv-error{color:var(--dsw-alias-state-error-primary)}
.aw-tv-stopped{color:var(--dsw-alias-state-warn-label)}
.aw-tv-exit{flex:none;margin-left:8px;gap:5px}
.aw-tv-err-badge{flex:0 1 auto;min-width:0;max-width:min(45%,300px);margin-left:8px;gap:5px}
.aw-tv-err-text{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.aw-tv-exit-dot{flex:none;width:4px;height:4px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}
.aw-tv-tag{flex:none;margin-left:6px}
.aw-tv-body{display:flex;flex-direction:column;min-width:0}
.aw-tv-block{margin:4px 0 4px 4px}
.aw-tv-panel{display:flex;flex-direction:column;gap:8px;max-height:320px;margin:4px 0 4px 4px;padding:10px 12px;overflow:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block)}
.aw-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.aw-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.aw-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.aw-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.aw-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.aw-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.aw-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.aw-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
.aw-tv-prose{font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);min-width:0}
.aw-tv-files{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 4px 4px}
.aw-tv-file{display:inline-flex;min-width:0;align-items:center;gap:4px;max-width:100%;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (hover:hover){.aw-tv-file:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-wait{display:flex;flex-wrap:wrap;align-items:center;gap:6px;max-width:100%;color:var(--dsw-alias-label-tertiary);font-size:var(--dsh-content-font-size,14px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.aw-wait-icon{display:inline-flex;flex:none;align-items:center;justify-content:center;width:calc(16px + var(--dsh-content-font-delta,0px));height:calc(16px + var(--dsh-content-font-delta,0px));color:inherit}
.aw-wait-icon>svg{width:calc(14px + var(--dsh-content-font-delta,0px));height:calc(14px + var(--dsh-content-font-delta,0px))}
.aw-wait-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.aw-wait-actions{display:inline-flex;flex:none;align-items:center;gap:6px;margin-left:2px}
.aw-wait-btn{display:inline-flex;align-items:center;padding:1px 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.aw-wait-btn:disabled{opacity:.5;cursor:default}
@media (hover:hover){.aw-wait-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media (max-width:720px){.aw-q-head{padding:12px 12px 0 18px}.aw-q-title-wrap,.aw-q-desc{margin-inline:18px}.aw-q-options{padding:4px 8px}.aw-q-title{font-size:15px;line-height:21px}.aw-q-option,.aw-q-custom-row{padding:8px 6px}.aw-q-footer{padding:0 12px}}
@media (prefers-reduced-motion:reduce){.aw-sel-c,.aw-textarea,.aw-icon-btn,.aw-q-option-row,.aw-q-check::before,.aw-q-custom-row,.aw-q-block,.aw-permit-toggle,.aw-permit-chevron,.aw-bg-toggle-chev,.aw-bg-chev,.aw-sp-btn,.aw-sp-tree-toggle,.aw-hdr-action-btn,.aw-prov,.aw-chip,.aw-model-row,.aw-quota-fill,.aw-template,.aw-tb-btn,.aw-tb-chev,.aw-ctx-fill,.aw-v2-trace-btn{transition:none}}` },
    },
  }),
})
