import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'
import {
  buildOptimizationMessages,
  extractStreamPreview,
  normalizeSettings,
  parseOptimizeOutput,
} from '../lib/engine.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))

function createReactStub() {
  return {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat() }
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect() {},
    useRef(value) { return { current: value } },
    useMemo(fn) { return fn() },
    useCallback(fn) { return fn },
    useSyncExternalStore(_sub, snap) { return snap() },
  }
}

test('prompt-optimizer registers composer trigger, review dock, settings slots, and matching en/zh locales', () => {
  const react = createReactStub()
  const { id, plugin } = loadClient(clientPath, {
    react,
    '@deepseek-ai/dsh-client-ui-primitives': {},
  })
  assert.equal(id, 'dsh-prompt-optimizer')

  const dicts = new Map()
  const slots = new Map()
  const ctx = {
    effect(fn) { fn() },
    get() { return undefined },
    locale: {
      register(ns, lang, dict) {
        dicts.set(`${ns}:${lang}`, dict)
        return () => {}
      },
      bind(ns) {
        return key => dicts.get(`${ns}:en`)?.[key] ?? key
      },
      subscribe() { return () => {} },
      getSnapshot() { return 'en' },
    },
    slots: {
      inject(_name, fn) { return fn() },
      register(meta, component) {
        slots.set(`${meta.name}:${meta.id}`, { meta, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  assert.ok(slots.has('conversation.input.right:prompt-optimizer'))
  assert.ok(slots.has('conversation.input.dock:prompt-optimizer'))
  assert.ok(slots.has('settings.section:prompt-optimizer'))
  assert.ok(slots.has('settings.section.icon:prompt-optimizer'))

  const enKeys = Object.keys(dicts.get('promptOptimizer:en') ?? {}).toSorted()
  const zhKeys = Object.keys(dicts.get('promptOptimizer:zh') ?? {}).toSorted()
  assert.deepEqual(enKeys, zhKeys)
  assert.ok(enKeys.length > 20)

  const triggerEntry = slots.get('conversation.input.right:prompt-optimizer')
  const compactEmpty = triggerEntry.component({
    sessionId: 's1',
    compact: true,
    useInput: sel => sel({ draft: '', draftRev: 1, phase: 'plain' }),
    inputActions: {},
  })
  assert.equal(compactEmpty, null)

  const dockEntry = slots.get('conversation.input.dock:prompt-optimizer')
  const idleDock = dockEntry.component({
    sessionId: 's1',
    useInput: sel => sel({ draft: 'hello', draftRev: 1, phase: 'plain' }),
    inputActions: {},
  })
  assert.equal(idleDock, null)
})

test('prompt-optimizer engine parses streaming tags, metadata chips, and fallback plain text', () => {
  assert.equal(extractStreamPreview('<pro'), '')
  assert.equal(extractStreamPreview('<prompt>\nFix login bug</pro'), 'Fix login bug')
  assert.equal(
    extractStreamPreview('<prompt>\nFix login bug\n</prompt>\n<meta>{"summary":"x"}</meta>'),
    'Fix login bug',
  )

  const parsed = parseOptimizeOutput(
    '<prompt>\nFix mobile input clipping in side-chat.\nDone check: 390x844 input stays visible.\n</prompt>\n<meta>{"suggestedSkill":"/poteto-mode","suggestedSkillReason":"Needs full verification loop","missingChecks":[{"label":"Add target file","insertText":"Target: packages/side-chat/src/client.js"}],"summary":"Added concrete verification check"}</meta>',
    'fix side-chat mobile input',
  )
  assert.equal(parsed.optimizedPrompt, 'Fix mobile input clipping in side-chat.\nDone check: 390x844 input stays visible.')
  assert.equal(parsed.suggestedSkill, '/poteto-mode')
  assert.equal(parsed.missingChecks.length, 1)
  assert.equal(parsed.summary, 'Added concrete verification check')

  const plain = parseOptimizeOutput('```markdown\nClean prompt\n```', '/poteto-mode fix bug')
  assert.equal(plain.optimizedPrompt, 'Clean prompt')
  assert.equal(plain.suggestedSkill, '')

  const settings = normalizeSettings({
    defaultMode: 'my-reframe',
    customModes: [{ id: 'my-reframe', name: 'Reframe', skillName: '/reframe', instruction: '' }],
  })
  assert.equal(settings.defaultMode, 'my-reframe')
  assert.equal(settings.customModes[0].skillName, 'reframe')

  const built = buildOptimizationMessages({
    mode: { id: 'poteto', skillName: 'poteto-help', extraRefRel: 'references/prompting.md', routeSkills: true, fallbackRules: 'rules' },
    skillContent: 'skill body',
    extraReference: 'prompting ref',
    availableSkills: [{ name: 'poteto-mode', description: 'Rigorous workflow' }],
    draft: 'fix bug',
    selectionOnly: false,
    contextTurns: [{ role: 'user', text: 'prev turn' }],
    workspaceName: 'dsh-plugins',
    previousResult: '',
    refineInstruction: '',
  })
  assert.ok(built.system.includes('Installed skill reference (poteto-help)'))
  assert.ok(built.system.includes('Prompting reference (references/prompting.md)'))
  assert.ok(built.messages[0].content[0].text.includes('Workspace: dsh-plugins'))
})
