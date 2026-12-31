import { randomBytes, randomUUID } from 'node:crypto'

export const EPHEMERAL_JOIN_TOKEN_TTL_MS = 300_000
export const DEFAULT_IDLE_SLEEP_MS = 15 * 60 * 1000
export const DEFAULT_SANDBOX_TTL_MS = 30 * 60 * 1000
export const DEFAULT_JOIN_TIMEOUT_MS = 30_000
export const DEFAULT_SANDBOX_IMAGE = 'ghcr.io/deepseek-ai/dshd-lite:latest'
export const DEFAULT_SANDBOX_TAGS = ['sandbox', 'linux', 'ephemeral']
const DEFAULT_SWEEP_INTERVAL_MS = 30_000
const MAX_ARCHIVED_HISTORY = 64
const WELL_KNOWN_PROVIDER_IDS = ['default', 'docker', 'agent37', 'compute', 'e2b', 'modal', 'daytona', 'fly']
const SAFE_MACHINE_ID_RE = /^mch_[a-z0-9][a-z0-9_-]{3,63}$/

export function isSafeGitRef(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 256) return false
  if (value.startsWith('-') || value.startsWith('/')) return false
  if (value.includes('../') || value.includes('\\')) return false
  if (/[\s;|&$`]/u.test(value)) return false
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) return false
  }
  return true
}

function getOptionalService(ctx, key) {
  if (!ctx || typeof ctx !== 'object') return null
  if (typeof ctx.get === 'function') {
    try {
      const value = ctx.get(key)
      if (value && typeof value === 'object') return value
    } catch {}
  }
  try {
    const direct = Reflect.get(ctx, key)
    if (direct && typeof direct === 'object') return direct
  } catch {}
  return null
}

const cordisDenied = Symbol('cordisDenied')

function readServiceProbe(value, key) {
  try {
    return value[key]
  } catch {
    return cordisDenied
  }
}

function firstFnProbe(value, keys) {
  for (const key of keys) {
    const got = readServiceProbe(value, key)
    if (got === cordisDenied) return cordisDenied
    if (typeof got === 'function') return true
  }
  return false
}

const DAEMON_REGISTRY_FN_KEYS = [
  'listMachines',
  'getMachine',
  'dispatchRpc',
  'rpc',
  'revokeMachine',
  'issuePairingToken',
  'issueEphemeralJoinToken',
  'getSandboxProvider',
  'registerSandboxProvider',
  'onMachineChange',
]

export function isSandboxProviderLike(value) {
  if (!value || typeof value !== 'object') return false
  const create = readServiceProbe(value, 'create')
  if (create === cordisDenied || typeof create !== 'function') return false
  const destroy = readServiceProbe(value, 'destroy')
  if (destroy === cordisDenied) return false
  return typeof destroy === 'function'
}

export function isDaemonRegistryLike(value) {
  if (!value || typeof value !== 'object') return false
  const fn = firstFnProbe(value, DAEMON_REGISTRY_FN_KEYS)
  if (fn === cordisDenied) return false
  return fn === true
}

export function resolveDaemonRegistry(ctx) {
  const svc = getOptionalService(ctx, 'daemonRegistry')
  return isDaemonRegistryLike(svc) ? svc : null
}

export function resolveSandboxProvider(ctx, daemonRegistry = resolveDaemonRegistry(ctx), preferredProviderId = '') {
  const direct = getOptionalService(ctx, 'sandboxProvider')
  if (isSandboxProviderLike(direct)) return direct
  if (daemonRegistry) {
    if (typeof daemonRegistry.getSandboxProvider === 'function') {
      const candidates = []
      if (typeof preferredProviderId === 'string' && preferredProviderId.trim()) {
        candidates.push(preferredProviderId.trim())
      }
      for (const id of WELL_KNOWN_PROVIDER_IDS) {
        if (!candidates.includes(id)) candidates.push(id)
      }
      for (const id of candidates) {
        try {
          const found = daemonRegistry.getSandboxProvider(id)
          if (isSandboxProviderLike(found)) return found
        } catch {}
      }
    }
    if (typeof daemonRegistry.listSandboxProviders === 'function') {
      try {
        const listed = daemonRegistry.listSandboxProviders()
        if (Array.isArray(listed)) {
          const found = listed.find(item => isSandboxProviderLike(item))
          if (found) return found
        }
      } catch {}
    }
  }
  return null
}

function positiveMs(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.floor(value)
  return fallback
}

function cleanString(value, maxLen = 256) {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, maxLen)
}

function normalizeTags(input) {
  const raw = Array.isArray(input)
    ? input
    : (typeof input === 'string' ? input.split(',') : DEFAULT_SANDBOX_TAGS)
  const out = []
  const seen = new Set()
  for (const item of raw) {
    const tag = cleanString(item, 48)
    if (!tag) continue
    const key = tag.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(tag)
  }
  if (!seen.has('ephemeral')) out.push('ephemeral')
  return out
}

function normalizeMachineId(raw) {
  const cleaned = cleanString(raw, 128)
  if (cleaned && SAFE_MACHINE_ID_RE.test(cleaned)) return cleaned
  return `mch_${randomBytes(12).toString('hex')}`
}

async function signPatchExportPolicy(registry, machineId, workspaceRoot) {
  if (!workspaceRoot || workspaceRoot === '/') {
    throw new Error('Concrete repoPath is required to sign patch export policy envelope.')
  }
  const signer = typeof registry?.signPolicyEnvelope === 'function'
    ? registry.signPolicyEnvelope.bind(registry)
    : (typeof registry?.issuePolicyEnvelope === 'function' ? registry.issuePolicyEnvelope.bind(registry) : null)
  if (!signer) return undefined
  return signer({
    machineId,
    sessionId: 'compute-sandbox',
    grantTier: 'read_only',
    workspaceRoot,
    writePaths: [],
    allowNetwork: false,
    nmemEnvScrub: { scrubKeys: ['NMEM_AGENT_ID'] },
    ttlMs: 60_000,
    expiresAtMs: Date.now() + 60_000,
  })
}

function normalizeHubUrl(raw) {
  const cleaned = cleanString(raw, 512)
  if (cleaned && /^https?:\/\//iu.test(cleaned)) return cleaned.replace(/\/+$/u, '')
  return 'https://hub.local'
}

async function issueEphemeralJoinToken(daemonRegistry, {
  machineId,
  destroyEpoch,
  hubUrl,
  tags,
  suggestedName,
  explicitToken,
}) {
  if (typeof explicitToken === 'string' && explicitToken.trim()) {
    return { token: explicitToken.trim(), hubUrl: normalizeHubUrl(hubUrl) }
  }
  const tokenInput = {
    kind: 'ephemeral',
    preallocatedMachineId: machineId,
    destroyEpoch,
    ttlMs: EPHEMERAL_JOIN_TOKEN_TTL_MS,
    defaultTags: tags,
    ...(suggestedName ? { suggestedName } : {}),
    ...(hubUrl ? { hubUrl } : {}),
  }
  let issued = null
  if (typeof daemonRegistry?.issuePairingToken === 'function') {
    issued = await daemonRegistry.issuePairingToken(tokenInput)
  } else if (typeof daemonRegistry?.issueEphemeralJoinToken === 'function') {
    issued = await daemonRegistry.issueEphemeralJoinToken(tokenInput)
  } else if (typeof daemonRegistry?.mintEphemeralJoinToken === 'function') {
    issued = await daemonRegistry.mintEphemeralJoinToken(tokenInput)
  }
  const token = typeof issued === 'string'
    ? issued.trim()
    : (typeof issued?.token === 'string' ? issued.token.trim() : '')
  if (!token) {
    throw new Error('DaemonRegistry did not issue a 5-minute ephemeral DSH_JOIN_TOKEN.')
  }
  const resolvedHubUrl = normalizeHubUrl(
    hubUrl
      || issued?.payload?.hubUrl
      || issued?.hubUrl
      || (typeof daemonRegistry?.getHubUrl === 'function' ? daemonRegistry.getHubUrl() : '')
      || process.env.DSH_HUB_URL,
  )
  return { token, hubUrl: resolvedHubUrl, tokenId: issued?.tokenId ?? null }
}

function extractPatchPayload(response) {
  const payload = response && typeof response === 'object' && 'result' in response
    ? response.result
    : response
  if (typeof payload === 'string') {
    return { patch: payload, finalHeadSha: undefined, patchArtifactUri: undefined }
  }
  if (!payload || typeof payload !== 'object') {
    return { patch: '', finalHeadSha: undefined, patchArtifactUri: undefined }
  }
  const patch = typeof payload.patch === 'string'
    ? payload.patch
    : (typeof payload.diff === 'string' ? payload.diff : '')
  const finalHeadSha = cleanString(payload.finalHeadSha ?? payload.headSha ?? payload.commitSha ?? '', 128) || undefined
  const patchArtifactUri = cleanString(payload.patchArtifactUri ?? payload.artifactUri ?? '', 512) || undefined
  return { patch, finalHeadSha, patchArtifactUri }
}

function isMachineOnline(machine) {
  if (!machine || typeof machine !== 'object') return false
  return machine.status === 'online' || machine.online === true
}

export function createSandboxBridge(ctx, options = {}) {
  const defaultProviderId = cleanString(options.providerId ?? '', 64)
  const sandboxes = new Map()
  const byInstanceId = new Map()
  const destroyEpochs = new Map()
  const archivedOrder = []
  let unsubscribeMachineChange = null
  let sweepTimer = null
  let disposed = false

  function currentDaemonRegistry() {
    return resolveDaemonRegistry(ctx)
  }

  function currentProvider(preferredProviderId = defaultProviderId) {
    return resolveSandboxProvider(ctx, currentDaemonRegistry(), preferredProviderId)
  }

  function nextDestroyEpoch(machineId, floor = 0) {
    const prev = destroyEpochs.get(machineId) ?? 0
    const next = Math.max(prev, floor) + 1
    destroyEpochs.set(machineId, next)
    return next
  }

  function lookupRecord(idOrMachineId) {
    const key = cleanString(idOrMachineId, 200)
    if (!key) return null
    const direct = sandboxes.get(key)
    if (direct) return direct
    const mapped = byInstanceId.get(key)
    if (mapped) return sandboxes.get(mapped) ?? null
    return null
  }

  function publicSnapshot(record) {
    if (!record) return null
    const registry = currentDaemonRegistry()
    const machine = typeof registry?.getMachine === 'function' ? registry.getMachine(record.machineId) : undefined
    return {
      mode: 'unified-dshd',
      state: record.state,
      machineId: record.machineId,
      instanceId: record.providerRef?.instanceId ?? null,
      providerId: record.providerRef?.providerId ?? null,
      region: record.providerRef?.region ?? null,
      destroyEpoch: record.destroyEpoch,
      idleSleepMs: record.idleSleepMs,
      ttlMs: record.ttlMs,
      createdAtMs: record.createdAtMs,
      ...(record.lastActivityAtMs !== undefined ? { lastActivityAtMs: record.lastActivityAtMs } : {}),
      ...(record.sleptAtMs !== undefined ? { sleptAtMs: record.sleptAtMs } : {}),
      ...(record.expiresAtMs !== undefined ? { expiresAtMs: record.expiresAtMs } : {}),
      ...(record.archivedAtMs !== undefined ? { archivedAtMs: record.archivedAtMs } : {}),
      ...(record.patchArtifactUri ? { patchArtifactUri: record.patchArtifactUri } : {}),
      ...(record.finalHeadSha ? { finalHeadSha: record.finalHeadSha } : {}),
      ...(record.archive ? { archive: record.archive } : {}),
      ...(record.reason ? { reason: record.reason } : {}),
      online: isMachineOnline(machine) || record.state === 'online',
      machineStatus: machine?.status ?? (record.state === 'online' ? 'online' : record.state),
      tags: record.tags,
      repoPath: record.repoPath,
    }
  }

  function markArchivedBound(machineId) {
    const existingIdx = archivedOrder.indexOf(machineId)
    if (existingIdx !== -1) archivedOrder.splice(existingIdx, 1)
    archivedOrder.push(machineId)
    while (archivedOrder.length > MAX_ARCHIVED_HISTORY) {
      const oldest = archivedOrder.shift()
      if (!oldest) break
      const oldRec = sandboxes.get(oldest)
      if (oldRec?.state === 'archived') {
        if (oldRec.providerRef?.instanceId && byInstanceId.get(oldRec.providerRef.instanceId) === oldest) {
          byInstanceId.delete(oldRec.providerRef.instanceId)
        }
        sandboxes.delete(oldest)
      }
    }
  }

  function hasActiveSandboxes() {
    for (const rec of sandboxes.values()) {
      if (rec.state !== 'archived') return true
    }
    return false
  }

  function stopSweepIfIdle() {
    if (sweepTimer && !hasActiveSandboxes()) {
      clearInterval(sweepTimer)
      sweepTimer = null
    }
  }

  function ensureMachineListener() {
    if (disposed || unsubscribeMachineChange) return
    const registry = currentDaemonRegistry()
    if (typeof registry?.onMachineChange !== 'function') return
    const unsub = registry.onMachineChange(event => {
      if (disposed || !event?.machine?.machineId) return
      const record = sandboxes.get(event.machine.machineId)
      if (!record || record.state === 'harvesting' || record.state === 'archived') return
      if (event.kind === 'revoked' || event.kind === 'archived') {
        record.state = 'archived'
        record.archivedAtMs = Date.now()
        markArchivedBound(record.machineId)
        stopSweepIfIdle()
        return
      }
      if (isMachineOnline(event.machine)) {
        const now = Date.now()
        record.state = 'online'
        record.lastActivityAtMs = now
        record.expiresAtMs ??= now + record.ttlMs
      }
    })
    if (typeof unsub === 'function') unsubscribeMachineChange = unsub
  }

  function ensureSweepTimer() {
    if (disposed || sweepTimer) return
    const intervalMs = positiveMs(options.sweepIntervalMs, DEFAULT_SWEEP_INTERVAL_MS)
    sweepTimer = setInterval(() => {
      if (disposed) return
      void sweepExpired(Date.now()).catch(() => {})
    }, intervalMs)
    sweepTimer.unref?.()
  }

  async function waitForDaemonJoin(registry, machineId, timeoutMs, signal) {
    if (!registry) return false
    if (typeof registry.getMachine === 'function' && isMachineOnline(registry.getMachine(machineId))) {
      return true
    }
    if (typeof registry.onMachineChange !== 'function' || timeoutMs <= 0) return false
    return new Promise((resolve, reject) => {
      let settled = false
      let timer = null
      let unsub = null
      const finish = (ok, err) => {
        if (settled) return
        settled = true
        if (timer) clearTimeout(timer)
        if (typeof unsub === 'function') {
          try { unsub() } catch {}
        }
        signal?.removeEventListener?.('abort', onAbort)
        if (err) reject(err)
        else resolve(ok)
      }
      const onAbort = () => finish(false, new Error('Sandbox join wait aborted.'))
      if (signal?.aborted) {
        onAbort()
        return
      }
      signal?.addEventListener?.('abort', onAbort, { once: true })
      timer = setTimeout(() => finish(false), timeoutMs)
      timer.unref?.()
      unsub = registry.onMachineChange(event => {
        if (event?.machine?.machineId !== machineId) return
        if (event.kind === 'revoked' || event.kind === 'archived') {
          finish(false)
          return
        }
        if (isMachineOnline(event.machine)) finish(true)
      })
    })
  }

  async function provision(specInput = {}, signal) {
    if (disposed) throw new Error('Sandbox bridge is disposed.')
    const registry = currentDaemonRegistry()
    const provider = currentProvider(specInput.providerId)
    if (!provider) {
      throw new Error('Core SandboxProvider is not mounted on this host.')
    }
    const machineId = normalizeMachineId(specInput.machineId)
    const destroyEpoch = nextDestroyEpoch(machineId)
    const idleSleepMs = positiveMs(specInput.idleSleepMs, DEFAULT_IDLE_SLEEP_MS)
    const ttlMs = positiveMs(specInput.ttlMs, DEFAULT_SANDBOX_TTL_MS)
    const tags = normalizeTags(specInput.tags)
    const imageRef = cleanString(specInput.imageRef, 256)
      || cleanString(process.env.DSH_SANDBOX_IMAGE, 256)
      || DEFAULT_SANDBOX_IMAGE
    const repoPath = cleanString(specInput.repoPath ?? specInput.cwd ?? '/workspace', 512) || '/workspace'
    const idleShutdownSec = Math.max(60, Math.ceil(idleSleepMs / 1000))

    const { token, hubUrl } = await issueEphemeralJoinToken(registry, {
      machineId,
      destroyEpoch,
      hubUrl: specInput.hubUrl,
      tags,
      suggestedName: cleanString(specInput.name ?? specInput.suggestedName ?? '', 64) || undefined,
      explicitToken: specInput.joinToken,
    })

    const joinEnv = {
      DSH_HUB_URL: hubUrl,
      DSH_JOIN_TOKEN: token,
      DSH_DAEMON_MODE: 'ephemeral',
      DSH_IDLE_SHUTDOWN_SEC: String(idleShutdownSec),
      DSH_MACHINE_TAGS: tags.join(','),
    }

    const createSpec = {
      machineId,
      destroyEpoch,
      imageRef,
      joinEnv,
      idleSleepMs,
      ttlMs,
      ...(typeof specInput.cpuMillis === 'number' && Number.isFinite(specInput.cpuMillis) && specInput.cpuMillis > 0
        ? { cpuMillis: Math.floor(specInput.cpuMillis) }
        : {}),
      ...(typeof specInput.memoryMiB === 'number' && Number.isFinite(specInput.memoryMiB) && specInput.memoryMiB > 0
        ? { memoryMiB: Math.floor(specInput.memoryMiB) }
        : {}),
      ...(specInput.labels && typeof specInput.labels === 'object' ? { labels: specInput.labels } : {}),
    }

    const createdAtMs = Date.now()
    const record = {
      state: 'provisioning',
      machineId,
      providerRef: null,
      providerId: provider.providerId || cleanString(specInput.providerId, 64) || 'sandbox',
      destroyEpoch,
      idleSleepMs,
      ttlMs,
      createdAtMs,
      lastActivityAtMs: createdAtMs,
      expiresAtMs: createdAtMs + ttlMs,
      tags,
      repoPath,
      archive: null,
    }
    sandboxes.set(machineId, record)
    ensureMachineListener()

    let providerRef
    try {
      providerRef = await provider.create(createSpec)
    } catch (error) {
      sandboxes.delete(machineId)
      throw error
    }

    const normalizedRef = {
      providerId: cleanString(providerRef?.providerId, 64) || record.providerId,
      instanceId: cleanString(providerRef?.instanceId ?? providerRef?.id, 200) || machineId,
      ...(cleanString(providerRef?.region, 64) ? { region: cleanString(providerRef.region, 64) } : {}),
    }
    record.providerRef = normalizedRef
    record.providerId = normalizedRef.providerId
    byInstanceId.set(normalizedRef.instanceId, machineId)

    const currentMachine = typeof registry?.getMachine === 'function' ? registry.getMachine(machineId) : undefined
    if (isMachineOnline(currentMachine)) {
      record.state = 'online'
      record.lastActivityAtMs = Date.now()
    } else if (specInput.waitForJoin === true) {
      const joined = await waitForDaemonJoin(
        registry,
        machineId,
        positiveMs(specInput.joinTimeoutMs, DEFAULT_JOIN_TIMEOUT_MS),
        signal,
      )
      if (joined && record.state === 'provisioning') {
        record.state = 'online'
        record.lastActivityAtMs = Date.now()
      }
    }

    ensureSweepTimer()
    return publicSnapshot(record)
  }

  async function idleSleep(idOrMachineId) {
    const record = lookupRecord(idOrMachineId)
    if (!record) throw new Error(`Unknown ephemeral sandbox: ${idOrMachineId}`)
    if (record.state === 'harvesting' || record.state === 'archived') {
      throw new Error(`Sandbox ${record.machineId} is already ${record.state}.`)
    }
    if (record.state === 'idle_sleeping') return publicSnapshot(record)
    const provider = currentProvider(record.providerId)
    if (provider?.supportsPauseResume && typeof provider.pause === 'function' && record.providerRef) {
      await provider.pause(record.providerRef, record.destroyEpoch)
    }
    record.state = 'idle_sleeping'
    record.sleptAtMs = Date.now()
    return publicSnapshot(record)
  }

  async function resume(idOrMachineId) {
    const record = lookupRecord(idOrMachineId)
    if (!record) throw new Error(`Unknown ephemeral sandbox: ${idOrMachineId}`)
    if (record.state === 'harvesting' || record.state === 'archived') {
      throw new Error(`Sandbox ${record.machineId} is already ${record.state}.`)
    }
    const provider = currentProvider(record.providerId)
    if (record.state === 'idle_sleeping' && typeof provider?.resume === 'function' && record.providerRef) {
      await provider.resume(record.providerRef, record.destroyEpoch)
    }
    record.state = 'online'
    record.lastActivityAtMs = Date.now()
    delete record.sleptAtMs
    return publicSnapshot(record)
  }

  async function exportPatchArchive(idOrMachineId, archiveOpts = {}, signal) {
    const record = lookupRecord(idOrMachineId)
    const machineId = record?.machineId ?? cleanString(idOrMachineId, 128)
    if (!machineId || !SAFE_MACHINE_ID_RE.test(machineId)) {
      throw new Error('Valid machineId is required for patch archive export.')
    }
    const registry = currentDaemonRegistry()
    const repoPath = cleanString(archiveOpts.repoPath ?? record?.repoPath ?? '/workspace', 512) || '/workspace'
    if (repoPath === '/') {
      throw new Error('Concrete repoPath is required for patch archive export.')
    }
    const rawBaseRef = archiveOpts.baseRef === undefined || archiveOpts.baseRef === null
      ? ''
      : (typeof archiveOpts.baseRef === 'string' ? archiveOpts.baseRef.trim() : null)
    if (rawBaseRef === null || (rawBaseRef && !isSafeGitRef(rawBaseRef))) {
      throw new Error('Invalid baseRef for patch archive export.')
    }
    const baseRef = rawBaseRef || undefined
    const params = {
      repoPath,
      ...(baseRef ? { baseRef } : {}),
      priority: 'background',
    }
    let response = null
    if (typeof registry?.dispatchRpc === 'function') {
      const policyEnvelope = await signPatchExportPolicy(registry, machineId, repoPath)
      response = await registry.dispatchRpc(
        machineId,
        {
          requestId: `patch_${randomUUID()}`,
          domain: 'git',
          method: 'git.patchExport',
          params,
          ...(policyEnvelope ? { policyEnvelope } : {}),
        },
        signal,
      )
    } else if (typeof registry?.invoke === 'function') {
      const policyEnvelope = await signPatchExportPolicy(registry, machineId, repoPath)
      response = await registry.invoke(machineId, 'git.patchExport', params, {
        signal,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      })
    } else if (typeof registry?.rpc === 'function') {
      const policyEnvelope = await signPatchExportPolicy(registry, machineId, repoPath)
      response = await registry.rpc(machineId, 'git.patchExport', params, {
        signal,
        ...(policyEnvelope ? { policyEnvelope } : {}),
      })
    } else {
      const provider = currentProvider(record?.providerId)
      if (typeof provider?.exportPatch === 'function' && record?.providerRef) {
        response = await provider.exportPatch(record.providerRef, params)
      }
    }

    const extracted = extractPatchPayload(response)
    const destroyEpoch = record?.destroyEpoch ?? (destroyEpochs.get(machineId) ?? 1)
    let patchArtifactUri = extracted.patchArtifactUri
    const dshFs = getOptionalService(ctx, 'dshFs')
    if (!patchArtifactUri && extracted.patch && archiveOpts.persistToDshFs !== false && typeof dshFs?.commitWrite === 'function') {
      if (!SAFE_MACHINE_ID_RE.test(machineId)) {
        throw new Error('Invalid machineId for patch archive URI.')
      }
      const candidateUri = `dshfs://fs/compute/archives/${machineId}-e${destroyEpoch}.patch`
      try {
        await dshFs.commitWrite(candidateUri, extracted.patch)
        patchArtifactUri = candidateUri
      } catch {}
    }
    const result = {
      ok: response !== null,
      machineId,
      instanceId: record?.providerRef?.instanceId ?? null,
      destroyEpoch,
      patch: extracted.patch,
      bytes: Buffer.byteLength(extracted.patch, 'utf8'),
      ...(extracted.finalHeadSha ? { finalHeadSha: extracted.finalHeadSha } : {}),
      ...(patchArtifactUri ? { patchArtifactUri } : {}),
    }
    if (record) {
      record.archive = result
      if (result.finalHeadSha) record.finalHeadSha = result.finalHeadSha
      if (result.patchArtifactUri) record.patchArtifactUri = result.patchArtifactUri
    }
    return result
  }

  async function destroy(idOrMachineId, destroyOpts = {}, signal) {
    const record = lookupRecord(idOrMachineId)
    if (!record) {
      const key = cleanString(idOrMachineId, 200)
      if (!key) throw new Error('Sandbox identifier is required.')
      const registry = currentDaemonRegistry()
      const machine = typeof registry?.getMachine === 'function' ? registry.getMachine(key) : null
      if (machine && machine.lifecycle !== 'ephemeral') {
        throw new Error(`Refusing to destroy non-ephemeral machine "${key}".`)
      }
      const isEphemeralMachine = Boolean(machine && machine.lifecycle === 'ephemeral')
      const provider = currentProvider(destroyOpts.providerId)
      const fenceEpoch = nextDestroyEpoch(key)
      let archive = null
      if (destroyOpts.skipArchive !== true && registry && isEphemeralMachine) {
        try {
          archive = await exportPatchArchive(key, destroyOpts, signal)
        } catch {}
      }
      if (isEphemeralMachine && typeof registry?.revokeMachine === 'function') {
        await registry.revokeMachine(key, destroyOpts.reason ?? 'manual_destroy').catch(() => {})
      }
      if (provider && destroyOpts.providerRef) {
        await provider.destroy(destroyOpts.providerRef, fenceEpoch)
      }
      return {
        destroyed: key,
        machineId: key,
        destroyEpoch: fenceEpoch,
        state: 'archived',
        revoked: isEphemeralMachine,
        archivedAtMs: Date.now(),
        ...(archive ? { archive } : {}),
      }
    }

    if (record.state === 'archived') {
      return {
        destroyed: record.providerRef?.instanceId ?? record.machineId,
        alreadyArchived: true,
        ...publicSnapshot(record),
      }
    }

    const reason = cleanString(destroyOpts.reason ?? 'manual_destroy', 64) || 'manual_destroy'
    const fenceEpoch = nextDestroyEpoch(record.machineId, record.destroyEpoch)
    record.destroyEpoch = fenceEpoch
    record.state = 'harvesting'
    record.reason = reason
    record.startedAtMs = Date.now()

    let archive = null
    let archiveError = null
    if (destroyOpts.skipArchive !== true) {
      try {
        archive = await exportPatchArchive(
          record.machineId,
          {
            repoPath: destroyOpts.repoPath ?? record.repoPath,
            baseRef: destroyOpts.baseRef,
            persistToDshFs: destroyOpts.persistToDshFs,
          },
          signal,
        )
      } catch (error) {
        archiveError = error instanceof Error ? error.message : String(error)
      }
    }

    const registry = currentDaemonRegistry()
    if (typeof registry?.revokeMachine === 'function') {
      await registry.revokeMachine(record.machineId, reason).catch(() => {})
    }

    const provider = currentProvider(record.providerId)
    if (provider && record.providerRef) {
      await provider.destroy(record.providerRef, fenceEpoch)
    }

    record.state = 'archived'
    record.archivedAtMs = Date.now()
    markArchivedBound(record.machineId)
    stopSweepIfIdle()

    return {
      destroyed: record.providerRef?.instanceId ?? record.machineId,
      ...publicSnapshot(record),
      ...(archive ? { archive } : {}),
      ...(archiveError ? { archiveError } : {}),
    }
  }

  async function sweepExpired(nowMs = Date.now()) {
    if (disposed) return []
    const actions = []
    const records = Array.from(sandboxes.values())
    for (const record of records) {
      if (record.state === 'harvesting' || record.state === 'archived') continue
      if (typeof record.expiresAtMs === 'number' && nowMs >= record.expiresAtMs) {
        actions.push(destroy(record.machineId, { reason: 'idle_ttl' }).catch(() => null))
      } else if (
        record.state === 'online'
        && typeof record.lastActivityAtMs === 'number'
        && nowMs - record.lastActivityAtMs >= record.idleSleepMs
      ) {
        actions.push(idleSleep(record.machineId).catch(() => null))
      }
    }
    return Promise.all(actions)
  }

  async function inspect(idOrMachineId) {
    const record = lookupRecord(idOrMachineId)
    if (!record) throw new Error(`Unknown ephemeral sandbox: ${idOrMachineId}`)
    const provider = currentProvider(record.providerId)
    let providerState = null
    if (typeof provider?.inspect === 'function' && record.providerRef) {
      providerState = await provider.inspect(record.providerRef)
    }
    return {
      ...publicSnapshot(record),
      ...(providerState ? { providerState } : {}),
    }
  }

  function touch(idOrMachineId) {
    const record = lookupRecord(idOrMachineId)
    if (!record || record.state === 'harvesting' || record.state === 'archived') return
    record.lastActivityAtMs = Date.now()
  }

  function list() {
    const items = []
    const seenMachines = new Set()
    for (const record of sandboxes.values()) {
      seenMachines.add(record.machineId)
      items.push(publicSnapshot(record))
    }
    const registry = currentDaemonRegistry()
    if (typeof registry?.listMachines === 'function') {
      const remoteMachines = registry.listMachines({ tag: 'ephemeral' }) ?? []
      for (const machine of remoteMachines) {
        if (!machine?.machineId || seenMachines.has(machine.machineId)) continue
        items.push({
          mode: 'unified-dshd',
          state: isMachineOnline(machine) ? 'online' : (machine.status ?? 'offline'),
          machineId: machine.machineId,
          instanceId: machine.machineId,
          providerId: 'dshd',
          destroyEpoch: machine.destroyEpoch ?? 1,
          online: isMachineOnline(machine),
          machineStatus: machine.status ?? 'unknown',
          tags: Array.isArray(machine.tags) ? machine.tags : ['ephemeral'],
        })
      }
    }
    return items
  }

  function isAvailable(preferredProviderId = defaultProviderId) {
    return Boolean(currentProvider(preferredProviderId))
  }

  function getStatus(preferredProviderId = defaultProviderId) {
    const registry = currentDaemonRegistry()
    const provider = currentProvider(preferredProviderId)
    return {
      available: Boolean(provider),
      hasSandboxProvider: Boolean(provider),
      hasDaemonRegistry: Boolean(registry),
      providerId: provider?.providerId ?? null,
      supportsPauseResume: Boolean(provider?.supportsPauseResume),
      activeCount: [...sandboxes.values()].filter(rec => rec.state !== 'archived').length,
      totalTracked: sandboxes.size,
    }
  }

  return {
    isAvailable,
    getStatus,
    has: idOrMachineId => Boolean(lookupRecord(idOrMachineId)),
    get: idOrMachineId => publicSnapshot(lookupRecord(idOrMachineId)),
    list,
    provision,
    idleSleep,
    resume,
    exportPatchArchive,
    destroy,
    inspect,
    touch,
    sweepExpired,
    dispose() {
      disposed = true
      if (sweepTimer) {
        clearInterval(sweepTimer)
        sweepTimer = null
      }
      if (typeof unsubscribeMachineChange === 'function') {
        try { unsubscribeMachineChange() } catch {}
        unsubscribeMachineChange = null
      }
      sandboxes.clear()
      byInstanceId.clear()
      destroyEpochs.clear()
      archivedOrder.length = 0
    },
  }
}
