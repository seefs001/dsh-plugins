import { randomUUID } from 'node:crypto'

const server = 'seefs_artifacts'
const accountCopy = {
  title: { zh: '叠作账号', en: 'Foldwork account' },
  connect: { zh: '连接 Foldwork', en: 'Connect Foldwork' },
  activation: {
    title: { zh: '连接叠作账号', en: 'Connect your Foldwork account' },
    body: { zh: '授权后，助手可在对话中读取、新建和修改作品。', en: 'Allow the assistant to read, create and edit artifacts in conversations.' },
  },
  detail: {
    disconnected: { zh: '连接账号，让助手在对话中读取和编辑作品。', en: 'Connect to read and edit artifacts in conversations.' },
    waitingBrowser: { zh: '请在浏览器中登录 Foldwork 并确认授权。', en: 'Sign in to Foldwork and confirm access in your browser.' },
    authorizing: { zh: '正在确认 Foldwork 授权…', en: 'Confirming Foldwork access…' },
    connecting: { zh: '正在连接 Foldwork…', en: 'Connecting to Foldwork…' },
    connected: { zh: '助手可以在对话中读取和编辑作品。', en: 'The assistant can read and edit artifacts in conversations.' },
    rejected: { zh: 'Foldwork 未接受当前授权，请重新连接。', en: 'Foldwork rejected the authorization. Reconnect your account.' },
    scope: { zh: '当前授权不包含所需权限，请重新连接并检查授权范围。', en: 'Reconnect and review the permissions requested by Foldwork.' },
  },
  signOut: {
    title: { zh: '退出 Foldwork 登录？', en: 'Sign out of Foldwork?' },
    body: { zh: '仅移除 DSH 保存的授权，不会撤销 Foldwork 端的授权或删除作品。', en: 'This only removes the authorization saved in DSH. It does not revoke access on Foldwork or delete artifacts.' },
  },
  notice: {
    connected: { zh: '已连接 Foldwork', en: 'Foldwork connected' },
    signedOut: { zh: '已在 DSH 中退出 Foldwork 登录', en: 'Signed out of Foldwork in DSH' },
  },
}

export function trustedOrigin(value) {
  const url = new URL(value)
  const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if ((!local && url.protocol !== 'https:') || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Expected Foldwork HTTPS origin or loopback origin')
  }
  return url.origin
}

function unpack(result) {
  if (result.value?.structuredContent) return result.value.structuredContent
  const blocks = result.value?.content ?? result.content
  return JSON.parse(blocks?.find(b => b.type === 'text')?.text)
}

export function connect(ctx, origin, { onSubmitted } = {}) {
  const token = process.env.SEEFS_ARTIFACTS_TOKEN?.trim()
  const hasExplicitEnv = Boolean(token || process.env.SEEFS_ARTIFACTS_URL || process.env.SEEFS_ARTIFACTS_ORIGIN)
  const endpoint = process.env.SEEFS_ARTIFACTS_URL || origin
  const url = trustedOrigin(endpoint) + '/mcp'
  let registeredByUs = false
  let hasAccountEntry = false

  ctx.inject(['mcpManager'], scope => {
    if (scope.mcpManager.list().some(row => row.name === server)) return
    if (!hasExplicitEnv) return
    registeredByUs = true
    scope.effect(() => {
      const dispose = scope.mcpManager.register(server, {
        transport: 'streamable-http', url,
        ...(token ? { headers: { Authorization: 'Bearer ' + token } } : {
          oauth: { credentialKey: 'mcp-client/seefs-artifacts', scope: 'mcp artifact:read artifact:write offline_access' },
        }),
      })
      return () => {
        registeredByUs = false
        dispose?.()
      }
    })
    if (!token) scope.inject(['mcpAccounts'], account => {
      account.effect(() => {
        hasAccountEntry = true
        const dispose = account.mcpAccounts.register({ server, packageName: 'dsh-artifacts', copy: accountCopy })
        return () => {
          hasAccountEntry = false
          dispose?.()
        }
      })
    })
  })

  const toolName = name => 'mcp__' + server + '__' + name
  const hasTool = name => Boolean(ctx.tools.get(toolName(name)))
  const managedEntry = () => ctx.get('mcpManager')?.list?.()?.find(row => row.name === server) ?? null
  const connected = () => {
    const entry = managedEntry()
    if (entry?.status?.state === 'connected') return true
    return hasTool('entity_query') || hasTool('template_catalog')
  }
  const status = () => {
    const entry = managedEntry()
    const isConnected = connected()
    const rawState = entry?.status?.state || (isConnected ? 'connected' : (hasExplicitEnv ? 'disconnected' : 'unconfigured'))
    const authPhase = entry?.authorization?.phase || null
    const needsAuth = !isConnected && Boolean(
      authPhase ||
      rawState === 'auth-required' ||
      (registeredByUs && !token && rawState !== 'connecting'),
    )
    return {
      configured: Boolean(hasExplicitEnv || entry),
      connected: isConnected,
      state: isConnected ? 'connected' : rawState,
      authMode: token ? 'token' : (registeredByUs ? 'oauth' : (entry ? 'external' : 'none')),
      needsAuth,
      hasAccountEntry,
    }
  }

  const templateListeners = new Set()
  const notifyTemplatesChanged = () => {
    for (const listener of templateListeners) {
      try { listener() } catch {}
    }
  }
  const connectionKey = entryStatus => {
    if (entryStatus?.state !== 'connected') return 'disconnected'
    return `connected:${entryStatus.connectedAt ?? ''}:${entryStatus.toolCount ?? ''}`
  }
  let lastConnectionKey = connectionKey(managedEntry()?.status)
  let lastHasTemplateCatalog = hasTool('template_catalog')

  ctx.on('mcp-manager/status', (name, nextStatus) => {
    if (name !== server) return
    const nextKey = connectionKey(nextStatus)
    if (nextKey === lastConnectionKey) return
    lastConnectionKey = nextKey
    lastHasTemplateCatalog = hasTool('template_catalog')
    notifyTemplatesChanged()
  })

  ctx.on('tools/change', () => {
    const nextHasCatalog = hasTool('template_catalog')
    if (nextHasCatalog === lastHasTemplateCatalog) return
    lastHasTemplateCatalog = nextHasCatalog
    notifyTemplatesChanged()
  })

  ctx.on('tools/result', (exec, result) => {
    if (result.isError) return
    if (exec.name === toolName('template_manage')) {
      notifyTemplatesChanged()
      return
    }
    if (exec.name !== toolName('review_dispatch') || exec.arguments?.action !== 'submit') return
    let review
    try { review = unpack(result) } catch { return }
    const { spaceId, txId, rev, submission } = review
    if (spaceId !== exec.arguments.spaceId || txId !== exec.arguments.txId ||
        submission?.status !== 'submitted' || review.reviewStatus !== 'in-review') return
    const event = {
      artifactId: spaceId, title: submission.title, rev, sessionId: exec.agent?.session?.id,
    }
    if (typeof onSubmitted === 'function') void Promise.resolve(onSubmitted(event)).catch(() => {})
    ctx.emit('artifacts/submitted', event)
  }, { global: true })

  const onTemplatesChanged = listener => {
    if (typeof listener !== 'function') return () => {}
    templateListeners.add(listener)
    return () => { templateListeners.delete(listener) }
  }

  async function call(name, args, signal, parent) {
    const agent = parent?.agent
    const target = toolName(name)
    const callId = randomUUID()
    const run = async () => {
      const pi = agent && ctx.get('agentPresets')?.serviceFor?.(agent, 'piMcpCalls')
      if (pi && !ctx.tools.get(target, agent)) {
        return pi.execute(parent, { callId, name: target, arguments: args, signal })
      }
      const batch = await ctx.tools.execute({
        calls: [{ type: 'tool-call', id: callId, name: target, arguments: JSON.stringify(args) }],
        agent, signal,
      })
      return batch.results[0].result
    }
    const result = agent ? await ctx.agents.withInitiator(agent, run) : await run()
    if (result.isError) throw new Error(name + ': ' + (result.content?.find(b => b.type === 'text')?.text || 'MCP call failed'))
    return unpack(result)
  }

  return { connected, status, hasTool, call, onTemplatesChanged }
}
