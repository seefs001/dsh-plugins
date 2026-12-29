import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {
  CORDIS_CTX_BUILTINS,
  KNOWN_NESTED_SERVICES,
  PRIMITIVES_MODULE,
  PRIMITIVE_META_PROPS,
} from './dsh-contract.mjs'
import { DSH_PRIMITIVES_EXPORTS } from './dsh-primitives-exports.mjs'
import { DSH_THEME_TOKENS } from './dsh-theme-tokens.mjs'

const SUPPRESSION = /\b(?:oxlint-disable|eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck)\b/i
const LICENSE = /\b(?:SPDX-License-Identifier:|Copyright\b|Licensed under\b|MIT License\b)/i
const ALLOWED_LINE = /^ (?:external: \S|https?:\/\/\S)/
const LEGACY_COMPAT = /\b(?:dsh[-_]inbox|llm-pi-ai\/model-defaults|legacyHost|legacyReview)\b/

const FORBIDDEN_DIALOG_METHODS = new Set(['prompt', 'confirm', 'alert'])
const REMOVED_TOOLS_METHODS = new Set(['setExecutor', 'selectExecutor', 'definitions', 'executable', 'schemas'])
const MODEL_SELECTION_FLAT_FIELDS = new Set(['provider', 'model', 'reasoningEffort'])
const SYNC_FS_METHODS = new Set([
  'existsSync',
  'readFileSync',
  'readdirSync',
  'statSync',
  'lstatSync',
  'writeFileSync',
  'mkdirSync',
  'rmSync',
  'renameSync',
  'cpSync',
  'appendFileSync',
  'copyFileSync',
])

const ALLOWED_EVENTSOURCE_FILES = new Set([
  'packages/acp-workbench/src/client.js',
  'packages/auto-review-model/src/client.js',
])
const ALLOWED_BODY_OBSERVER_FILES = new Set([])
const ALLOWED_FULL_SESSION_LIST_FILES = new Set([
  'packages/session-groups/src/client.js',
])
const ALLOWED_IMPERATIVE_STYLE_FILES = new Set([
  'packages/git-changes/src/client.js',
  'packages/model-favorites/src/client.js',
  'packages/session-groups/src/client.js',
])
const ALLOWED_NATIVE_DIALOG_FILES = new Set([])
const ALLOWED_RAW_LOCALSTORAGE_FILES = new Set([
  'packages/git-changes/src/client.js',
  'packages/github-panel/src/client.js',
  'packages/prompt-shortcut/src/client.js',
])

export const LINT_ALLOWLISTS = {
  eventSource: ALLOWED_EVENTSOURCE_FILES,
  bodyObserver: ALLOWED_BODY_OBSERVER_FILES,
  fullSessionList: ALLOWED_FULL_SESSION_LIST_FILES,
  imperativeStyle: ALLOWED_IMPERATIVE_STYLE_FILES,
  nativeDialog: ALLOWED_NATIVE_DIALOG_FILES,
  rawLocalStorage: ALLOWED_RAW_LOCALSTORAGE_FILES,
}

function getRelPath(context) {
  const raw = (context.filename ?? context.getFilename?.() ?? '').replaceAll('\\', '/')
  const match = /(?:^|\/)(packages\/.+)$/.exec(raw)
  return match ? match[1] : raw
}

function isTestFile(rel) {
  return /(?:^|\/)test\//.test(rel) || /\.test\.m?[jt]s$/.test(rel)
}

function isPackageFile(rel) {
  return rel.startsWith('packages/')
}

function isClientFile(rel) {
  return isPackageFile(rel) && !isTestFile(rel) && /(?:^|\/)(?:lib\/client|src\/client|client)(?:\.[A-Za-z0-9._-]+)?\.js$/.test(rel)
}

function isClientStyleFile(rel) {
  return isClientFile(rel) || (isPackageFile(rel) && !isTestFile(rel) && /(?:^|\/)src\/[A-Za-z0-9._-]*styles[A-Za-z0-9._-]*\.js$/.test(rel))
}

function isServerFile(rel) {
  return isPackageFile(rel) && !isTestFile(rel) && !isClientFile(rel)
}

function unwrapChain(node) {
  return node?.type === 'ChainExpression' ? node.expression : node
}

function bindingOf(source, id) {
  for (let scope = source.getScope(id); scope; scope = scope.upper) {
    const binding = scope.set.get(id.name)
    if (binding) return binding
  }
}

function definedValue(source, node) {
  if (node?.type !== 'Identifier') return node
  const defs = bindingOf(source, node)?.defs
  if (defs?.length !== 1) return null
  const declaration = defs[0].node
  if (defs[0].type === 'FunctionName' && declaration.type === 'FunctionDeclaration') return declaration
  return declaration.type === 'VariableDeclarator' && declaration.id.type === 'Identifier' ? declaration.init : null
}

function enclosingFunction(node) {
  while (node.type !== 'Program' && !SKIP_NESTED_FUNCTIONS.has(node.type)) node = node.parent
  return node
}

function propName(node) {
  if (!node) return null
  if (node.type === 'Identifier') return node.name
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  return null
}

function getStringContent(node) {
  if (!node) return null
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value
  if (node.type === 'TemplateLiteral') return node.quasis.map(q => q.value.raw).join('')
  return null
}

function isAllowedComment(comment) {
  if (comment.type === 'Shebang') return true
  if (comment.type === 'Line' && ALLOWED_LINE.test(comment.value)) return true
  if (comment.loc.start.line <= 5 && LICENSE.test(comment.value)) return true
  return false
}

function isModelSelectionCall(node) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'ConditionalExpression') {
    return isModelSelectionCall(expr.consequent) || isModelSelectionCall(expr.alternate)
  }
  if (expr.type === 'LogicalExpression') {
    return isModelSelectionCall(expr.left) || isModelSelectionCall(expr.right)
  }
  if (expr.type !== 'CallExpression') return false
  const callee = unwrapChain(expr.callee)
  const calledUseProjection =
    (callee?.type === 'Identifier' && callee.name === 'useProjection')
    || (callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'useProjection')
  if (!calledUseProjection) return false
  const firstArg = expr.arguments?.[0]
  return firstArg?.type === 'Literal' && firstArg.value === 'modelSelection'
}

function isDocumentProperty(node, name) {
  const expr = unwrapChain(node)
  return expr?.type === 'MemberExpression'
    && !expr.computed
    && expr.object?.type === 'Identifier'
    && expr.object.name === 'document'
    && propName(expr.property) === name
}

function isSessionsListExpr(node) {
  const expr = unwrapChain(node)
  if (expr?.type !== 'MemberExpression' || expr.computed || propName(expr.property) !== 'list') return false
  const obj = unwrapChain(expr.object)
  return (obj?.type === 'Identifier' && obj.name === 'sessions')
    || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'sessions')
}

function isSessionsListSnapshotCall(node) {
  const expr = unwrapChain(node)
  if (expr?.type !== 'CallExpression') return false
  const callee = unwrapChain(expr.callee)
  return callee?.type === 'MemberExpression'
    && !callee.computed
    && propName(callee.property) === 'getSnapshot'
    && isSessionsListExpr(callee.object)
}

function returnedExpressionOf(fn) {
  if (!fn) return null
  if (fn.type === 'ArrowFunctionExpression' && fn.body.type !== 'BlockStatement') return fn.body
  if (fn.body?.type === 'BlockStatement' && fn.body.body.length === 1 && fn.body.body[0].type === 'ReturnStatement') {
    return fn.body.body[0].argument
  }
  return null
}

function collectDictKeys(objNode, prefix = '', out = new Set()) {
  if (!objNode || objNode.type !== 'ObjectExpression') return null
  for (const prop of objNode.properties) {
    if (prop.type !== 'Property' || prop.computed) return null
    const key = propName(prop.key)
    if (!key) return null
    const full = prefix ? `${prefix}.${key}` : key
    if (prop.value?.type === 'ObjectExpression') {
      if (!collectDictKeys(prop.value, full, out)) return null
    } else {
      out.add(full)
    }
  }
  return out
}

const noComments = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow comments except shebangs, license headers, URLs, and single-line // external: notes.' },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (SUPPRESSION.test(comment.value)) continue
          if (isAllowedComment(comment)) continue
          context.report({
            loc: comment.loc,
            message: 'Remove comment. Make code self-evident, or document an external constraint with "// external: <reason>".',
          })
        }
      },
    }
  },
}

const noSuppressionComments = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow lint and TypeScript suppression comments.' },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (!SUPPRESSION.test(comment.value)) continue
          context.report({
            loc: comment.loc,
            message: 'Do not suppress lint or type checks; fix the underlying code instead.',
          })
        }
      },
    }
  },
}

const noLegacyCompat = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow removed pre-release compatibility tokens.' },
  },
  create(context) {
    function check(node, text) {
      const match = LEGACY_COMPAT.exec(text)
      if (match) {
        context.report({
          node,
          message: `Remove pre-release compatibility reference "${match[0]}".`,
        })
      }
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value)
      },
      TemplateElement(node) {
        check(node, node.value.raw)
      },
      Identifier(node) {
        check(node, node.name)
      },
    }
  },
}

const noRemovedHostApis = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow removed or nonexistent DSH 0.2.3 host APIs and browser native dialogs.' },
  },
  create(context) {
    const rel = getRelPath(context)
    const packageMode = isPackageFile(rel)
    const clientMode = isClientFile(rel)
    return {
      Identifier(node) {
        if (packageMode && node.name === 'browserPeer') {
          context.report({
            node,
            message: 'Do not use browserPeer in DSH 0.2.3; do not rely on browserPeer identity checks.',
          })
        }
        if (packageMode && node.name === 'prepareContinuable') {
          context.report({
            node,
            message: 'DSH 0.3.0 removed SubagentProvider.prepareContinuable(). Set continuable: true (and inheritsParentContext) on the provider instead.',
          })
        }
        if (packageMode && node.name === 'agentCarrier') {
          context.report({
            node,
            message: 'DSH 0.4.0 removed agentCarrier. Use ctx.agents.get(sessionId) or agent handles instead.',
          })
        }
        if (packageMode && node.name === 'parentAgentOptionsForDelegation') {
          context.report({
            node,
            message: 'DSH 0.4.0 removed parentAgentOptionsForDelegation. Read parentAgent.model.current() instead.',
          })
        }
      },
      Literal(node) {
        if (packageMode && node.value === 'agent/request-error') {
          context.report({
            node,
            message: 'DSH 0.3.0-rc.4 replaced agent/request-error with agent/request-finish (check finish.kind === "error").',
          })
        }
        if (packageMode && (node.value === '@deepseek-ai/dsh-agent-tool-presentation' || node.value === '@deepseek-ai/dsh-api-session-controller/client/directories')) {
          context.report({
            node,
            message: `DSH 0.4.0 removed ${node.value}.`,
          })
        }
        if (packageMode && node.value === 'data-conversation-composer-overlay') {
          context.report({
            node,
            message: 'DSH 0.4.0-alpha.2 removed data-conversation-composer-overlay; style the conversation view root with flex: 1 1 0 and negative bottom margin using --dsh-composer-height instead.',
          })
        }
        if (clientMode && node.value === 'sessionActivities') {
          context.report({
            node,
            message: 'DSH 0.3.0 renamed sessionActivities to sessionPanelActivities.',
          })
        }
      },
      MemberExpression(node) {
        if (node.computed) return
        const prop = propName(node.property)
        const obj = unwrapChain(node.object)

        if (prop === 't' && obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'locale') {
          context.report({
            node,
            message: 'DSH 0.2.3 has no ctx.locale.t(). Register dictionaries with ctx.locale.register(ns, { en, zh }) and use const t = ctx.locale.bind(ns).',
          })
          return
        }

        if (packageMode && prop === 'timer' && obj?.type === 'Identifier' && (obj.name === 'ctx' || obj.name === 'childCtx')) {
          context.report({
            node,
            message: 'DSH 0.4.0-alpha.2 moved timer to std:timer. Inject "std:timer" and use ctx.std.timer (or ctx.get("std:timer")).',
          })
          return
        }

        if (packageMode && prop === 'create' && obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'agentLoop') {
          context.report({
            node,
            message: 'DSH 0.4.0-alpha.2 removed ctx.agentLoop.create(). Inject "agents" and call ctx.agents.create({ sessionId, agentOptions, meta }).',
          })
          return
        }

        if (clientMode && prop === 'search' && obj?.type === 'MemberExpression' && !obj.computed && (
          (propName(obj.property) === 'session' && obj.object?.type === 'MemberExpression' && !obj.object.computed && propName(obj.object.property) === 'remote')
          || (propName(obj.property) === 'sessions' && obj.object?.type === 'Identifier' && (obj.object.name === 'ctx' || obj.object.name === 'childCtx'))
        )) {
          context.report({
            node,
            message: 'DSH 0.4.0-alpha.2 removed session.search() / sessions.search(). Iterate searchStream({ query }, signal) instead.',
          })
          return
        }

        if (prop === 'events' && (
          (obj?.type === 'Identifier' && obj.name === 'session')
          || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'session')
        )) {
          context.report({
            node,
            message: 'DSH 0.2.3 removed session.events. Use ctx.agents.turnBoundaryOf(session) or session.snapshotEvents() instead.',
          })
          return
        }

        if (prop === 'sessionActivities' && clientMode) {
          context.report({
            node,
            message: 'DSH 0.3.0 renamed sessionActivities to sessionPanelActivities (use sessionPanelActivities.register).',
          })
          return
        }

        if (prop === 'requestRejection') {
          context.report({
            node,
            message: 'DSH 0.2.3 has no ctx.connection.requestRejection. Handle rejection via HTTP status or explicit guard.',
          })
          return
        }

        if (prop === 'admit' && (
          (obj?.type === 'Identifier' && obj.name === 'connection')
          || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'connection')
        )) {
          context.report({
            node,
            message: 'Do not call ctx.connection.admit(req) in route handlers; use the admitted third handler(req, res, peer) argument from ctx.webServer.register().',
          })
          return
        }

        if (prop === 'register' && (
          (obj?.type === 'Identifier' && obj.name === 'storageDomain')
          || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'storageDomain')
        )) {
          context.report({
            node,
            message: 'DSH 0.2.3 removed storageDomain.register(). Use storageDomain.open(spec) with an "already-open" retry loop.',
          })
          return
        }

        if (REMOVED_TOOLS_METHODS.has(prop) && (
          (obj?.type === 'Identifier' && obj.name === 'tools')
          || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'tools')
        )) {
          context.report({
            node,
            message: `DSH 0.2.3-alpha.3 removed tools.${prop}(). Use ToolRegistry root/include APIs (setRoot, include, get, getAll) instead.`,
          })
          return
        }

        if (FORBIDDEN_DIALOG_METHODS.has(prop) && obj?.type === 'Identifier' && (obj.name === 'window' || obj.name === 'globalThis')) {
          context.report({
            node,
            message: `Do not use ${obj.name}.${prop}() (unavailable in Electron). Use Modal from @deepseek-ai/dsh-client-ui-primitives.`,
          })
          return
        }

        if (clientMode && prop === 'previousElementSibling') {
          const objText = context.sourceCode.getText(obj)
          if (/data-turn-tail/.test(objText)) {
            context.report({
              node,
              message: 'Do not scrape assistant text via [data-turn-tail].previousElementSibling (TurnTailNodeView lives in a separate container and is always null). Read messages via Host sessionQuery.readSession().',
            })
            return
          }
        }
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (clientMode && callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'get') {
          const target = unwrapChain(callee.object)
          const isCtxSessions = target?.type === 'MemberExpression'
            && !target.computed
            && propName(target.property) === 'sessions'
          const isCtxGetSessions = target?.type === 'CallExpression'
            && unwrapChain(target.callee)?.type === 'MemberExpression'
            && propName(unwrapChain(target.callee).property) === 'get'
            && target.arguments?.[0]?.type === 'Literal'
            && target.arguments[0].value === 'sessions'
          if (isCtxSessions || isCtxGetSessions) {
            context.report({
              node,
              message: 'DSH 0.2.3 ClientSessions has no .get(sid) method. Read single-session metadata via ctx.get(\'sessions\')?.list?.getSnapshot?.()?.byId?.[sid].',
            })
            return
          }
        }
        if (isServerFile(rel) && callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'selectModel') {
          const target = unwrapChain(callee.object)
          const isSessionController =
            (target?.type === 'Identifier' && target.name === 'sessionController')
            || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'sessionController')
          if (isSessionController) {
            context.report({
              node,
              message: 'Do not call sessionController.selectModel() for programmatic model overrides; it overwrites the global agentDefaultModel. Call ctx.get(\'llm\')?.resolveCallConfig?.(selection) and agent.model.select(selection) instead.',
            })
            return
          }
        }
        if (packageMode && callee?.type === 'MemberExpression' && !callee.computed && (propName(callee.property) === 'on' || propName(callee.property) === 'once')) {
          const thirdArg = node.arguments?.[2]
          if (thirdArg?.type === 'Literal' && typeof thirdArg.value === 'boolean') {
            context.report({
              node: thirdArg,
              message: 'DSH 0.4.0 / Cordis 4.2 removed boolean 3rd arg on .on()/.once(). Pass { prepend: true } instead.',
            })
            return
          }
        }
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'register') return
        const target = unwrapChain(callee.object)
        const isTools = (target?.type === 'Identifier' && target.name === 'tools')
          || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'tools')
        if (!isTools || (node.arguments?.length ?? 0) < 2) return
        const secondArg = node.arguments[1]
        if (secondArg?.type === 'ObjectExpression' && secondArg.properties.some(
          p => p.type === 'Property' && !p.computed && propName(p.key) === 'when',
        )) {
          context.report({
            node: secondArg,
            message: 'DSH 0.2.3-alpha.3 removed tools.register(tool, { when }). Use ctx.tools.include() with an AgentToolRegistry instead.',
          })
        }
      },
      Property(node) {
        if (node.computed || propName(node.key) !== 'locale' || node.value?.type !== 'ObjectExpression') return
        for (const inner of node.value.properties) {
          if (inner.type === 'Property' && !inner.computed && propName(inner.key) === 't') {
            context.report({
              node: inner,
              message: 'Do not stub nonexistent ctx.locale.t(). Stub register(), bind(), subscribe(), and getSnapshot() to match DSH 0.2.3.',
            })
          }
        }
      },
    }
  },
}

const COMMAND_UI_KINDS = new Set(['action', 'popupSelect', 'submenu', 'prompt'])

const requireCommandAvailable = {
  meta: {
    type: 'problem',
    docs: { description: 'Require an available callback and ComponentType icon (not ReactElement) in commandUi.register() declarations.' },
  },
  create(context) {
    const reported = new WeakSet()

    function checkCommandSpec(obj, requireAvailable) {
      if (!obj || obj.type !== 'ObjectExpression' || reported.has(obj)) return
      reported.add(obj)
      const hasAvailableOrSpread = obj.properties.some(
        p => p.type === 'SpreadElement' || (p.type === 'Property' && !p.computed && propName(p.key) === 'available'),
      )
      if (requireAvailable && !hasAvailableOrSpread) {
        context.report({
          node: obj,
          message: 'commandUi.register() must include an "available" callback (e.g. available: () => true); DSH 0.2.3 invokes contribution.available(session) unconditionally.',
        })
      }
      const iconProp = findObjectProperty(obj, 'icon')
      if (iconProp && iconProp.value?.type === 'CallExpression' && isCreateElementCall(iconProp.value)) {
        context.report({
          node: iconProp,
          message: 'commandUi.register() "icon" expects a React ComponentType (e.g. icon: IconBoard), not a ReactElement from h(...); passing an element throws React error #130 in MenuView.',
        })
      }
    }

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'register') return
        const target = unwrapChain(callee.object)
        const isCommandUi =
          (target?.type === 'Identifier' && target.name === 'commandUi')
          || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'commandUi')
        if (!isCommandUi) return
        checkCommandSpec(node.arguments?.[0], true)
      },
      ObjectExpression(node) {
        const uiProp = findObjectProperty(node, 'ui')
        if (!uiProp || uiProp.value?.type !== 'ObjectExpression') return
        const kindProp = findObjectProperty(uiProp.value, 'kind')
        if (kindProp?.value?.type !== 'Literal' || !COMMAND_UI_KINDS.has(kindProp.value.value)) return
        if (!findObjectProperty(node, 'label') && !findObjectProperty(node, 'available')) return
        checkCommandSpec(node, true)
      },
    }
  },
}

const noDirectModelSelectionFields = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow reading flat .provider/.model/.reasoningEffort directly on useProjection("modelSelection").' },
  },
  create(context) {
    const scopeStack = [new Set()]
    const current = () => scopeStack[scopeStack.length - 1]
    const hasVar = name => {
      for (let i = scopeStack.length - 1; i >= 0; i -= 1) {
        if (scopeStack[i].has(name)) return true
      }
      return false
    }
    const enter = () => scopeStack.push(new Set())
    const exit = () => scopeStack.pop()

    return {
      FunctionDeclaration: enter,
      'FunctionDeclaration:exit': exit,
      FunctionExpression: enter,
      'FunctionExpression:exit': exit,
      ArrowFunctionExpression: enter,
      'ArrowFunctionExpression:exit': exit,
      VariableDeclarator(node) {
        if (node.id?.type === 'Identifier' && isModelSelectionCall(node.init)) {
          current().add(node.id.name)
        }
      },
      MemberExpression(node) {
        if (node.computed) return
        const prop = propName(node.property)
        if (!MODEL_SELECTION_FLAT_FIELDS.has(prop)) return
        const obj = unwrapChain(node.object)
        const directCall = isModelSelectionCall(obj)
        const trackedIdent = obj?.type === 'Identifier' && hasVar(obj.name)
        if (directCall || trackedIdent) {
          context.report({
            node,
            message: `DSH 0.2.3 modelSelection projection has shape { next, lastUsed }, not flat ".${prop}". Unwrap with projection?.next ?? projection?.lastUsed first.`,
          })
        }
      },
    }
  },
}

const noRootThemeComputedStyle = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow reading host theme variables via getComputedStyle(document.documentElement).' },
  },
  create(context) {
    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const isGetComputedStyle =
          (callee?.type === 'Identifier' && callee.name === 'getComputedStyle')
          || (callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'getComputedStyle')
        if (!isGetComputedStyle) return
        if (isDocumentProperty(node.arguments?.[0], 'documentElement')) {
          context.report({
            node: node.arguments[0],
            message: 'DSH --dsw-alias-* tokens live on document.body, not document.documentElement. Pass document.body (or document.body || document.documentElement).',
          })
        }
      },
    }
  },
}

const localeDictParity = {
  meta: {
    type: 'problem',
    docs: { description: 'Require inline en and zh locale dictionaries registered via ctx.locale.register() to have identical keys.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    const splitEn = []
    const splitZh = []

    function resolveObj(node) {
      if (!node) return null
      if (node.type === 'ObjectExpression' || node.type === 'Identifier') {
        const value = definedValue(context.sourceCode, node)
        return value?.type === 'ObjectExpression' ? value : null
      }
      if (node.type === 'MemberExpression' && !node.computed) {
        const parent = resolveObj(node.object)
        const key = propName(node.property)
        if (!parent || !key) return null
        const hit = parent.properties.find(p => p.type === 'Property' && !p.computed && propName(p.key) === key)
        return hit ? resolveObj(hit.value) : null
      }
      return null
    }

    function compareObjects(reportNode, enObj, zhObj) {
      const enKeys = collectDictKeys(enObj)
      const zhKeys = collectDictKeys(zhObj)
      if (!enKeys || !zhKeys) return
      const missingInZh = [...enKeys].filter(k => !zhKeys.has(k)).toSorted()
      const missingInEn = [...zhKeys].filter(k => !enKeys.has(k)).toSorted()
      if (missingInZh.length > 0 || missingInEn.length > 0) {
        const parts = []
        if (missingInZh.length > 0) parts.push(`missing in zh: ${missingInZh.slice(0, 6).join(', ')}`)
        if (missingInEn.length > 0) parts.push(`missing in en: ${missingInEn.slice(0, 6).join(', ')}`)
        context.report({
          node: reportNode,
          message: `Inline en/zh locale dictionaries must have matching keys (${parts.join('; ')}).`,
        })
      }
    }

    function checkCombinedDict(node) {
      const obj = resolveObj(node)
      if (!obj) return
      const enProp = findObjectProperty(obj, 'en')
      const zhProp = findObjectProperty(obj, 'zh')
      if (!enProp || !zhProp) return
      const enObj = resolveObj(enProp.value)
      const zhObj = resolveObj(zhProp.value)
      if (enObj && zhObj) compareObjects(node, enObj, zhObj)
    }

    return {
      ForOfStatement(node) {
        const right = unwrapChain(node.right)
        if (
          right?.type === 'CallExpression'
          && right.callee?.type === 'MemberExpression'
          && right.callee.object?.type === 'Identifier'
          && right.callee.object.name === 'Object'
          && propName(right.callee.property) === 'entries'
          && right.arguments?.[0]
        ) {
          const text = context.sourceCode.getText(node.body)
          if (/locale\.register\s*\(/.test(text)) {
            checkCombinedDict(right.arguments[0])
          }
        }
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'register') return
        const target = unwrapChain(callee.object)
        if (target?.type !== 'MemberExpression' || target.computed || propName(target.property) !== 'locale') return
        if (node.arguments.length === 2) {
          checkCombinedDict(node.arguments[1])
        } else if (node.arguments.length === 3 && node.arguments[1]?.type === 'Literal') {
          if (node.arguments[1].value === 'en') splitEn.push({ node: node.arguments[2], expr: node.arguments[2] })
          if (node.arguments[1].value === 'zh') splitZh.push({ node: node.arguments[2], expr: node.arguments[2] })
        }
      },
      'Program:exit'() {
        const count = Math.min(splitEn.length, splitZh.length)
        for (let i = 0; i < count; i += 1) {
          const enObj = resolveObj(splitEn[i].expr)
          const zhObj = resolveObj(splitZh[i].expr)
          if (enObj && zhObj) compareObjects(splitZh[i].node, enObj, zhObj)
        }
      },
    }
  },
}

const noBroadSessionSubscription = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow subscribing components to the entire session map (s.byId, s.ids, or raw ctx.sessions.list).' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const name = callee?.type === 'Identifier'
          ? callee.name
          : (callee?.type === 'MemberExpression' && !callee.computed ? propName(callee.property) : null)

        if (name === 'useSessions' && node.arguments.length >= 1) {
          const sel = node.arguments[0]
          if (sel?.type === 'ArrowFunctionExpression' || sel?.type === 'FunctionExpression') {
            const param = sel.params?.[0]?.type === 'Identifier' ? sel.params[0].name : null
            const ret = unwrapChain(returnedExpressionOf(sel))
            if (
              param
              && ret?.type === 'MemberExpression'
              && !ret.computed
              && ret.object?.type === 'Identifier'
              && ret.object.name === param
              && (propName(ret.property) === 'byId' || propName(ret.property) === 'ids')
            ) {
              context.report({
                node: sel,
                message: `Do not subscribe to the entire sessions "${propName(ret.property)}" collection. Select a primitive field (e.g. s.byId?.[sessionId]?.cwd ?? '') or derive a cached snapshot with equality checks.`,
              })
            }
          }
          return
        }

        if (name === 'useSource' && isSessionsListExpr(node.arguments?.[0])) {
          if (ALLOWED_FULL_SESSION_LIST_FILES.has(rel)) return
          context.report({
            node,
            message: 'Do not subscribe directly to full ctx.sessions.list. Use a narrowed useSyncExternalStore snapshot returning a primitive or structurally-compared slice.',
          })
          return
        }

        if (name === 'useSyncExternalStore' && node.arguments.length >= 2) {
          if (ALLOWED_FULL_SESSION_LIST_FILES.has(rel)) return
          const snapFn = node.arguments[1]
          if (snapFn?.type === 'ArrowFunctionExpression' || snapFn?.type === 'FunctionExpression') {
            const ret = returnedExpressionOf(snapFn)
            if (isSessionsListSnapshotCall(ret)) {
              context.report({
                node: snapFn,
                message: 'Do not return the full ctx.sessions.list.getSnapshot() from useSyncExternalStore. Derive a primitive or cached slice for the active session.',
              })
            }
          }
        }
      },
    }
  },
}

const requireMobileBackdropFallback = {
  meta: {
    type: 'problem',
    docs: { description: 'Require a mobile/coarse-pointer fallback disabling backdrop-filter in client CSS.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const HAS_BACKDROP = /(?<![a-z-])backdrop-filter\s*:\s*(?!none\b|initial\b|unset\b)/i
    const HAS_MOBILE_FALLBACK = /@media[^{]*(?:max-width|pointer\s*:\s*coarse)[^{]*\{[\s\S]*?backdrop-filter\s*:\s*none\b/i

    function check(node) {
      const text = getStringContent(node)
      if (!text || !HAS_BACKDROP.test(text)) return
      if (!HAS_MOBILE_FALLBACK.test(text)) {
        context.report({
          node,
          message: 'CSS with backdrop-filter must add a mobile fallback: @media (max-width:768px),(pointer:coarse){...backdrop-filter:none;-webkit-backdrop-filter:none} with an opaque --dsw-alias-bg-* background.',
        })
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const noUnconstrainedNowrap = {
  meta: {
    type: 'problem',
    docs: { description: 'Require overflow:hidden when a client CSS rule combines min-width:0 and white-space:nowrap.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const BLOCK_RE = /([^{};@][^{}]*?)\{([^{}]+)\}/g
    const MIN_WIDTH_ZERO = /(?:^|[;\s])min-width\s*:\s*0(?:px|rem|em|%)?(?=\s*(?:;|!|$))/i
    const NOWRAP = /(?:^|[;\s])white-space\s*:\s*nowrap(?=\s*(?:;|!|$))/i
    const OVERFLOW_CLIP = /(?:^|[;\s])overflow(?:-x)?\s*:\s*(?:hidden|clip|auto|scroll)(?=\s*(?:;|!|$))/i

    function check(node) {
      const text = getStringContent(node)
      if (!text || !text.includes('white-space') || !text.includes('min-width')) return
      BLOCK_RE.lastIndex = 0
      let match
      while ((match = BLOCK_RE.exec(text)) !== null) {
        const selector = match[1].trim()
        const body = match[2]
        if (!selector || selector.startsWith('@')) continue
        if (MIN_WIDTH_ZERO.test(body) && NOWRAP.test(body) && !OVERFLOW_CLIP.test(body)) {
          context.report({
            node,
            message: `CSS rule "${selector.slice(0, 60)}" combines min-width:0 and white-space:nowrap without overflow:hidden, causing text overlap on narrow viewports.`,
          })
          return
        }
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const safeIntervals = {
  meta: {
    type: 'problem',
    docs: { description: 'Require server setInterval timers to call .unref?.() and client setInterval timers to guard document.hidden or self-clear.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isPackageFile(rel) || isTestFile(rel)) return {}

    const clientMode = isClientFile(rel)
    const source = context.sourceCode
    const timers = []
    const unrefs = []

    function timerPath(node) {
      const path = []
      while (node.type === 'MemberExpression') {
        const prop = node.property
        if (!node.computed) path.push(prop.type === 'PrivateIdentifier' ? { private: prop.name } : prop.name)
        else if (prop.type === 'Literal') path.push(String(prop.value))
        else if (prop.type === 'Identifier' || prop.type === 'MemberExpression') path.push(timerPath(prop))
        else path.push({ scope: source.getScope(prop).block.range[0], text: source.getText(prop) })
        node = unwrapChain(node.object)
      }
      if (node.type === 'Identifier') path.push('id', bindingOf(source, node)?.identifiers[0]?.range[0] ?? node.name)
      else if (node.type === 'ThisExpression') {
        let owner = enclosingFunction(node)
        while (owner.type === 'ArrowFunctionExpression') owner = enclosingFunction(owner.parent)
        path.push('this', owner.range[0])
      } else path.push('expr', node.range[0])
      return path
    }

    const timerKey = node => JSON.stringify(timerPath(node))

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const name = callee?.type === 'Identifier' ? callee.name
          : callee?.type === 'MemberExpression' && !callee.computed ? propName(callee.property) : null
        if (name === 'setInterval') timers.push(node)
        if (!clientMode && name === 'unref' && callee.type === 'MemberExpression') unrefs.push(callee.object)
      },
      'Program:exit'() {
        if (!timers.length) return
        const unrefed = new Set(unrefs.map(timerKey))
        for (const call of timers) {
          const cb = call.arguments[0]
          const definition = definedValue(source, cb)
          const body = cb ? source.getText(SKIP_NESTED_FUNCTIONS.has(definition?.type) ? definition : cb) : ''
          if (clientMode) {
            if (cb && !/\bdocument\.hidden\b|\bvisibilityState\b|\bclearInterval\s*\(/.test(body)) {
              context.report({ node: call, message: 'Client setInterval() must skip work when document.hidden (or document.visibilityState !== "visible") unless it is a bounded self-clearing retry.' })
            }
            continue
          }
          if (/\.\s*write\s*\(/.test(body) && !/\bdestroyed\b|\bwritableEnded\b/.test(body)) {
            context.report({ node: call, message: 'Server setInterval() writing to a response stream must guard (res.destroyed || res.writableEnded) before calling .write().' })
          }
          const parent = (call.parent.type === 'ChainExpression' ? call.parent : call).parent
          const target = parent.type === 'VariableDeclarator' ? parent.id
            : parent.type === 'AssignmentExpression' ? parent.left : call
          if (!unrefed.has(timerKey(target))) {
            context.report({ node: call, message: 'Server setInterval() must call .unref?.() so background timers do not keep the Host process alive on shutdown.' })
          }
        }
      },
    }
  },
}

const noNewAlwaysOnObservers = {
  meta: {
    type: 'problem',
    docs: { description: 'Prevent adding new EventSource connections or document.body MutationObservers beyond explicit allowlists.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    return {
      NewExpression(node) {
        if (node.callee?.type === 'Identifier' && node.callee.name === 'EventSource') {
          if (ALLOWED_EVENTSOURCE_FILES.has(rel)) return
          context.report({
            node,
            message: 'Do not add new EventSource connections (HTTP/1.1 allows only 6 sockets per origin). Use on-demand GET + write-through + BroadcastChannel, or open SSE only on demand and update the allowlist.',
          })
        }
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'observe') return
        if (isDocumentProperty(node.arguments?.[0], 'body')) {
          if (ALLOWED_BODY_OBSERVER_FILES.has(rel)) return
          context.report({
            node,
            message: 'Do not add new document.body MutationObservers. Prefer DSH slots or narrow container observers that disconnect immediately after mounting.',
          })
        }
      },
    }
  },
}

const noServerHotSyncFs = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow synchronous fs.*Sync calls inside async Host functions.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isServerFile(rel)) return {}

    const asyncDepth = []
    const isAsync = () => asyncDepth.length > 0 && asyncDepth[asyncDepth.length - 1]
    const enterFn = node => asyncDepth.push(Boolean(node.async))
    const exitFn = () => asyncDepth.pop()

    return {
      FunctionDeclaration: enterFn,
      'FunctionDeclaration:exit': exitFn,
      FunctionExpression: enterFn,
      'FunctionExpression:exit': exitFn,
      ArrowFunctionExpression: enterFn,
      'ArrowFunctionExpression:exit': exitFn,
      CallExpression(node) {
        if (!isAsync()) return
        const callee = unwrapChain(node.callee)
        const name = callee?.type === 'Identifier'
          ? callee.name
          : (callee?.type === 'MemberExpression' && !callee.computed ? propName(callee.property) : null)
        if (name && SYNC_FS_METHODS.has(name)) {
          context.report({
            node,
            message: `Do not call synchronous ${name}() inside an async Host function; use node:fs/promises (or cache once at startup) to avoid blocking the event loop.`,
          })
        }
      },
    }
  },
}

const SKIP_NESTED_FUNCTIONS = new Set(['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'])

function visitFunctionScope(node, isRoot, visitor) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) {
    for (const item of node) visitFunctionScope(item, false, visitor)
    return
  }
  if (typeof node.type !== 'string') return
  if (!isRoot && SKIP_NESTED_FUNCTIONS.has(node.type)) return
  visitor(node)
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'loc' || key === 'range' || key === 'tokens' || key === 'comments') continue
    if (value && typeof value === 'object') visitFunctionScope(value, false, visitor)
  }
}

const noWithdrawViewNode = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow Conversation buildViewNode definitions from returning null once materialized instead of returning hidden visibility.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}


    function isConversationEventsRegister(node) {
      const callee = unwrapChain(node.callee)
      if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'register') return false
      const eventsObj = unwrapChain(callee.object)
      if (eventsObj?.type !== 'MemberExpression' || eventsObj.computed || propName(eventsObj.property) !== 'events') return false
      const convObj = unwrapChain(eventsObj.object)
      return (convObj?.type === 'Identifier' && convObj.name === 'uiConversation')
        || (convObj?.type === 'MemberExpression' && !convObj.computed && propName(convObj.property) === 'uiConversation')
    }

    function analyzeReturnExpr(expr, guardedByCurrent, out) {
      if (!expr) return
      if (expr.type === 'Literal' && expr.value === null) {
        out.returnsNull = true
        if (!guardedByCurrent) out.unguardedNulls.push(expr)
        return
      }
      if (expr.type === 'ConditionalExpression') {
        const testText = context.sourceCode.getText(expr.test)
        const nextGuard = guardedByCurrent || /\bcurrent\b/.test(testText)
        analyzeReturnExpr(expr.consequent, nextGuard, out)
        analyzeReturnExpr(expr.alternate, nextGuard, out)
        return
      }
      out.returnsNonNull = true
    }

    function isGuardedByAncestorCurrent(stmt, stopNode) {
      let cur = stmt.parent
      while (cur && cur !== stopNode) {
        if (cur.type === 'IfStatement' && /\bcurrent\b/.test(context.sourceCode.getText(cur.test))) {
          return true
        }
        cur = cur.parent
      }
      return false
    }

    function checkDefinition(defNode) {
      if (!defNode || defNode.type !== 'ObjectExpression') return
      const prop = defNode.properties.find(p => p.type === 'Property' && !p.computed && propName(p.key) === 'buildViewNode')
      if (!prop) return
      const fn = definedValue(context.sourceCode, prop.value)
      if (!fn || !SKIP_NESTED_FUNCTIONS.has(fn.type)) return

      const out = { returnsNull: false, returnsNonNull: false, unguardedNulls: [] }
      if (fn.type === 'ArrowFunctionExpression' && fn.body.type !== 'BlockStatement') {
        analyzeReturnExpr(fn.body, false, out)
      } else {
        visitFunctionScope(fn.body, true, inner => {
          if (inner.type !== 'ReturnStatement') return
          const guarded = isGuardedByAncestorCurrent(inner, fn)
          analyzeReturnExpr(inner.argument, guarded, out)
        })
      }

      if (!out.returnsNull || !out.returnsNonNull) return
      const fnText = context.sourceCode.getText(fn)
      const readsCurrent = /\.current\b/.test(fnText)
      const emitsHidden = /['"]hidden['"]/.test(fnText)
      if (!readsCurrent || !emitsHidden || out.unguardedNulls.length > 0) {
        context.report({
          node: out.unguardedNulls[0] ?? fn,
          message: 'buildViewNode must not withdraw a materialized target by returning null; read context.current?.get(target) and return { ...current, visibility: "hidden" } when current is non-null.',
        })
      }
    }

    return {
      CallExpression(node) {
        if (isConversationEventsRegister(node)) checkDefinition(definedValue(context.sourceCode, node.arguments[0]))
      },
    }
  },
}

const LOOP_TYPES = new Set(['ForStatement', 'WhileStatement', 'DoWhileStatement'])

const safeStorageDomainOpen = {
  meta: {
    type: 'problem',
    docs: { description: 'Require server storageDomain.open() calls to retry DomainError("already-open") across plugin reload overlap.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isServerFile(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'open') return
        const target = unwrapChain(callee.object)
        const isStorageDomain =
          (target?.type === 'Identifier' && target.name === 'storageDomain')
          || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'storageDomain')
        if (!isStorageDomain) return

        let inAlreadyOpenTry = false
        let inLoop = false
        let prev = node
        let cur = node.parent
        while (cur) {
          if (cur.type === 'TryStatement' && cur.block === prev && cur.handler) {
            const catchText = context.sourceCode.getText(cur.handler)
            if (/['"]already-open['"]/.test(catchText)) inAlreadyOpenTry = true
          }
          if (LOOP_TYPES.has(cur.type)) inLoop = true
          if (SKIP_NESTED_FUNCTIONS.has(cur.type)) break
          prev = cur
          cur = cur.parent
        }

        if (!inAlreadyOpenTry || !inLoop) {
          context.report({
            node,
            message: 'storageDomain.open() can throw DomainError("already-open") during DSH plugin reload; wrap it in a bounded retry loop checking error?.code === "already-open".',
          })
        }
      },
    }
  },
}

const SINGLE_CHILD_OWNER_SLOTS = new Set([
  'root',
  'sidebar',
  'rightbar',
  'rightbar.session',
  'main.conversation',
  'conversation.session',
  'conversation.chat.flow',
  'conversation.composer.bar',
  'conversation.header',
  'conversation.session.header',
  'conversation.chat.aside',
  'conversation.input.model',
  'sidebar.workspaces',
  'sidebar.settings',
])

const CHILDREN_OWNING_HOST_ENTRIES = {
  'tool.call.toolview': { field: 'key', values: new Set(['read_image', 'cordis_run']) },
  'conversation.view': { field: 'id', values: new Set(['chat', 'trajectory']) },
  'conversation.chat.node': { field: 'key', values: new Set(['user', 'assistant', 'tool-call']) },
  'conversation.session.panel.section': { field: 'id', values: new Set(['environment', 'change-requests']) },
  'conversation.chat.turnTail': { field: 'id', values: new Set(['deliverables']) },
}

function resolveStaticScalar(source, node) {
  if (node?.type === 'Identifier') {
    const seen = new Set()
    while (node?.type === 'Identifier') {
      if (seen.has(node)) return undefined
      seen.add(node)
      node = definedValue(source, node)
      if (node?.parent?.parent?.kind !== 'const') return undefined
    }
  }
  if (!node) return undefined
  if (node.type === 'Literal') return node.value
  if (node.type === 'UnaryExpression' && node.operator === '-' && node.argument?.type === 'Literal' && typeof node.argument.value === 'number') {
    return -node.argument.value
  }
  return undefined
}

function findObjectProperty(objNode, name) {
  if (!objNode || objNode.type !== 'ObjectExpression') return null
  return objNode.properties.find(p => p.type === 'Property' && !p.computed && propName(p.key) === name) ?? null
}

function isSlotsCall(node, method) {
  const callee = unwrapChain(node?.callee)
  if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== method) return false
  const obj = unwrapChain(callee.object)
  return (obj?.type === 'Identifier' && obj.name === 'slots')
    || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'slots')
}

function isCreateElementCall(node) {
  const callee = unwrapChain(node?.callee)
  if (callee?.type === 'Identifier' && callee.name === 'h') return true
  return callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'createElement'
}

const safeSlotShadowing = {
  meta: {
    type: 'problem',
    docs: { description: 'Prevent unsafe DSH slot shadowing that drops declared children/renderSlot, unguarded base.inject calls, raw base.component delegation, or cached locale.bind inside inject.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    const registerCalls = []
    const componentDelegations = []
    const unguardedInjectCalls = []
    const misplacedEntryOptionsReads = []
    let readsSlotEntries = false

    function hasTopLevelEntryProp(node, prop) {
      let found = false
      visitFunctionScope(node, true, inner => {
        if (found || inner.type !== 'MemberExpression' || inner.computed) return
        if (propName(inner.property) !== prop) return
        const obj = unwrapChain(inner.object)
        if (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'options') return
        found = true
      })
      return found
    }

    function isFallbackOfTopLevelEntryProp(node, prop) {
      let cur = node
      while (cur?.parent) {
        const p = cur.parent
        if (p.type === 'ChainExpression' || (p.type === 'CallExpression' && p.callee === cur)) {
          cur = p
          continue
        }
        if (p.type === 'LogicalExpression' && (p.operator === '??' || p.operator === '||') && p.right === cur) {
          return hasTopLevelEntryProp(p.left, prop)
        }
        return false
      }
      return false
    }

    function containsLocaleBind(node) {
      let hit = null
      visitFunctionScope(node, true, inner => {
        if (hit || inner.type !== 'CallExpression') return
        const callee = unwrapChain(inner.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'bind') return
        const target = unwrapChain(callee.object)
        const isLocale = (target?.type === 'Identifier' && target.name === 'locale')
          || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'locale')
        if (isLocale) hit = inner
      })
      return hit
    }

    return {
      MemberExpression(node) {
        if (node.computed) return
        const prop = propName(node.property)
        if (prop !== 'locale' && prop !== 'inject') return
        const obj = unwrapChain(node.object)
        if (obj?.type !== 'MemberExpression' || obj.computed || propName(obj.property) !== 'options') return
        if (!isFallbackOfTopLevelEntryProp(node, prop)) {
          misplacedEntryOptionsReads.push({ node, prop })
        }
      },
      CallExpression(node) {
        if (isSlotsCall(node, 'entries')) {
          readsSlotEntries = true
          return
        }
        if (isSlotsCall(node, 'register')) {
          registerCalls.push(node)
          return
        }
        if (isCreateElementCall(node)) {
          const first = unwrapChain(node.arguments?.[0])
          const second = node.arguments?.[1]
          if (
            first?.type === 'MemberExpression'
            && !first.computed
            && propName(first.property) === 'component'
            && second?.type === 'Identifier'
          ) {
            componentDelegations.push(node)
          }
        }
        const callee = unwrapChain(node.callee)
        if (
          callee?.type === 'MemberExpression'
          && !callee.computed
          && propName(callee.property) === 'inject'
          && !node.optional
        ) {
          const receiver = unwrapChain(callee.object)
          const firstArg = node.arguments?.[0]
          const isContextOrSlots =
            (receiver?.type === 'Identifier' && (receiver.name === 'ctx' || receiver.name === 'scope' || receiver.name === 'slots'))
            || (receiver?.type === 'MemberExpression' && !receiver.computed && (propName(receiver.property) === 'ctx' || propName(receiver.property) === 'slots'))
            || firstArg?.type === 'ArrayExpression'
          if (!isContextOrSlots) unguardedInjectCalls.push(node)
        }
      },
      'Program:exit'() {
        for (const call of registerCalls) {
          const rawOpt = call.arguments?.[0]
          const optObj = definedValue(context.sourceCode, rawOpt)
          if (optObj?.type !== 'ObjectExpression') continue

          const scalar = key => resolveStaticScalar(context.sourceCode, findObjectProperty(optObj, key)?.value)
          const slotName = scalar('name')
          const entryKey = scalar('key')
          const entryId = scalar('id')
          const priority = scalar('priority')
          const hasChildren = Boolean(findObjectProperty(optObj, 'children'))

          if (typeof slotName === 'string' && SINGLE_CHILD_OWNER_SLOTS.has(slotName)) {
            context.report({
              node: rawOpt,
              message: `Do not shadow host container slot "${slotName}"; shadowing it removes its declared child slots and breaks renderSlot. Register into one of its child slots instead.`,
            })
          } else if (slotName === 'conversation.composer' && !findObjectProperty(optObj, 'select')) {
            context.report({
              node: rawOpt,
              message: 'Registrations on chain slot "conversation.composer" must declare a select predicate so they only take over the composer when matched.',
            })
          } else if (
            slotName === 'sidebar.right.pane.tab'
            && ((typeof entryKey === 'string' && entryKey.startsWith('@deepseek-ai/')) || (typeof priority === 'number' && priority < 0))
          ) {
            context.report({
              node: rawOpt,
              message: 'Do not shadow built-in "sidebar.right.pane.tab" entries (they declare child slots like forge.changes.toolbar and SlotCore forbids duplicate children, causing "renderSlot is not a function"). Register into the tab\'s child slot instead.',
            })
          } else if (typeof slotName === 'string' && Object.hasOwn(CHILDREN_OWNING_HOST_ENTRIES, slotName) && !hasChildren) {
            const spec = CHILDREN_OWNING_HOST_ENTRIES[slotName]
            const targetVal = spec.field === 'key' ? entryKey : entryId
            if (typeof targetVal === 'string' && spec.values.has(targetVal)) {
              context.report({
                node: rawOpt,
                message: `Shadowing "${slotName}" (${targetVal}) drops its declared child slots and breaks renderSlot. Prefer a child/sibling slot, or declare a private mirrored child slot in options.children.`,
              })
            }
          }

          const injectProp = findObjectProperty(optObj, 'inject')
          if (injectProp) {
            const injectFn = definedValue(context.sourceCode, injectProp.value)
            if (injectFn && SKIP_NESTED_FUNCTIONS.has(injectFn.type)) {
              const bindHit = containsLocaleBind(injectFn.body)
              if (bindHit) {
                context.report({
                  node: bindHit,
                  message: 'Do not call ctx.locale.bind() inside slots.register({ inject }); DSH caches inject() per session so delegated translator identity freezes across locale switches. Bind base.locale inside the component keyed on ctx.locale.getSnapshot().revision.',
                })
              }
            }
          }
        }

        if (readsSlotEntries) {
          for (const { node, prop } of misplacedEntryOptionsReads) {
            context.report({
              node,
              message: `DSH StoredEntry exposes "${prop}" at top-level (entry.${prop}), not entry.options.${prop}. Read entry.${prop} ?? entry.options?.${prop}.`,
            })
          }
          for (const call of unguardedInjectCalls) {
            context.report({
              node: call,
              message: 'Guard optional slot entry inject with optional chaining (base.inject?.(sessionId)) or a typeof check; shadowed entries may omit inject.',
            })
          }
          for (const call of componentDelegations) {
            context.report({
              node: call,
              message: 'Do not delegate h(base.component, props) directly without merging forwarded base.inject?.(sessionId) and reactive base.locale bindings (or prefer a child/sibling slot instead of shadowing).',
            })
          }
        }
      },
    }
  },
}

const requireSwitchLabel = {
  meta: {
    type: 'problem',
    docs: { description: 'Require every Switch primitive in client plugins to specify a non-empty accessible label.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    return {
      CallExpression(node) {
        if (!isCreateElementCall(node)) return
        const comp = unwrapChain(node.arguments?.[0])
        if (comp?.type !== 'Identifier' || comp.name !== 'Switch') return
        const propsArg = node.arguments?.[1]
        if (!propsArg || propsArg.type !== 'ObjectExpression') return
        const hasSpread = propsArg.properties.some(p => p.type === 'SpreadElement')
        if (hasSpread) return
        const labelProp = findObjectProperty(propsArg, 'label')
          ?? findObjectProperty(propsArg, 'aria-label')
          ?? findObjectProperty(propsArg, 'aria-labelledby')
        if (!labelProp) {
          context.report({
            node: propsArg,
            message: 'Switch primitive must include a non-empty accessible "label" prop (e.g. label: t("...")).',
          })
          return
        }
        const staticText = getStringContent(labelProp.value)
        if (staticText !== null && staticText.trim() === '') {
          context.report({
            node: labelProp,
            message: 'Switch "label" prop must not be empty; pass a localized label string.',
          })
        }
      },
    }
  },
}

const serverPackageInjectCache = new Map()

function addInjectKey(out, key) {
  out.add(key)
  if (key.includes(':')) out.add(key.replaceAll(':', '.'))
  else if (key.includes('.')) out.add(key.replaceAll('.', ':'))
}

function parseInjectNode(node) {
  const out = new Set()
  if (!node) return out
  if (node.type === 'ArrayExpression') {
    for (const el of node.elements) {
      if (el?.type === 'Literal' && typeof el.value === 'string') addInjectKey(out, el.value)
    }
  } else if (node.type === 'ObjectExpression') {
    for (const prop of node.properties) {
      if (prop.type === 'Property' && !prop.computed) {
        const key = propName(prop.key)
        if (key) addInjectKey(out, key)
      }
    }
  }
  return out
}

function readPackageServerInject(filename) {
  const normalized = (filename ?? '').replaceAll('\\', '/')
  const match = /^(.*\/packages\/[^/]+)\//.exec(normalized)
  if (!match) return null
  const pkgRoot = match[1]
  if (serverPackageInjectCache.has(pkgRoot)) return serverPackageInjectCache.get(pkgRoot)
  const indexPath = join(pkgRoot, 'lib', 'index.js')
  let result = null
  if (existsSync(indexPath)) {
    const src = readFileSync(indexPath, 'utf8')
    const set = new Set()
    const arrMatch = /export\s+const\s+inject\s*=\s*\[([^\]]*)\]/s.exec(src)
    if (arrMatch) {
      for (const m of arrMatch[1].matchAll(/['"]([^'"]+)['"]/g)) set.add(m[1])
    } else {
      const objMatch = /export\s+const\s+inject\s*=\s*\{([^}]*)\}/s.exec(src)
      if (objMatch) {
        for (const m of objMatch[1].matchAll(/(?:['"]([^'"]+)['"]|\b([A-Za-z_$][A-Za-z0-9_$]*))\s*:/g)) {
          set.add(m[1] ?? m[2])
        }
      }
    }
    result = set
  }
  serverPackageInjectCache.set(pkgRoot, result)
  return result
}

function findChildInject(allowed, parent) {
  const prefix = `${parent}.`
  for (const name of allowed) {
    if (name.startsWith(prefix)) return name
  }
  return null
}

function isGuardedSessionStatusCall(node, sourceCode) {
  if (node.optional) return true
  let cur = node.parent
  let prev = node
  while (cur) {
    if (cur.type === 'ConditionalExpression' && cur.consequent === prev) {
      if (/\buseSessionStatus\b/.test(sourceCode.getText(cur.test))) return true
    }
    if (cur.type === 'LogicalExpression' && cur.operator === '&&' && cur.right === prev) {
      if (/\buseSessionStatus\b/.test(sourceCode.getText(cur.left))) return true
    }
    if (cur.type === 'IfStatement' && cur.consequent === prev) {
      if (/\buseSessionStatus\b/.test(sourceCode.getText(cur.test))) return true
    }
    if (SKIP_NESTED_FUNCTIONS.has(cur.type)) break
    prev = cur
    cur = cur.parent
  }
  return false
}

const requireDeclaredInject = {
  meta: {
    type: 'problem',
    docs: { description: 'Require Cordis services accessed on ctx (and unguarded useSessionStatus calls) to be declared in plugin inject.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isPackageFile(rel) || isTestFile(rel)) return {}

    const clientMode = isClientFile(rel)
    const serverMode = isServerFile(rel)
    if (!clientMode && !serverMode) return {}

    let topServerInject = null
    let hasTopServerApply = false
    let serverEntryChecked = false
    let clientPluginInject = null
    const scopeStack = [new Map()]
    const fnBindings = new WeakMap()

    function currentScope() {
      return scopeStack[scopeStack.length - 1]
    }

    function lookupAllowed(name) {
      for (let i = scopeStack.length - 1; i >= 0; i -= 1) {
        if (scopeStack[i].has(name)) return scopeStack[i].get(name)
      }
      return null
    }

    function ensureServerBaseInject() {
      if (!serverMode || serverEntryChecked) return topServerInject
      serverEntryChecked = true
      if (topServerInject === null && !hasTopServerApply) {
        topServerInject = readPackageServerInject(context.filename ?? context.getFilename?.())
      }
      return topServerInject
    }

    function reportMissingService(node, prop, allowed) {
      const child = findChildInject(allowed, prop)
      if (child) {
        context.report({
          node,
          message: `Service "${prop}" is not declared in inject (only "${child}" is declared). Accessing ctx.${prop} throws 'cannot get property "${prop}" without inject' in Cordis; add "${prop}" to inject or use ctx.get('${prop}').`,
        })
        return
      }
      context.report({
        node,
        message: `Service "${prop}" is accessed without declaring "${prop}" in inject. Add "${prop}" to inject, or read it optionally via ctx.get('${prop}').`,
      })
    }

    function checkServiceRead(node, prop, allowed) {
      if (!prop || CORDIS_CTX_BUILTINS.has(prop) || prop.startsWith('_')) return
      if (!allowed.has(prop)) {
        reportMissingService(node, prop, allowed)
        return
      }
      const nestedKnown = KNOWN_NESTED_SERVICES[prop]
      if (!nestedKnown) return
      const parent = node.parent?.type === 'ChainExpression' ? node.parent.parent : node.parent
      if (parent?.type === 'MemberExpression' && !parent.computed && unwrapChain(parent.object) === node) {
        const subProp = propName(parent.property)
        if (subProp && nestedKnown.has(subProp) && !allowed.has(`${prop}.${subProp}`) && !allowed.has(`${prop}:${subProp}`)) {
          context.report({
            node: parent,
            message: `Nested service "${prop}:${subProp}" is accessed without declaring "${prop}:${subProp}" (or "${prop}.${subProp}") in inject.`,
          })
        }
      }
    }

    function enterFunction(fnNode) {
      const map = new Map()
      const bound = fnBindings.get(fnNode)
      if (bound) {
        map.set(bound.varName, bound.allowed)
      }
      for (const param of fnNode.params ?? []) {
        if (param.type === 'Identifier') {
          if (bound && param.name === bound.varName) continue
          if (serverMode && param.name === 'ctx') {
            const base = ensureServerBaseInject()
            if (base) map.set('ctx', base)
          } else if (lookupAllowed(param.name)) {
            map.set(param.name, null)
          }
        }
      }
      scopeStack.push(map)
    }

    function exitFunction() {
      scopeStack.pop()
    }

    return {
      Program(program) {
        if (!serverMode) return
        for (const stmt of program.body) {
          if (stmt.type !== 'ExportNamedDeclaration') continue
          const decl = stmt.declaration
          if (decl?.type === 'VariableDeclaration') {
            for (const d of decl.declarations) {
              if (d.id?.type === 'Identifier' && d.id.name === 'inject') {
                topServerInject = parseInjectNode(d.init)
              }
              if (d.id?.type === 'Identifier' && d.id.name === 'apply' && SKIP_NESTED_FUNCTIONS.has(d.init?.type)) {
                hasTopServerApply = true
              }
            }
          } else if (decl?.type === 'FunctionDeclaration' && decl.id?.name === 'apply') {
            hasTopServerApply = true
          }
        }
        if (hasTopServerApply && topServerInject === null) {
          topServerInject = new Set()
        }
        for (const stmt of program.body) {
          if (stmt.type !== 'ExportNamedDeclaration') continue
          const decl = stmt.declaration
          if (decl?.type === 'FunctionDeclaration' && decl.id?.name === 'apply') {
            const first = decl.params?.[0]
            if (first?.type === 'Identifier') {
              fnBindings.set(decl, { varName: first.name, allowed: topServerInject })
            }
          } else if (decl?.type === 'VariableDeclaration') {
            for (const d of decl.declarations) {
              if (d.id?.type === 'Identifier' && d.id.name === 'apply' && SKIP_NESTED_FUNCTIONS.has(d.init?.type)) {
                const first = d.init.params?.[0]
                if (first?.type === 'Identifier') {
                  fnBindings.set(d.init, { varName: first.name, allowed: topServerInject })
                }
              }
            }
          }
        }
      },
      ObjectExpression(node) {
        if (!clientMode) return
        const applyProp = findObjectProperty(node, 'apply')
        if (!applyProp || !SKIP_NESTED_FUNCTIONS.has(applyProp.value?.type)) return
        const injectProp = findObjectProperty(node, 'inject')
        const isPluginObject = Boolean(injectProp)
          || node.parent?.type === 'ReturnStatement'
          || node.parent?.type === 'ExportDefaultDeclaration'
        if (!isPluginObject) return
        const allowed = injectProp ? parseInjectNode(injectProp.value) : new Set()
        clientPluginInject = allowed
        const firstParam = applyProp.value.params?.[0]
        if (firstParam?.type === 'Identifier') {
          fnBindings.set(applyProp.value, { varName: firstParam.name, allowed })
        }
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const isUseSessionStatusCall = clientMode && (
          (callee?.type === 'Identifier' && callee.name === 'useSessionStatus')
          || (callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'useSessionStatus')
        )
        if (isUseSessionStatusCall) {
          const firstArg = node.arguments?.[0]
          const invalidSelector = !firstArg
            || firstArg.type === 'Literal'
            || firstArg.type === 'TemplateLiteral'
            || (firstArg.type === 'Identifier' && /(?:sessionId|sid|^id)$/i.test(firstArg.name))
          if (invalidSelector) {
            context.report({
              node,
              message: 'useSessionStatus(selector, isEqual?) requires a selector function over the status Map, not a sessionId or empty call.',
            })
          }
        }
        if (
          clientMode
          && callee?.type === 'Identifier'
          && callee.name === 'useSessionStatus'
          && clientPluginInject !== null
          && !clientPluginInject.has('uiSession:sessionStatus')
          && !clientPluginInject.has('uiSession.sessionStatus')
          && !isGuardedSessionStatusCall(node, context.sourceCode)
        ) {
          context.report({
            node,
            message: 'Calling useSessionStatus requires declaring "uiSession:sessionStatus" in plugin inject (or guarding with typeof useSessionStatus === "function").',
          })
        }

        if (callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'inject') {
          const depsArg = node.arguments?.[0]
          const cbArg = node.arguments?.[1]
          if (
            depsArg
            && (depsArg.type === 'ArrayExpression' || depsArg.type === 'ObjectExpression')
            && cbArg
            && SKIP_NESTED_FUNCTIONS.has(cbArg.type)
          ) {
            const receiver = unwrapChain(callee.object)
            let parentAllowed = null
            if (receiver?.type === 'Identifier') {
              parentAllowed = lookupAllowed(receiver.name)
            } else if (
              serverMode
              && receiver?.type === 'MemberExpression'
              && !receiver.computed
              && receiver.object?.type === 'ThisExpression'
              && propName(receiver.property) === 'ctx'
            ) {
              parentAllowed = ensureServerBaseInject()
            }
            const merged = new Set(parentAllowed ?? [])
            for (const dep of parseInjectNode(depsArg)) merged.add(dep)
            const firstParam = cbArg.params?.[0]
            if (firstParam?.type === 'Identifier') {
              fnBindings.set(cbArg, { varName: firstParam.name, allowed: merged })
            }
          }
        }
      },
      FunctionDeclaration: enterFunction,
      'FunctionDeclaration:exit': exitFunction,
      FunctionExpression: enterFunction,
      'FunctionExpression:exit': exitFunction,
      ArrowFunctionExpression: enterFunction,
      'ArrowFunctionExpression:exit': exitFunction,
      VariableDeclarator(node) {
        if (node.id?.type === 'Identifier') {
          if (lookupAllowed(node.id.name)) {
            currentScope().set(node.id.name, null)
          }
          return
        }
        if (node.id?.type === 'ObjectPattern' && node.init) {
          const init = unwrapChain(node.init)
          let allowed = null
          if (init?.type === 'Identifier') {
            allowed = lookupAllowed(init.name)
          } else if (
            serverMode
            && init?.type === 'MemberExpression'
            && !init.computed
            && init.object?.type === 'ThisExpression'
            && propName(init.property) === 'ctx'
          ) {
            allowed = ensureServerBaseInject()
          }
          if (!allowed) return
          for (const prop of node.id.properties) {
            if (prop.type === 'Property' && !prop.computed) {
              checkServiceRead(prop, propName(prop.key), allowed)
            }
          }
        }
      },
      MemberExpression(node) {
        if (node.computed) return
        if (node.parent?.type === 'AssignmentExpression' && node.parent.left === node) return
        if (node.parent?.type === 'UpdateExpression' && node.parent.argument === node) return
        const obj = unwrapChain(node.object)
        let allowed = null
        if (obj?.type === 'Identifier') {
          allowed = lookupAllowed(obj.name)
        } else if (
          serverMode
          && obj?.type === 'MemberExpression'
          && !obj.computed
          && obj.object?.type === 'ThisExpression'
          && propName(obj.property) === 'ctx'
        ) {
          allowed = ensureServerBaseInject()
        }
        if (!allowed) return
        checkServiceRead(node, propName(node.property), allowed)
      },
    }
  },
}

function isRequirePrimitives(node) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'LogicalExpression' && (expr.operator === '??' || expr.operator === '||')) {
    return isRequirePrimitives(expr.left)
  }
  if (expr.type !== 'CallExpression') return false
  const callee = unwrapChain(expr.callee)
  return callee?.type === 'Identifier'
    && callee.name === 'require'
    && expr.arguments?.[0]?.type === 'Literal'
    && expr.arguments[0].value === PRIMITIVES_MODULE
}

const validUiPrimitives = {
  meta: {
    type: 'problem',
    docs: { description: 'Verify @deepseek-ai/dsh-client-ui-primitives exports, prop contracts, test stubs, and forbid regressing to bare <select>/<details>.' },
  },
  create(context) {
    const rel = getRelPath(context)
    const clientMode = isClientFile(rel)
    const testMode = isTestFile(rel)
    if (!clientMode && !testMode) return {}

    const primitiveNamespaceVars = new Set()
    const primitiveBindings = new Map()
    const testObjVars = new Map()

    function checkExportName(node, name, forTest = false) {
      if (!name || PRIMITIVE_META_PROPS.has(name)) return
      if (DSH_PRIMITIVES_EXPORTS.has(name)) return
      context.report({
        node,
        message: forTest
          ? `Test stub defines nonexistent ${PRIMITIVES_MODULE} export "${name}". Only stub real DSH 0.2.3 exports listed in scripts/dsh-primitives-exports.mjs.`
          : `Unknown ${PRIMITIVES_MODULE} export "${name}". Verify against DSH 0.2.3 ui-primitives (scripts/dsh-primitives-exports.mjs).`,
      })
    }

    function recordPattern(pattern) {
      if (!pattern || pattern.type !== 'ObjectPattern') return
      for (const prop of pattern.properties) {
        if (prop.type !== 'Property' || prop.computed) continue
        const imported = propName(prop.key)
        checkExportName(prop.key, imported, false)
        const local = prop.value?.type === 'Identifier'
          ? prop.value.name
          : (prop.value?.type === 'AssignmentPattern' && prop.value.left?.type === 'Identifier' ? prop.value.left.name : null)
        if (imported && local) primitiveBindings.set(local, imported)
      }
    }

    function resolveCanonicalPrimitive(compNode) {
      const comp = unwrapChain(compNode)
      if (!comp) return null
      if (comp.type === 'Identifier') return primitiveBindings.get(comp.name) ?? null
      if (
        comp.type === 'MemberExpression'
        && !comp.computed
        && comp.object?.type === 'Identifier'
        && primitiveNamespaceVars.has(comp.object.name)
      ) {
        return propName(comp.property)
      }
      return null
    }

    return {
      ImportDeclaration(node) {
        if (!clientMode || node.source?.value !== PRIMITIVES_MODULE) return
        for (const spec of node.specifiers ?? []) {
          if (spec.type === 'ImportSpecifier') {
            const imported = propName(spec.imported)
            checkExportName(spec.imported, imported, false)
            if (imported && spec.local?.name) primitiveBindings.set(spec.local.name, imported)
          } else if (spec.type === 'ImportNamespaceSpecifier' && spec.local?.name) {
            primitiveNamespaceVars.add(spec.local.name)
          }
        }
      },
      VariableDeclarator(node) {
        if (testMode) {
          if (node.id?.type === 'Identifier' && node.init?.type === 'ObjectExpression') {
            testObjVars.set(node.id.name, node.init)
          }
          return
        }
        if (!clientMode || !node.init) return
        if (isRequirePrimitives(node.init)) {
          if (node.id?.type === 'Identifier') primitiveNamespaceVars.add(node.id.name)
          else if (node.id?.type === 'ObjectPattern') recordPattern(node.id)
          return
        }
        const init = unwrapChain(node.init)
        if (node.id?.type === 'ObjectPattern' && init?.type === 'Identifier' && primitiveNamespaceVars.has(init.name)) {
          recordPattern(node.id)
          return
        }
        if (
          node.id?.type === 'Identifier'
          && init?.type === 'MemberExpression'
          && !init.computed
          && init.object?.type === 'Identifier'
          && primitiveNamespaceVars.has(init.object.name)
        ) {
          const imported = propName(init.property)
          if (imported) primitiveBindings.set(node.id.name, imported)
        }
      },
      AssignmentExpression(node) {
        if (!clientMode) return
        if (node.left?.type === 'Identifier' && isRequirePrimitives(node.right)) {
          primitiveNamespaceVars.add(node.left.name)
        }
      },
      MemberExpression(node) {
        if (!clientMode || node.computed) return
        if (node.object?.type === 'Identifier' && primitiveNamespaceVars.has(node.object.name)) {
          checkExportName(node.property, propName(node.property), false)
        }
      },
      Property(node) {
        if (!testMode || node.computed) return
        if (propName(node.key) !== PRIMITIVES_MODULE) return
        const target = node.value?.type === 'ObjectExpression'
          ? node.value
          : (node.value?.type === 'Identifier' ? testObjVars.get(node.value.name) : null)
        if (!target || target.type !== 'ObjectExpression') return
        for (const prop of target.properties) {
          if (prop.type === 'Property' && !prop.computed) {
            checkExportName(prop.key, propName(prop.key), true)
          }
        }
      },
      CallExpression(node) {
        if (!clientMode || !isCreateElementCall(node)) return
        const firstArg = unwrapChain(node.arguments?.[0])
        if (firstArg?.type === 'Literal' && firstArg.value === 'select') {
          context.report({
            node,
            message: 'Do not render raw HTML <select> in DSH plugins. Use Menu (with portal: true) + Button + IconChevronDownOutlineRegular from @deepseek-ai/dsh-client-ui-primitives.',
          })
          return
        }
        if (firstArg?.type === 'Literal' && firstArg.value === 'details') {
          context.report({
            node,
            message: 'Do not render raw HTML <details> in DSH plugins. Use DisclosureRow from @deepseek-ai/dsh-client-ui-primitives.',
          })
          return
        }
        const canonical = resolveCanonicalPrimitive(firstArg)
        if (!canonical) return
        const propsArg = node.arguments?.[1]
        if (!propsArg || propsArg.type !== 'ObjectExpression') return
        const hasSpread = propsArg.properties.some(p => p.type === 'SpreadElement')

        if (canonical === 'Menu' && !hasSpread) {
          const portalProp = findObjectProperty(propsArg, 'portal')
          if (portalProp?.value?.type !== 'Literal' || portalProp.value.value !== true) {
            context.report({
              node: propsArg,
              message: 'DSH Menu must pass portal: true so overflow:hidden containers do not clip the popup.',
            })
          }
        } else if (canonical === 'Tooltip') {
          const contentProp = findObjectProperty(propsArg, 'content')
          if (contentProp) {
            context.report({
              node: contentProp,
              message: 'DSH Tooltip uses "label", not "content".',
            })
          }
          if (!hasSpread) {
            const portalProp = findObjectProperty(propsArg, 'portal')
            if (portalProp?.value?.type !== 'Literal' || portalProp.value.value !== true) {
              context.report({
                node: propsArg,
                message: 'DSH Tooltip must pass portal: true so overflow:hidden containers do not clip tooltips.',
              })
            }
          }
        } else if (canonical === 'Toast' && !hasSpread) {
          if (!findObjectProperty(propsArg, 'onDone')) {
            context.report({
              node: propsArg,
              message: 'DSH Toast must pass an "onDone" callback to unmount when dismissed.',
            })
          }
        } else if (canonical === 'MarkdownText' && !hasSpread) {
          if (!findObjectProperty(propsArg, 'text')) {
            context.report({
              node: propsArg,
              message: 'DSH MarkdownText expects a "text" prop, not children.',
            })
          }
          if (!findObjectProperty(propsArg, 'labels')) {
            context.report({
              node: propsArg,
              message: 'DSH MarkdownText requires a "labels" prop ({ code: { copyLabel, copiedLabel, toolbarLabels }, footnotes }); omitting it crashes on fenced code blocks.',
            })
          }
        } else if (canonical === 'Checkbox') {
          const onChangeProp = findObjectProperty(propsArg, 'onChange')
          if (onChangeProp && /target\.checked\b/.test(context.sourceCode.getText(onChangeProp.value))) {
            context.report({
              node: onChangeProp,
              message: 'DSH Checkbox onChange receives a boolean (checked => ...), not a DOM event with event.target.checked.',
            })
          }
        } else if (canonical === 'Input') {
          const forbiddenInputIconProps = ['prefix', 'suffix', 'leftIcon', 'rightIcon', 'startIcon', 'endIcon', 'leadingIcon', 'trailingIcon']
          for (const badProp of forbiddenInputIconProps) {
            const hit = findObjectProperty(propsArg, badProp)
            if (hit) {
              context.report({
                node: hit,
                message: `DSH Input has no "${badProp}" prop. Pass a leading icon node via "icon" (e.g. icon: h(IconSearchOutlineRegular, { size: 14 })).`,
              })
            }
          }
        } else if (canonical === 'Modal') {
          if (!hasSpread) {
            const headlessTrue = findObjectProperty(propsArg, 'headless')?.value?.type === 'Literal'
              && findObjectProperty(propsArg, 'headless').value.value === true
            if (!headlessTrue && !findObjectProperty(propsArg, 'closeLabel')) {
              context.report({
                node: propsArg,
                message: 'DSH Modal requires a localized "closeLabel" prop unless headless: true.',
              })
            }
          }
          const checkModalSubtree = subtree => {
            if (!subtree || typeof subtree !== 'object') return
            if (Array.isArray(subtree)) {
              for (const item of subtree) checkModalSubtree(item)
              return
            }
            if (typeof subtree.type !== 'string') return
            if (subtree.type === 'CallExpression' && isCreateElementCall(subtree)) {
              const childFirst = unwrapChain(subtree.arguments?.[0])
              const childCanonical = resolveCanonicalPrimitive(childFirst)
              if (childCanonical === 'Menu') return
              const isControl =
                (childFirst?.type === 'Literal' && (childFirst.value === 'input' || childFirst.value === 'textarea' || childFirst.value === 'button'))
                || childCanonical === 'Input'
                || childCanonical === 'Button'
              if (isControl && subtree.arguments?.[1]?.type === 'ObjectExpression') {
                const autoFocusProp = findObjectProperty(subtree.arguments[1], 'autoFocus')
                if (autoFocusProp) {
                  const val = autoFocusProp.value
                  const isExplicitOff = (val?.type === 'Literal' && val.value === false)
                    || (val?.type === 'Identifier' && val.name === 'undefined')
                  if (!isExplicitOff) {
                    context.report({
                      node: autoFocusProp,
                      message: 'Do not use React autoFocus inside DSH Modal (it runs before useModalLayer captures return focus). Use \'data-modal-autofocus\': true instead.',
                    })
                  }
                }
              }
            }
            for (const [key, value] of Object.entries(subtree)) {
              if (key === 'parent' || key === 'loc' || key === 'range' || key === 'tokens' || key === 'comments') continue
              if (value && typeof value === 'object') checkModalSubtree(value)
            }
          }
          for (const arg of node.arguments.slice(1)) checkModalSubtree(arg)
        } else if (canonical === 'SettingsValueField' || canonical === 'SettingsSecretField') {
          const valueProp = findObjectProperty(propsArg, 'value')
          if (valueProp && !findObjectProperty(propsArg, 'text')) {
            context.report({
              node: valueProp,
              message: `DSH ${canonical} uses "text" instead of "value".`,
            })
          }
          const onChangeProp = findObjectProperty(propsArg, 'onChange')
          if (onChangeProp && !findObjectProperty(propsArg, 'onEdit')) {
            context.report({
              node: onChangeProp,
              message: `DSH ${canonical} uses "onEdit" instead of "onChange".`,
            })
          }
        } else if (canonical === 'SegmentedTabs' && !hasSpread) {
          if (!findObjectProperty(propsArg, 'label')) {
            context.report({
              node: propsArg,
              message: 'DSH SegmentedTabs requires an accessible "label" prop.',
            })
          }
        } else if (canonical === 'ImageLightbox' && !hasSpread) {
          if (!findObjectProperty(propsArg, 'labels')) {
            context.report({
              node: propsArg,
              message: 'DSH ImageLightbox requires a "labels" prop ({ dialog, close }); omitting it throws at runtime.',
            })
          }
          const openProp = findObjectProperty(propsArg, 'open')
          if (openProp) {
            context.report({
              node: openProp,
              message: 'DSH ImageLightbox has no "open" prop; mount it conditionally instead.',
            })
          }
        } else if (canonical === 'HoverCard') {
          if (node.arguments.length > 2) {
            context.report({
              node: node.arguments[2],
              message: 'DSH HoverCard does not accept positional children; pass the hover target via the "anchor" prop.',
            })
          }
          const childrenProp = findObjectProperty(propsArg, 'children')
          if (childrenProp) {
            context.report({
              node: childrenProp,
              message: 'DSH HoverCard does not accept a "children" prop; pass the hover target via the "anchor" prop.',
            })
          }
          const sideProp = findObjectProperty(propsArg, 'side')
          if (sideProp) {
            const sideVal = sideProp.value?.type === 'Literal' ? sideProp.value.value : null
            if (sideVal !== 'end' && sideVal !== 'start') {
              context.report({
                node: sideProp,
                message: 'DSH HoverCard "side" must be "end" or "start".',
              })
            }
          }
          const surfaceProp = findObjectProperty(propsArg, 'surface')
          if (surfaceProp) {
            const surfaceVal = surfaceProp.value?.type === 'Literal' ? surfaceProp.value.value : null
            if (surfaceVal !== 'dark' && surfaceVal !== 'theme') {
              context.report({
                node: surfaceProp,
                message: 'DSH HoverCard "surface" must be "dark" or "theme".',
              })
            }
          }
          const titleProp = findObjectProperty(propsArg, 'title')
          if (titleProp) {
            context.report({
              node: titleProp,
              message: 'DSH HoverCard has no "title" prop and must not stack a native HTML title tooltip.',
            })
          }
          const anchorProp = findObjectProperty(propsArg, 'anchor')
          if (!hasSpread && !anchorProp) {
            context.report({
              node: propsArg,
              message: 'DSH HoverCard requires an "anchor" prop.',
            })
          }
          if (!hasSpread && !findObjectProperty(propsArg, 'content')) {
            context.report({
              node: propsArg,
              message: 'DSH HoverCard requires a "content" prop.',
            })
          }
          if (anchorProp) {
            const anchorExpr = definedValue(context.sourceCode, unwrapChain(anchorProp.value))
            if (anchorExpr?.type === 'CallExpression' && isCreateElementCall(anchorExpr)) {
              const anchorProps = anchorExpr.arguments?.[1]
              if (anchorProps?.type === 'ObjectExpression') {
                const anchorTitle = findObjectProperty(anchorProps, 'title')
                if (anchorTitle) {
                  const v = anchorTitle.value
                  const isSuppressed = (v?.type === 'Identifier' && v.name === 'undefined')
                    || (v?.type === 'Literal' && (v.value === null || v.value === ''))
                    || (v?.type === 'ConditionalExpression' && (
                      (v.consequent?.type === 'Identifier' && v.consequent.name === 'undefined')
                      || (v.alternate?.type === 'Identifier' && v.alternate.name === 'undefined')
                    ))
                  if (!isSuppressed) {
                    context.report({
                      node: anchorTitle,
                      message: 'Do not stack a native HTML "title" attribute on a HoverCard anchor; it collides with the portaled HoverCard preview.',
                    })
                  }
                }
              }
            }
          }
        }
      },
    }
  },
}

const safeNonHttpsApis = {
  meta: {
    type: 'problem',
    docs: { description: 'Require non-HTTPS LAN fallbacks for navigator.clipboard.writeText() and crypto.randomUUID() in client plugins.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed) return
        const method = propName(callee.property)
        if (method !== 'writeText' && method !== 'randomUUID') return
        const scopeText = context.sourceCode.getText(enclosingFunction(node))

        if (method === 'writeText') {
          const obj = unwrapChain(callee.object)
          const isNavigatorClipboard = obj?.type === 'MemberExpression'
            && !obj.computed
            && propName(obj.property) === 'clipboard'
            && unwrapChain(obj.object)?.type === 'Identifier'
            && unwrapChain(obj.object).name === 'navigator'
          if (isNavigatorClipboard && !/\bwriteClipboard\b|\bexecCommand\b/.test(scopeText)) {
            context.report({
              node,
              message: 'navigator.clipboard.writeText() fails on non-HTTPS LAN pages. Prefer writeClipboard from @deepseek-ai/dsh-client-ui-primitives or include a document.execCommand("copy") fallback in the same helper.',
            })
          }
          return
        }

        if (method === 'randomUUID' && !node.optional) {
          const obj = unwrapChain(callee.object)
          const isCrypto = (obj?.type === 'Identifier' && obj.name === 'crypto')
            || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'crypto')
          const guarded = /typeof\s+(?:(?:globalThis|window)\.)?crypto(?:\?\.|\.)randomUUID\s*===\s*['"]function['"]|crypto\?\.randomUUID\?\.|crypto\.randomUUID\?\./.test(scopeText)
          if (isCrypto && !guarded) {
            context.report({
              node,
              message: 'crypto.randomUUID() throws on non-HTTPS LAN pages. Guard with typeof crypto?.randomUUID === "function" and provide a crypto.getRandomValues() fallback.',
            })
          }
        }
      },
    }
  },
}

const requireImeGuard = {
  meta: {
    type: 'problem',
    docs: { description: 'Require Enter/Escape onKeyDown handlers on text inputs to guard IME composition (isComposing / keyCode === 229).' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}


    function isTextInputElement(node) {
      if (isCreateElementCall(node)) {
        const tag = unwrapChain(node.arguments?.[0])
        if (tag?.type === 'Literal' && (tag.value === 'input' || tag.value === 'textarea')) {
          return node.arguments?.[1]
        }
        if (tag?.type === 'Identifier' && tag.name === 'Input') {
          return node.arguments?.[1]
        }
        if (tag?.type === 'MemberExpression' && !tag.computed && propName(tag.property) === 'Input') {
          return node.arguments?.[1]
        }
        return null
      }
      const callee = unwrapChain(node.callee)
      if (callee?.type === 'Identifier' && callee.name === 'renderInput') {
        return node.arguments?.[0]
      }
      return null
    }

    function checkHandler(prop, fnNode) {
      if (!fnNode || !SKIP_NESTED_FUNCTIONS.has(fnNode.type)) return
      const text = context.sourceCode.getText(fnNode)
      if (/\.key\s*===\s*['"](?:Enter|Escape)['"]/.test(text) && !/isComposing|isImeComposing|\b229\b/i.test(text)) {
        context.report({
          node: prop,
          message: 'Text input onKeyDown handling Enter/Escape must guard IME composition (event.isComposing || event.nativeEvent?.isComposing || event.keyCode === 229) to prevent premature submit/clear during CJK input.',
        })
      }
    }

    return {
      CallExpression(node) {
        const propsArg = isTextInputElement(node)
        if (!propsArg || propsArg.type !== 'ObjectExpression') return
        const onKeyDown = findObjectProperty(propsArg, 'onKeyDown')
        if (!onKeyDown) return
        checkHandler(onKeyDown, definedValue(context.sourceCode, onKeyDown.value))
      },
    }
  },
}

const requireHoverMediaGuard = {
  meta: {
    type: 'problem',
    docs: { description: 'Require :hover rules in client CSS to be wrapped in @media (hover: hover).' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const HOVER_MEDIA_RE = /@media\b[^{]*\(\s*hover\s*:\s*hover\s*\)/i

    function findUnguardedHover(css) {
      const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '')
      const stack = []
      let buf = ''
      let quote = ''
      for (let i = 0; i < cleaned.length; i++) {
        const ch = cleaned[i]
        if (quote) {
          if (ch === '\\') { i++; continue }
          if (ch === quote) quote = ''
          continue
        }
        if (ch === '"' || ch === "'") { quote = ch; continue }
        if (ch === '{') {
          const header = buf.trim()
          const inHoverMedia = stack.some(entry => entry.hoverMedia)
          const isHoverMedia = HOVER_MEDIA_RE.test(header)
          if (header && !header.startsWith('@') && !inHoverMedia && /:hover\b/.test(header)) {
            return header.slice(0, 80)
          }
          stack.push({ hoverMedia: isHoverMedia })
          buf = ''
        } else if (ch === '}') {
          stack.pop()
          buf = ''
        } else if (ch === ';') {
          buf = ''
        } else {
          buf += ch
        }
      }
      return null
    }

    function check(node) {
      const text = getStringContent(node)
      if (!text || !text.includes(':hover') || !text.includes('{')) return
      const selector = findUnguardedHover(text)
      if (selector) {
        context.report({
          node,
          message: `CSS rule "${selector}" uses :hover outside @media (hover: hover), causing sticky hover states on touch devices.`,
        })
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const validDswTokens = {
  meta: {
    type: 'problem',
    docs: { description: 'Reject references to undefined --dsw-* theme tokens in client code.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const TOKEN_RE = /var\(\s*(--dsw-[a-z0-9-]+)\b/g
    const CSS_BLOCK_RE = /\{([^{}]+)\}/g
    const DECL_RE = /(?:^|[;\s])(--[a-z][a-z0-9-]*)\s*:\s*([^;{}]+)/gi
    const BUTTON_PRIMARY_TOKEN_RE = /^--dsw-alias-(?:button-primary-(?:fill|hover)|label-primary-foreground)$/
    const LOCAL_VAR_REF_RE = /var\(\s*(--(?!dsw-|dsh-|ds-)[a-z][a-z0-9-]*)\b/i
    const ERROR_FILL_RE = /(?:background(?:-color)?|--dsw-alias-button-primary-fill)\s*:\s*[^;{}]*--dsw-alias-state-error-primary\b/
    const PRIMARY_FG_COLOR_RE = /(?:^|[;\s])color\s*:\s*var\(\s*--dsw-alias-label-primary-foreground\b/
    const PRIMARY_FG_OVERRIDE_RE = /--dsw-alias-label-primary-foreground\s*:\s*var\(\s*--dsw-alias-label-on-color\b/

    function check(node) {
      const text = getStringContent(node)
      if (!text || !text.includes('--dsw-')) return
      TOKEN_RE.lastIndex = 0
      let match
      while ((match = TOKEN_RE.exec(text)) !== null) {
        const token = match[1]
        if (!DSH_THEME_TOKENS.has(token)) {
          context.report({
            node,
            message: `Unknown host theme token "${token}". Use a token defined in @deepseek-ai/dsh-client-ui-theme (scripts/dsh-theme-tokens.mjs).`,
          })
          return
        }
        if (token === '--dsw-alias-bg-module-platform') {
          const prefix = text.slice(Math.max(0, match.index - 80), match.index)
          const isHostFallback = /var\(\s*--dsw-alias-(?!bg-module-platform)[a-z0-9-]+\s*,\s*$/.test(prefix)
          if (!isHostFallback) {
            context.report({
              node,
              message: 'Do not use --dsw-alias-bg-module-platform directly (it is lighter than --dsw-alias-card-fill in dark mode and inverts inset surfaces). Use --dsw-alias-card-fill or --dsw-alias-bg-layer-1 (optionally keeping --dsw-alias-bg-module-platform only as a var() fallback).',
            })
            return
          }
        }
      }
      if (text.includes('{')) {
        CSS_BLOCK_RE.lastIndex = 0
        let block
        while ((block = CSS_BLOCK_RE.exec(text)) !== null) {
          const body = block[1]
          DECL_RE.lastIndex = 0
          let decl
          while ((decl = DECL_RE.exec(body)) !== null) {
            const prop = decl[1]
            const val = decl[2]
            if (new RegExp(`var\\(\\s*${prop}(?=[\\s,)])`).test(val)) {
              context.report({
                node,
                message: `CSS custom property "${prop}" references itself (dependency cycle makes it guaranteed-invalid).`,
              })
              return
            }
            if (BUTTON_PRIMARY_TOKEN_RE.test(prop)) {
              const localRef = val.match(LOCAL_VAR_REF_RE)
              if (localRef) {
                context.report({
                  node,
                  message: `Host Button override "${prop}" must reference host --dsw-* tokens directly, not scoped "${localRef[1]}" (portaled Modals render outside page scopes).`,
                })
                return
              }
            }
          }
          if (!ERROR_FILL_RE.test(body)) continue
          const setsPrimaryFill = /--dsw-alias-button-primary-fill\s*:/.test(body)
          if (PRIMARY_FG_COLOR_RE.test(body) || (setsPrimaryFill && !PRIMARY_FG_OVERRIDE_RE.test(body))) {
            context.report({
              node,
              message: 'Danger/error filled controls must pair with --dsw-alias-label-on-color (and override --dsw-alias-label-primary-foreground: var(--dsw-alias-label-on-color) on Button primary overrides); --dsw-alias-label-primary-foreground turns near-black in dark mode.',
            })
            return
          }
        }
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const no100vhMobile = {
  meta: {
    type: 'problem',
    docs: { description: 'Prefer dvh over 100vh in client CSS stylesheets to prevent mobile browser toolbar clipping.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const VH_RE = /\b100vh\b/i

    function check(node) {
      const text = getStringContent(node)
      if (!text || !text.includes('{') || !text.includes('}') || !VH_RE.test(text)) return
      context.report({
        node,
        message: 'Avoid bare 100vh in client stylesheets; use 100dvh so mobile browser address bars do not clip overlays or drawers.',
      })
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const noFocusOutlineNone = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid removing :focus-visible outlines without providing a visible focus replacement.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const BLOCK_RE = /([^{};@][^{}]*?)\{([^{}]+)\}/g
    const OUTLINE_NONE = /(?:^|[;\s])outline\s*:\s*(?:none|0(?:px)?)(?=\s*(?:;|!|$))/i
    const REPLACEMENT_RING = /(?:^|[;\s])(?:box-shadow|border(?:-color)?)\s*:/i

    function check(node) {
      const text = getStringContent(node)
      if (!text || !text.includes(':focus-visible') || !text.includes('outline')) return
      BLOCK_RE.lastIndex = 0
      let match
      while ((match = BLOCK_RE.exec(text)) !== null) {
        const selector = match[1].trim()
        const body = match[2]
        if (!selector || selector.startsWith('@') || !selector.includes(':focus-visible')) continue
        if (OUTLINE_NONE.test(body) && !REPLACEMENT_RING.test(body)) {
          context.report({
            node,
            message: `CSS rule "${selector.slice(0, 60)}" removes :focus-visible outline without a visible box-shadow or border-color focus ring.`,
          })
          return
        }
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const SESSION_DIRECT_EVENTS = new Set(['session/created', 'session/disposed', 'session/event'])
const AGENT_OBJECT_EVENTS = new Set(['agent/created', 'agent/disposed', 'agent/status', 'agent/error', 'agent/inbox/inserted'])

const validHostEventHandlers = {
  meta: {
    type: 'problem',
    docs: { description: 'Verify DSH host session/* and agent/* event listener parameter signatures.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isPackageFile(rel) || isTestFile(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed) return
        const method = propName(callee.property)
        if (method !== 'on' && method !== 'once') return
        const eventArg = node.arguments?.[0]
        if (eventArg?.type !== 'Literal' || typeof eventArg.value !== 'string') return
        const eventName = eventArg.value
        const handler = definedValue(context.sourceCode, node.arguments?.[1])
        if (!handler || !SKIP_NESTED_FUNCTIONS.has(handler.type)) return

        if (SESSION_DIRECT_EVENTS.has(eventName)) {
          const firstParam = handler.params?.[0]
          if (firstParam?.type === 'ObjectPattern') {
            const expected = eventName === 'session/event' ? '(session, event)' : '(session)'
            context.report({
              node: firstParam,
              message: `DSH emits "${eventName}" with ${expected} directly, not an object payload ({ session }). Accept ${expected} => ... instead.`,
            })
          }
          return
        }

        if (AGENT_OBJECT_EVENTS.has(eventName)) {
          if ((handler.params?.length ?? 0) >= 2) {
            context.report({
              node: handler.params[1],
              message: `DSH emits "${eventName}" with a single object payload ({ agent, ... }), not positional arguments. Destructure the first parameter instead.`,
            })
          }
        }
      },
    }
  },
}

const safeModalCss = {
  meta: {
    type: 'problem',
    docs: { description: 'Preserve DSH Modal native bottom padding and viewport sizing contracts in client CSS.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const modalClasses = new Set()
    const modalVars = new Set(['Modal'])
    const styleNodes = []
    const MAX_WIDTH_MEDIA_RE = /@media\b[^{]*max-width\s*:/i
    const BARE_SAFE_AREA_PAD_BOTTOM_RE = /(?:^|[;\s])padding-bottom\s*:\s*env\(\s*safe-area-inset-bottom(?:\s*,[^)]*)?\)\s*(?:!important)?\s*(?:;|$)/i
    const VIEWPORT_CALC_MAX_HEIGHT_RE = /(?:^|[;\s])max-height\s*:\s*calc\([^;{}]*100d?vh[^;{}]*\)/i
    const VIEWPORT_CALC_WIDTH_RE = /(?:^|[;\s])(?:max-)?width\s*:\s*[^;{}]*calc\([^;{}]*100vw[^;{}]*\)/i

    function recordClassTokens(node) {
      if (!node) return
      const text = getStringContent(node)
      if (text) {
        for (const tok of text.split(/\s+/)) {
          if (/^[A-Za-z_-][A-Za-z0-9_-]*$/.test(tok)) modalClasses.add(tok)
        }
        return
      }
      if (node.type === 'ConditionalExpression') {
        recordClassTokens(node.consequent)
        recordClassTokens(node.alternate)
      } else if (node.type === 'BinaryExpression' && node.operator === '+') {
        recordClassTokens(node.left)
        recordClassTokens(node.right)
      }
    }

    function targetsModalDialog(selectorText) {
      for (const rawPart of selectorText.split(',')) {
        const part = rawPart.trim()
        if (!part || part.includes(':has(') || part.includes('[role="presentation"]') || part.includes('[role=presentation]')) {
          continue
        }
        const stripped = part.replace(/:(?:is|where|not)\([^)]*\)/g, '')
        const segments = stripped.trim().split(/[\s>+~]+/).filter(Boolean)
        const subject = segments.at(-1) ?? ''
        if (!subject) continue
        if (/\[role=['"]?dialog['"]?\]/.test(subject)) return true
        for (const cls of modalClasses) {
          const re = new RegExp(`\\.${cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[.:\\[])`)
          if (re.test(subject)) return true
        }
      }
      return false
    }

    function checkStylesheet(node) {
      const css = getStringContent(node)
      if (!css || !css.includes('{')) return
      if (!css.includes('padding-bottom') && !css.includes('max-height') && !css.includes('100vw') && !css.includes(':has(')) return
      const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '')
      if (/\[role=['"]?presentation['"]?\]:has\(/i.test(cleaned)) {
        context.report({
          node,
          message: 'Avoid [role="presentation"]:has(...) selectors (page-wide Chromium invalidation). DSH 0.4.0-alpha.2 Modal includes native safe-area bottom padding; pass rootClassName for custom backdrop layout.',
        })
        return
      }
      const stack = []
      let buf = ''
      let quote = ''
      for (let i = 0; i < cleaned.length; i += 1) {
        const ch = cleaned[i]
        if (quote) {
          buf += ch
          if (ch === '\\' && i + 1 < cleaned.length) {
            i += 1
            buf += cleaned[i]
            continue
          }
          if (ch === quote) quote = ''
          continue
        }
        if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue }
        if (ch === '{') {
          const header = buf.trim()
          const isAt = header.startsWith('@')
          stack.push({
            header,
            isAt,
            isNarrowMedia: isAt && MAX_WIDTH_MEDIA_RE.test(header),
            bodyStart: i + 1,
          })
          buf = ''
        } else if (ch === '}') {
          const top = stack.pop()
          if (top && !top.isAt && targetsModalDialog(top.header)) {
            const body = cleaned.slice(top.bodyStart, i)
            const inNarrowMedia = stack.some(entry => entry.isNarrowMedia)
            if (BARE_SAFE_AREA_PAD_BOTTOM_RE.test(body)) {
              context.report({
                node,
                message: `Modal CSS rule "${top.header.slice(0, 60)}" overrides padding-bottom with env(safe-area-inset-bottom), zeroing DSH Modal's native 24px desktop bottom padding. DSH 0.4.0-alpha.2 Modal includes native safe-area padding; use rootClassName only when custom backdrop layout is needed.`,
              })
              return
            }
            if (!inNarrowMedia && VIEWPORT_CALC_MAX_HEIGHT_RE.test(body)) {
              context.report({
                node,
                message: `Modal CSS rule "${top.header.slice(0, 60)}" caps max-height with calc(100dvh - ...) instead of max-height: 100%. DSH Modal already pads its viewport backdrop; use max-height: 100%.`,
              })
              return
            }
            if (VIEWPORT_CALC_WIDTH_RE.test(body)) {
              context.report({
                node,
                message: `Modal CSS rule "${top.header.slice(0, 60)}" sizes width with calc(100vw - ...) instead of min(Xpx, 100%). DSH Modal already pads its backdrop by 24px on each side.`,
              })
              return
            }
          }
          buf = ''
        } else if (ch === ';' && stack.length === 0) {
          buf = ''
        } else {
          buf += ch
        }
      }
    }

    return {
      VariableDeclarator(node) {
        if (node.id?.type === 'Identifier' && node.init) {
          const init = unwrapChain(node.init)
          if (init?.type === 'MemberExpression' && !init.computed && propName(init.property) === 'Modal') {
            modalVars.add(node.id.name)
          }
        } else if (node.id?.type === 'ObjectPattern') {
          for (const prop of node.id.properties) {
            if (prop.type === 'Property' && !prop.computed && propName(prop.key) === 'Modal') {
              const local = prop.value?.type === 'Identifier'
                ? prop.value.name
                : (prop.value?.type === 'AssignmentPattern' && prop.value.left?.type === 'Identifier' ? prop.value.left.name : null)
              if (local) modalVars.add(local)
            }
          }
        }
      },
      CallExpression(node) {
        if (!isCreateElementCall(node)) return
        const comp = unwrapChain(node.arguments?.[0])
        const isModal =
          (comp?.type === 'Identifier' && modalVars.has(comp.name))
          || (comp?.type === 'MemberExpression' && !comp.computed && propName(comp.property) === 'Modal')
        if (!isModal) return
        const propsArg = node.arguments?.[1]
        if (!propsArg || propsArg.type !== 'ObjectExpression') return
        const classProp = findObjectProperty(propsArg, 'className')
        if (classProp) recordClassTokens(classProp.value)
      },
      TemplateLiteral(node) { styleNodes.push(node) },
      Literal(node) {
        if (typeof node.value === 'string') styleNodes.push(node)
      },
      'Program:exit'() {
        for (const node of styleNodes) checkStylesheet(node)
      },
    }
  },
}

const noImperativeStyleTag = {
  meta: {
    type: 'problem',
    docs: { description: 'Require static client CSS to register via meta().stylesheets instead of appending <style> tags to document.head.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel) || ALLOWED_IMPERATIVE_STYLE_FILES.has(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'createElement') return
        const firstArg = node.arguments?.[0]
        if (firstArg?.type === 'Literal' && typeof firstArg.value === 'string' && firstArg.value.toLowerCase() === 'style') {
          context.report({
            node,
            message: 'Do not create <style> elements imperatively inside apply(ctx); DSH DocumentStyles mounts ui-primitives CSS after bootClient(). Register CSS in window.__ModuleLoader__.load({ meta: () => ({ stylesheets: { ... } }) }) instead.',
          })
        }
      },
    }
  },
}

const SKILLS_QUERY_METHODS = new Set(['list', 'snapshot', 'get'])
const SKILL_INVOCATION_FLAGS = new Set(['userInvocable', 'modelInvocable'])

function isSkillsServiceExpr(node, skillVars) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'Identifier') return skillVars.has(expr.name)
  if (expr.type === 'MemberExpression' && !expr.computed && propName(expr.property) === 'skills') return true
  if (expr.type === 'LogicalExpression') {
    return isSkillsServiceExpr(expr.left, skillVars) || isSkillsServiceExpr(expr.right, skillVars)
  }
  if (expr.type === 'ConditionalExpression') {
    return isSkillsServiceExpr(expr.consequent, skillVars) || isSkillsServiceExpr(expr.alternate, skillVars)
  }
  if (expr.type === 'CallExpression') {
    const callee = unwrapChain(expr.callee)
    if (callee?.type === 'MemberExpression' && !callee.computed) {
      const m = propName(callee.property)
      if (m === 'get' && expr.arguments?.[0]?.type === 'Literal' && expr.arguments[0].value === 'skills') return true
      if (m === 'serviceFor' && expr.arguments?.[1]?.type === 'Literal' && expr.arguments[1].value === 'skills') return true
    }
  }
  return false
}

function objectExprHasScope(node, source, depth = 0) {
  if (!node || depth > 4) return false
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'Identifier') {
    const init = definedValue(source, expr)
    return init ? objectExprHasScope(init, source, depth + 1) : false
  }
  if (expr.type === 'ConditionalExpression') {
    return objectExprHasScope(expr.consequent, source, depth + 1)
      || objectExprHasScope(expr.alternate, source, depth + 1)
  }
  if (expr.type === 'LogicalExpression') {
    return objectExprHasScope(expr.left, source, depth + 1)
      || objectExprHasScope(expr.right, source, depth + 1)
  }
  if (expr.type !== 'ObjectExpression') return false
  for (const prop of expr.properties) {
    if (prop.type === 'Property' && !prop.computed && propName(prop.key) === 'scope') return true
    if (prop.type === 'SpreadElement' && objectExprHasScope(prop.argument, source, depth + 1)) return true
  }
  return false
}

function isInvocationContainer(node, source) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'MemberExpression' && !expr.computed && propName(expr.property) === 'invocation') return true
  if (expr.type === 'Identifier') {
    if (expr.name === 'invocation') return true
    const init = definedValue(source, expr)
    if (init) return isInvocationContainer(init, source)
  }
  return false
}

const validSkillsQuery = {
  meta: {
    type: 'problem',
    docs: { description: 'Require scope on server skills registry queries, release acquireScope leases, and read invocation flags from skill.invocation.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isServerFile(rel)) return {}
    const source = context.sourceCode
    const skillVars = new Set()
    const fnAcquireCalls = new Map()
    const fnHasAsyncDispose = new Set()
    const fnStack = []

    const currentFn = () => fnStack[fnStack.length - 1] ?? null
    const enterFn = node => { fnStack.push(node) }
    const exitFn = node => {
      fnStack.pop()
      const calls = fnAcquireCalls.get(node)
      if (calls && !fnHasAsyncDispose.has(node)) {
        for (const call of calls) {
          context.report({
            node: call,
            message: 'Release agentPresets.acquireScope() leases via await lease?.[Symbol.asyncDispose]?.() in a finally block so preset generations cannot leak.',
          })
        }
      }
      fnAcquireCalls.delete(node)
      fnHasAsyncDispose.delete(node)
    }

    return {
      FunctionDeclaration: enterFn,
      'FunctionDeclaration:exit': exitFn,
      FunctionExpression: enterFn,
      'FunctionExpression:exit': exitFn,
      ArrowFunctionExpression: enterFn,
      'ArrowFunctionExpression:exit': exitFn,
      VariableDeclarator(node) {
        if (node.id?.type === 'Identifier' && node.init && isSkillsServiceExpr(node.init, skillVars)) {
          skillVars.add(node.id.name)
        }
      },
      AssignmentExpression(node) {
        if (node.left?.type === 'Identifier' && isSkillsServiceExpr(node.right, skillVars)) {
          skillVars.add(node.left.name)
        }
      },
      MemberExpression(node) {
        const fn = currentFn()
        if (fn && !node.computed && propName(node.property) === 'asyncDispose') {
          const obj = unwrapChain(node.object)
          if (obj?.type === 'Identifier' && obj.name === 'Symbol') {
            fnHasAsyncDispose.add(fn)
          }
        }
        if (node.computed) return
        const prop = propName(node.property)
        if (!SKILL_INVOCATION_FLAGS.has(prop)) return
        if (isInvocationContainer(node.object, source)) return
        context.report({
          node,
          message: `Read skill.invocation.${prop} on @deepseek-ai/dsh-skill SkillSummary instead of top-level ".${prop}".`,
        })
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed) return
        const method = propName(callee.property)
        if (method === 'acquireScope') {
          const fn = currentFn()
          if (fn) {
            const list = fnAcquireCalls.get(fn) ?? []
            list.push(node)
            fnAcquireCalls.set(fn, list)
          }
          return
        }
        if (!SKILLS_QUERY_METHODS.has(method)) return
        if (!isSkillsServiceExpr(callee.object, skillVars)) return
        const optsArg = method === 'get' ? node.arguments?.[1] : node.arguments?.[0]
        if (!objectExprHasScope(optsArg, source)) {
          context.report({
            node,
            message: `skills.${method}() on the host must pass a "scope" option (live agent or lease.key from await ctx.get('agentPresets')?.acquireScope()); dsh-web-app mounts skill-filesystem inside preset scopes rather than the host global layer.`,
          })
        }
      },
    }
  },
}

const noNativeDialog = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid raw <dialog> elements and .showModal() in plugin clients; use host Modal or RiskConfirmation.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel) || ALLOWED_NATIVE_DIALOG_FILES.has(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type === 'MemberExpression' && !callee.computed) {
          const method = propName(callee.property)
          if (method === 'showModal') {
            context.report({
              node,
              message: 'Do not call native dialog.showModal() in plugin clients; top-layer dialogs occlude portaled Tooltip/Menu and bypass host useModalLayer. Use @deepseek-ai/dsh-client-ui-primitives Modal.',
            })
            return
          }
          if (method === 'createElement') {
            const tag = node.arguments?.[0]
            if (tag?.type === 'Literal' && typeof tag.value === 'string' && tag.value.toLowerCase() === 'dialog') {
              context.report({
                node,
                message: 'Do not create raw <dialog> elements in plugin clients; use host Modal from @deepseek-ai/dsh-client-ui-primitives.',
              })
            }
          }
          return
        }
        if (callee?.type === 'Identifier' && callee.name === 'h') {
          const tag = node.arguments?.[0]
          if (tag?.type === 'Literal' && typeof tag.value === 'string' && tag.value.toLowerCase() === 'dialog') {
            context.report({
              node,
              message: 'Do not render raw <dialog> elements in plugin clients; use host Modal from @deepseek-ai/dsh-client-ui-primitives.',
            })
          }
        }
      },
    }
  },
}

const noHoverOnlyHidden = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid hiding hover-revealed action controls with opacity:0 outside @media (hover: hover) without a touch fallback.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientStyleFile(rel)) return {}

    const HOVER_MEDIA_RE = /@media\b[^{]*\(\s*hover\s*:\s*hover\s*\)/i
    const TOUCH_RESTORE_RE = /@media\b[^{]*(?:hover\s*:\s*none|pointer\s*:\s*coarse)[^{]*\{[\s\S]*?opacity\s*:\s*1/i
    const OPACITY_ZERO_RE = /(?:^|[;{\s])opacity\s*:\s*0(?:\s*(?:;|!important|\}|$))/i
    const ACTION_SEL_RE = /(?:action|btn|copy|edit|del|menu|reveal|icon|ctrl|tool)/i
    const EXCLUDE_SEL_RE = /\[hidden\]|aria-hidden|disabled|data-actions-reveal|sr-only|skeleton|toast|tooltip/i

    function check(node) {
      const css = getStringContent(node)
      if (!css || !css.includes('{') || !OPACITY_ZERO_RE.test(css)) return
      if (TOUCH_RESTORE_RE.test(css)) return
      const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '')
      const stack = []
      let buf = ''
      let quote = ''
      for (let i = 0; i < cleaned.length; i += 1) {
        const ch = cleaned[i]
        if (quote) {
          if (ch === '\\') { i += 1; continue }
          if (ch === quote) quote = ''
          continue
        }
        if (ch === '"' || ch === "'") { quote = ch; continue }
        if (ch === '{') {
          const header = buf.trim()
          const inHoverMedia = stack.some(entry => entry.hoverMedia)
          const isHoverMedia = HOVER_MEDIA_RE.test(header)
          stack.push({ header, hoverMedia: isHoverMedia, inHoverMedia, start: i + 1 })
          buf = ''
        } else if (ch === '}') {
          const top = stack.pop()
          if (top && top.header && !top.header.startsWith('@') && !top.inHoverMedia) {
            const body = cleaned.slice(top.start, i)
            if (OPACITY_ZERO_RE.test(body) && ACTION_SEL_RE.test(top.header) && !EXCLUDE_SEL_RE.test(top.header)) {
              const cls = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)$/.exec(top.header.trim())?.[1]
              if (cls && new RegExp(`:hover[^{]*\\.${cls}\\b[^{]*\\{[^}]*opacity\\s*:\\s*1`).test(cleaned)) {
                context.report({
                  node,
                  message: `Selector "${top.header.slice(0, 70)}" hides a hover-revealed control with opacity:0 outside @media (hover: hover) and has no @media (hover: none)/(pointer: coarse) fallback, making it invisible on touch devices.`,
                })
                return
              }
            }
          }
          buf = ''
        } else if (ch === ';') {
          buf = ''
        } else {
          buf += ch
        }
      }
    }

    return {
      TemplateLiteral: check,
      Literal(node) {
        if (typeof node.value === 'string') check(node)
      },
    }
  },
}

const safeSidebarRowIcon = {
  meta: {
    type: 'problem',
    docs: { description: 'Protect host SessionPanel 16x16 [data-row-part="icon"] slot from multi-character text overflow.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'Identifier' || callee.name !== 'h') return
        const props = node.arguments?.[1]
        if (props?.type !== 'ObjectExpression') return
        let isIconPart = false
        for (const prop of props.properties) {
          if (prop.type !== 'Property') continue
          const key = propName(prop.key)
          if (key === 'data-row-part' && prop.value?.type === 'Literal' && prop.value.value === 'icon') {
            isIconPart = true
            break
          }
        }
        if (!isIconPart) return
        for (let i = 2; i < node.arguments.length; i += 1) {
          const arg = node.arguments[i]
          if (arg?.type === 'Literal' && typeof arg.value === 'string' && arg.value.trim().length > 2) {
            context.report({
              node: arg,
              message: `Do not place multi-character text "${arg.value.slice(0, 24)}" inside [data-row-part="icon"]; host SessionPanel fixes icon slots to 16x16px. Put text badges in [data-row-part="content"] or [data-row-part="trailing"].`,
            })
          }
        }
      },
    }
  },
}

const BAD_LOCALE_SNAPSHOT_PROPS = new Set(['lang', 'locale', 'language', 'current', 'code', 'id'])
const USER_TEXT_FLAT_KEYS = ['id', 'start', 'end', 'data']

function isLocaleSnapshotCall(node) {
  const expr = unwrapChain(node)
  if (expr?.type !== 'CallExpression') return false
  const callee = unwrapChain(expr.callee)
  if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'getSnapshot') return false
  const obj = unwrapChain(callee.object)
  return (obj?.type === 'Identifier' && obj.name === 'locale')
    || (obj?.type === 'MemberExpression' && !obj.computed && propName(obj.property) === 'locale')
}

function isUseTabInfoCall(node) {
  const expr = unwrapChain(node)
  if (expr?.type !== 'CallExpression') return false
  const callee = unwrapChain(expr.callee)
  return (callee?.type === 'Identifier' && callee.name === 'useTabInfo')
    || (callee?.type === 'MemberExpression' && !callee.computed && propName(callee.property) === 'useTabInfo')
}

function isUseTabInfoTabExpr(node) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'ConditionalExpression') {
    return isUseTabInfoTabExpr(expr.consequent) || isUseTabInfoTabExpr(expr.alternate)
  }
  return expr.type === 'MemberExpression'
    && !expr.computed
    && propName(expr.property) === 'tab'
    && isUseTabInfoCall(expr.object)
}

function enclosingLogicalText(node, source) {
  let cur = node
  while (cur?.parent && (
    cur.parent.type === 'LogicalExpression'
    || cur.parent.type === 'ChainExpression'
    || cur.parent.type === 'ConditionalExpression'
    || cur.parent.type === 'MemberExpression'
  )) {
    cur = cur.parent
  }
  return source.getText(cur)
}

const validClientHostContracts = {
  meta: {
    type: 'problem',
    docs: { description: 'Enforce DSH client host contracts for userText.register() match return values, locale.getSnapshot().active, and useTabInfo().tab.navigation.params.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    const source = context.sourceCode
    const localeScopeStack = [new Set()]
    const tabInfoScopeStack = [new Set()]
    const tabObjScopeStack = [new Set()]

    const hasScoped = (stack, name) => {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i].has(name)) return true
      }
      return false
    }
    const enter = () => {
      localeScopeStack.push(new Set())
      tabInfoScopeStack.push(new Set())
      tabObjScopeStack.push(new Set())
    }
    const exit = () => {
      localeScopeStack.pop()
      tabInfoScopeStack.pop()
      tabObjScopeStack.pop()
    }

    function checkUserTextReturnExpr(expr, reportFallback) {
      if (!expr) return
      if (expr.type === 'Literal' && expr.value === null) {
        context.report({
          node: expr,
          message: 'uiConversation.userText.register() match() must return undefined (not null) on miss; DSH host checks "node !== undefined" and crashes on null.',
        })
        return
      }
      if (expr.type === 'ConditionalExpression') {
        checkUserTextReturnExpr(expr.consequent, expr)
        checkUserTextReturnExpr(expr.alternate, expr)
        return
      }
      if (expr.type === 'ArrayExpression') {
        context.report({
          node: expr,
          message: 'uiConversation.userText.register() match() must return a single flat { id, start, end, data } object or undefined, not an array.',
        })
        return
      }
      if (expr.type === 'ObjectExpression') {
        const hasSpread = expr.properties.some(p => p.type === 'SpreadElement')
        if (hasSpread) return
        const nodeProp = findObjectProperty(expr, 'node')
        const missing = USER_TEXT_FLAT_KEYS.filter(k => !findObjectProperty(expr, k))
        if (nodeProp && missing.length > 0) {
          context.report({
            node: nodeProp,
            message: 'uiConversation.userText.register() match() must return a flat { id, start, end, data } object, not a nested { node: ... } wrapper.',
          })
          return
        }
        if (missing.length > 0) {
          context.report({
            node: expr ?? reportFallback,
            message: `uiConversation.userText.register() match() candidate object is missing required field(s): ${missing.join(', ')}.`,
          })
        }
      }
    }

    function checkUserTextRule(arg) {
      const ruleObj = definedValue(source, unwrapChain(arg))
      if (ruleObj?.type !== 'ObjectExpression') return
      const matchProp = findObjectProperty(ruleObj, 'match')
      if (!matchProp) return
      const fn = definedValue(source, matchProp.value)
      if (!fn || !SKIP_NESTED_FUNCTIONS.has(fn.type)) return
      if (fn.type === 'ArrowFunctionExpression' && fn.body.type !== 'BlockStatement') {
        checkUserTextReturnExpr(fn.body, fn)
        return
      }
      visitFunctionScope(fn.body, true, inner => {
        if (inner.type !== 'ReturnStatement') return
        checkUserTextReturnExpr(inner.argument, inner)
      })
    }

    return {
      FunctionDeclaration: enter,
      'FunctionDeclaration:exit': exit,
      FunctionExpression: enter,
      'FunctionExpression:exit': exit,
      ArrowFunctionExpression: enter,
      'ArrowFunctionExpression:exit': exit,
      VariableDeclarator(node) {
        if (!node.init) return
        if (node.id?.type === 'Identifier') {
          if (isLocaleSnapshotCall(node.init)) localeScopeStack[localeScopeStack.length - 1].add(node.id.name)
          if (isUseTabInfoCall(node.init)) tabInfoScopeStack[tabInfoScopeStack.length - 1].add(node.id.name)
          if (isUseTabInfoTabExpr(node.init)) tabObjScopeStack[tabObjScopeStack.length - 1].add(node.id.name)
          return
        }
        if (node.id?.type === 'ObjectPattern') {
          if (isLocaleSnapshotCall(node.init)) {
            const hasActive = node.id.properties.some(p => p.type === 'Property' && !p.computed && propName(p.key) === 'active')
            if (!hasActive) {
              for (const prop of node.id.properties) {
                if (prop.type === 'Property' && !prop.computed && BAD_LOCALE_SNAPSHOT_PROPS.has(propName(prop.key))) {
                  context.report({
                    node: prop,
                    message: `DSH locale.getSnapshot() exposes { active, locales, revision }, not "${propName(prop.key)}". Read .active instead.`,
                  })
                }
              }
            }
          }
          if (isUseTabInfoCall(node.init)) {
            for (const prop of node.id.properties) {
              if (prop.type !== 'Property' || prop.computed) continue
              const key = propName(prop.key)
              if (key === 'navigation' || key === 'params') {
                context.report({
                  node: prop,
                  message: `useTabInfo() returns { sidebar, panel, tab }, not top-level "${key}". Read useTabInfo().tab.navigation.params instead.`,
                })
              } else if (key === 'tab') {
                const local = prop.value?.type === 'Identifier'
                  ? prop.value.name
                  : (prop.value?.type === 'AssignmentPattern' && prop.value.left?.type === 'Identifier' ? prop.value.left.name : null)
                if (local) tabObjScopeStack[tabObjScopeStack.length - 1].add(local)
              }
            }
          }
        }
      },
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        if (callee?.type !== 'MemberExpression' || callee.computed || propName(callee.property) !== 'register') return
        const target = unwrapChain(callee.object)
        const isUserText = (target?.type === 'Identifier' && target.name === 'userText')
          || (target?.type === 'MemberExpression' && !target.computed && propName(target.property) === 'userText')
        if (isUserText && node.arguments?.[0]) {
          checkUserTextRule(node.arguments[0])
        }
      },
      MemberExpression(node) {
        if (node.computed) return
        const prop = propName(node.property)
        const obj = unwrapChain(node.object)

        if (BAD_LOCALE_SNAPSHOT_PROPS.has(prop)) {
          const directLocale = isLocaleSnapshotCall(obj)
          const trackedLocale = obj?.type === 'Identifier' && hasScoped(localeScopeStack, obj.name)
          if (directLocale || trackedLocale) {
            const chainText = enclosingLogicalText(node, source)
            const readsActive = trackedLocale
              ? new RegExp(`\\b${obj.name}\\??\\.active\\b`).test(chainText)
              : /getSnapshot\s*\(\s*\)\??\.active\b/.test(chainText)
            if (!readsActive) {
              context.report({
                node,
                message: `DSH locale.getSnapshot() exposes ".active" (plus ".locales" and ".revision"), not ".${prop}". Read locale.getSnapshot().active instead.`,
              })
              return
            }
          }
        }

        if (prop === 'navigation' || prop === 'params') {
          const directTabInfo = isUseTabInfoCall(obj)
          const trackedTabInfo = obj?.type === 'Identifier' && hasScoped(tabInfoScopeStack, obj.name)
          if (directTabInfo || trackedTabInfo) {
            context.report({
              node,
              message: `useTabInfo() returns { sidebar, panel, tab }, not top-level ".${prop}". Read useTabInfo().tab.navigation.params instead.`,
            })
            return
          }
        }

        if (prop === 'params') {
          const directTab = isUseTabInfoTabExpr(obj)
          const trackedTab = obj?.type === 'Identifier' && hasScoped(tabObjScopeStack, obj.name)
          if (directTab || trackedTab) {
            const chainText = enclosingLogicalText(node, source)
            const readsNavParams = trackedTab
              ? new RegExp(`\\b${obj.name}\\??\\.navigation\\??\\.params\\b`).test(chainText)
              : /navigation\??\.params\b/.test(chainText)
            if (!readsNavParams) {
              context.report({
                node,
                message: 'Tab navigation params live at tab.navigation.params (from useTabInfo()), not tab.params.',
              })
            }
          }
        }
      },
    }
  },
}

const ALLOCATING_ARRAY_METHODS = new Set(['map', 'filter', 'slice', 'concat', 'flat', 'flatMap'])
const ALLOCATING_OBJECT_METHODS = new Set(['keys', 'values', 'entries'])

function isFreshAllocationExpr(node) {
  const expr = unwrapChain(node)
  if (!expr) return false
  if (expr.type === 'ObjectExpression' || expr.type === 'ArrayExpression') return true
  if (expr.type === 'CallExpression') {
    const callee = unwrapChain(expr.callee)
    if (callee?.type === 'MemberExpression' && !callee.computed) {
      const m = propName(callee.property)
      if (ALLOCATING_ARRAY_METHODS.has(m)) return true
      const receiver = unwrapChain(callee.object)
      if (receiver?.type === 'Identifier' && receiver.name === 'Object' && ALLOCATING_OBJECT_METHODS.has(m)) return true
      if (receiver?.type === 'Identifier' && receiver.name === 'Array' && m === 'from') return true
    }
  }
  return false
}

const noInlineStoreSnapshot = {
  meta: {
    type: 'problem',
    docs: { description: 'Forbid useSyncExternalStore getSnapshot callbacks that unconditionally allocate a fresh object or array on every call.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isClientFile(rel)) return {}

    function inspectSnapshotFn(fnNode) {
      if (!fnNode || (fnNode.type !== 'ArrowFunctionExpression' && fnNode.type !== 'FunctionExpression')) return
      if (fnNode.type === 'ArrowFunctionExpression' && fnNode.body.type !== 'BlockStatement') {
        if (isFreshAllocationExpr(fnNode.body)) {
          context.report({
            node: fnNode.body,
            message: 'useSyncExternalStore getSnapshot must return a cached reference or primitive, not a fresh inline object/array (causes React Error #185 infinite re-render loops).',
          })
        }
        return
      }
      if (fnNode.body?.type !== 'BlockStatement') return
      const returns = []
      visitFunctionScope(fnNode.body, true, inner => {
        if (inner.type === 'ReturnStatement') returns.push(inner)
      })
      if (returns.length === 0) return
      const freshReturns = returns.filter(r => isFreshAllocationExpr(r.argument))
      if (freshReturns.length === 0) return
      const hasCachedReturn = returns.some(r => r.argument && !isFreshAllocationExpr(r.argument) && r.argument.type !== 'Literal')
      if (!hasCachedReturn) {
        context.report({
          node: freshReturns[0].argument,
          message: 'useSyncExternalStore getSnapshot allocates a fresh object/array without caching a previous snapshot reference (causes React Error #185 infinite re-render loops).',
        })
      }
    }

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const name = callee?.type === 'Identifier'
          ? callee.name
          : (callee?.type === 'MemberExpression' && !callee.computed ? propName(callee.property) : null)
        if (name !== 'useSyncExternalStore') return
        if (node.arguments?.[1]) inspectSnapshotFn(node.arguments[1])
        if (node.arguments?.[2]) inspectSnapshotFn(node.arguments[2])
      },
    }
  },
}

const noNullableNumberCoercion = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow unguarded Number.isFinite(Number(nullable)) because Number(null), Number(""), and Number(false) coerce to finite 0.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isPackageFile(rel) || isTestFile(rel)) return {}

    const source = context.sourceCode

    function hasNullAndEmptyGuard(exprText, condText) {
      const escaped = exprText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const baseIdent = exprText.replace(/^\s*|\s*$/g, '')
      const isCheckedString = new RegExp(`typeof\\s+${escaped}\\s*===\\s*['"]string['"]`).test(condText)
        && new RegExp(`${escaped}(?:\\.trim\\(\\))?\\s*!==\\s*['"]['"]|${escaped}\\.trim\\(\\)`).test(condText)
      if (isCheckedString) return true
      const isCheckedNumber = new RegExp(`typeof\\s+${escaped}\\s*===\\s*['"]number['"]`).test(condText)
      if (isCheckedNumber) return true
      const hasNullGuard = new RegExp(`${escaped}\\s*(?:!=|!==)\\s*null\\b`).test(condText)
      const hasEmptyGuard = new RegExp(`${escaped}\\s*!==\\s*['"]['"]`).test(condText)
      if (hasNullGuard && hasEmptyGuard) return true
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(baseIdent)) {
        const earlyReject = new RegExp(`\\b${baseIdent}\\s*===\\s*null\\b[\\s\\S]{0,80}\\b${baseIdent}\\s*===\\s*['"]['"]`).test(condText)
        if (earlyReject) return true
      }
      return false
    }

    return {
      CallExpression(node) {
        const callee = unwrapChain(node.callee)
        const isNumberIsFinite =
          (callee?.type === 'MemberExpression'
            && !callee.computed
            && callee.object?.type === 'Identifier'
            && callee.object.name === 'Number'
            && propName(callee.property) === 'isFinite')
          || (callee?.type === 'Identifier' && callee.name === 'isFinite')
        if (!isNumberIsFinite) return
        const arg = unwrapChain(node.arguments?.[0])
        if (arg?.type !== 'CallExpression') return
        const innerCallee = unwrapChain(arg.callee)
        if (innerCallee?.type !== 'Identifier' || innerCallee.name !== 'Number') return
        const rawArg = arg.arguments?.[0]
        if (!rawArg || rawArg.type === 'Literal') return
        const rawText = source.getText(rawArg)

        let guardContext = ''
        let cur = node
        while (cur?.parent && !SKIP_NESTED_FUNCTIONS.has(cur.parent.type)) {
          const p = cur.parent
          if (p.type === 'LogicalExpression' && p.operator === '&&' && p.right === cur) {
            guardContext += ` ${source.getText(p.left)}`
          } else if (p.type === 'ConditionalExpression' && (p.consequent === cur || p.alternate === cur)) {
            guardContext += ` ${source.getText(p.test)}`
          } else if (p.type === 'IfStatement' && p.consequent === cur) {
            guardContext += ` ${source.getText(p.test)}`
          }
          cur = p
        }
        const enclosingFn = enclosingFunction(node)
        const fnPrefix = enclosingFn ? source.getText(enclosingFn).slice(0, Math.max(0, node.range[0] - enclosingFn.range[0])) : ''
        if (hasNullAndEmptyGuard(rawText, `${guardContext} ${fnPrefix}`)) return

        context.report({
          node,
          message: `Do not call Number.isFinite(Number(${rawText})) without guarding null/empty-string/boolean; Number(null), Number(""), and Number(false) all return finite 0. Check typeof === "number" or guard null and empty string first.`,
        })
      },
    }
  },
}

const noRawLocalStorage = {
  meta: {
    type: 'problem',
    docs: { description: 'Disallow direct raw localStorage access outside __DSH_CLIENT_PREFS_API__ fallbacks and explicit allowlist.' },
  },
  create(context) {
    const rel = getRelPath(context)
    if (!isPackageFile(rel) || isTestFile(rel) || ALLOWED_RAW_LOCALSTORAGE_FILES.has(rel)) return {}
    const source = context.sourceCode

    function containsClientPrefsApi(node) {
      return Boolean(node && /\b__DSH_CLIENT_PREFS_API__\b/.test(source.getText(node)))
    }

    function isClientPrefsFallback(node) {
      let cur = node
      while (cur?.parent && !SKIP_NESTED_FUNCTIONS.has(cur.parent.type)) {
        const parent = cur.parent
        if (
          parent.type === 'LogicalExpression'
          && (parent.operator === '??' || parent.operator === '||')
          && parent.right === cur
          && containsClientPrefsApi(parent.left)
        ) {
          return true
        }
        cur = parent
      }
      return false
    }

    function report(node) {
      if (isClientPrefsFallback(node)) return
      context.report({
        node,
        message: 'Do not access raw localStorage directly. Use DSH-FS/storageDomain for synced data, globalThis.__DSH_CLIENT_PREFS_API__ ?? localStorage for cross-device UI prefs, or sessionStorage for per-tab transient state.',
      })
    }

    return {
      Identifier(node) {
        if (node.name !== 'localStorage') return
        const parent = node.parent
        if (!parent) return
        if (parent.type === 'Property' && parent.key === node && !parent.computed) return
        if (parent.type === 'MethodDefinition' && parent.key === node && !parent.computed) return
        if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return
        if (parent.type === 'UnaryExpression' && parent.operator === 'typeof') return
        report(node)
      },
      MemberExpression(node) {
        if (propName(node.property) !== 'localStorage') return
        report(node)
      },
    }
  },
}

export default {
  meta: { name: 'dsh' },
  rules: {
    'no-comments': noComments,
    'no-suppression-comments': noSuppressionComments,
    'no-legacy-compat': noLegacyCompat,
    'no-removed-host-apis': noRemovedHostApis,
    'valid-host-event-handlers': validHostEventHandlers,
    'valid-skills-query': validSkillsQuery,
    'require-command-available': requireCommandAvailable,
    'no-direct-model-selection-fields': noDirectModelSelectionFields,
    'no-root-theme-computed-style': noRootThemeComputedStyle,
    'locale-dict-parity': localeDictParity,
    'no-broad-session-subscription': noBroadSessionSubscription,
    'require-mobile-backdrop-fallback': requireMobileBackdropFallback,
    'no-unconstrained-nowrap': noUnconstrainedNowrap,
    'require-hover-media-guard': requireHoverMediaGuard,
    'valid-dsw-tokens': validDswTokens,
    'no-100vh-mobile': no100vhMobile,
    'no-focus-outline-none': noFocusOutlineNone,
    'safe-modal-css': safeModalCss,
    'no-imperative-style-tag': noImperativeStyleTag,
    'safe-intervals': safeIntervals,
    'no-new-always-on-observers': noNewAlwaysOnObservers,
    'no-server-hot-sync-fs': noServerHotSyncFs,
    'no-withdraw-view-node': noWithdrawViewNode,
    'safe-storage-domain-open': safeStorageDomainOpen,
    'safe-slot-shadowing': safeSlotShadowing,
    'require-switch-label': requireSwitchLabel,
    'require-declared-inject': requireDeclaredInject,
    'valid-ui-primitives': validUiPrimitives,
    'safe-non-https-apis': safeNonHttpsApis,
    'require-ime-guard': requireImeGuard,
    'no-native-dialog': noNativeDialog,
    'no-hover-only-hidden': noHoverOnlyHidden,
    'safe-sidebar-row-icon': safeSidebarRowIcon,
    'valid-client-host-contracts': validClientHostContracts,
    'no-inline-store-snapshot': noInlineStoreSnapshot,
    'no-nullable-number-coercion': noNullableNumberCoercion,
    'no-raw-localstorage': noRawLocalStorage,
  },
}
