import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  classifyRolesPath,
  createRolesFsStore,
  serializeOrderYaml,
  serializeRoleMd,
  serializeSessionJson,
  serializeSkillMd,
} from '../lib/fs-store.js'

async function waitFor(predicate, timeoutMs = 2500) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await predicate()) return
    await new Promise(resolve => setTimeout(resolve, 35))
  }
  throw new Error('Timed out waiting for condition')
}

function createStoreHarness(t, rolesRoot, initialRoles, initialSessions = []) {
  let library = { version: 1, roles: structuredClone(initialRoles) }
  let sessions = new Map(initialSessions)
  let tail = Promise.resolve()
  const mutations = []

  const enqueue = fn => {
    const res = tail.then(fn)
    tail = res.catch(() => {})
    return res
  }

  const store = createRolesFsStore({
    rolesRoot,
    getLibrary: () => library,
    getSessions: () => sessions,
    applyExternalMutation: async (mutate, meta) => {
      const res = mutate(library, sessions)
      if (!res?.changed) return false
      library = res.library ?? library
      sessions = res.sessions ?? sessions
      mutations.push(meta)
      return true
    },
    enqueue,
    awaitReady: async () => {},
  })

  t.after(() => store.dispose())
  return {
    store,
    getLibrary: () => library,
    setLibrary: next => { library = next },
    getSessions: () => sessions,
    mutations,
  }
}

test('classifyRolesPath and serializers handle canonical role, skill, order, and session layouts', () => {
  const root = '/tmp/dsh-roles'
  assert.equal(classifyRolesPath(root, join(root, '_order.yaml')).kind, 'order')
  assert.deepEqual(classifyRolesPath(root, join(root, 'architect', 'ROLE.md')), {
    kind: 'role',
    rel: 'architect/ROLE.md',
    roleId: 'architect',
  })
  assert.deepEqual(classifyRolesPath(root, join(root, 'architect', 'skills', 'rfc-check', 'SKILL.md')), {
    kind: 'skill',
    rel: 'architect/skills/rfc-check/SKILL.md',
    roleId: 'architect',
    skillName: 'rfc-check',
  })
  assert.deepEqual(classifyRolesPath(root, join(root, 'sessions', 'sess-1.json')), {
    kind: 'session',
    rel: 'sessions/sess-1.json',
    safeSessionId: 'sess-1',
  })
  assert.equal(classifyRolesPath(root, join(root, '..', 'escape.md')).kind, 'outside')
  assert.equal(classifyRolesPath(root, join(root, 'random.txt')).kind, 'unsupported')

  assert.equal(serializeOrderYaml([]), 'order: []\n')
  assert.equal(serializeOrderYaml(['a', 'b']), 'order:\n  - a\n  - b\n')

  const roleMd = serializeRoleMd({
    id: 'code-reviewer',
    name: 'Code: Reviewer',
    icon: '🔍',
    description: 'Reviews diffs',
    builtin: 'code-reviewer',
    localSkills: ['tdd'],
    updatedAt: 1000,
    prompt: 'Check every edge case.',
  }, 2)
  assert.match(roleMd, /rev: 2/)
  assert.match(roleMd, /builtin: true/)
  assert.match(roleMd, /Check every edge case\./)

  const skillMd = serializeSkillMd({
    name: 'idempotency',
    description: 'Verify retries',
    whenToUse: 'Payment changes',
    content: 'Check idempotency keys.',
  })
  assert.match(skillMd, /whenToUse: Payment changes/)

  const sessJson = JSON.parse(serializeSessionJson('ns/sess:1', { roleId: 'architect', at: 500 }))
  assert.equal(sessJson.roleId, 'architect')
  assert.equal(sessJson.sessionId, 'ns/sess:1')
})

test('createRolesFsStore handles migration, CRUD writes, rev_conflict TOCTOU, skill/local collision, and restore', async t => {
  const rolesRoot = await realpath(await mkdtemp(join(tmpdir(), 'dsh-roles-fs-')))
  t.after(() => rm(rolesRoot, { recursive: true, force: true }))

  const initialRoles = [
    {
      id: 'code-reviewer',
      name: 'Code Reviewer',
      icon: '🔍',
      description: 'Reviews code',
      prompt: 'Inspect carefully.',
      skills: [{ name: 'diff-check', description: 'Check diffs', content: 'Read every hunk.' }],
      localSkills: ['tdd'],
      builtin: 'code-reviewer',
      updatedAt: 1000,
    },
  ]

  const harness = createStoreHarness(t, rolesRoot, initialRoles, [['sess-1', { roleId: 'code-reviewer', at: 1000 }]])
  const initRes = await harness.store.initialize(harness.getLibrary(), harness.getSessions())
  await harness.store.startWatching()
  assert.equal(initRes.migrated, true)
  assert.match(await readFile(join(rolesRoot, '_SCHEMA.md'), 'utf8'), /roles\/_SCHEMA\.md/)
  assert.match(await readFile(join(rolesRoot, '.migrated.json'), 'utf8'), /"sourceDomain": "roles"/)
  assert.match(await readFile(join(rolesRoot, 'code-reviewer', 'ROLE.md'), 'utf8'), /rev: 1/)

  const escapeErr = await harness.store.validateWrite({ path: join(rolesRoot, '..', 'bad.md'), afterText: '' })
  assert.equal(escapeErr.ok, false)
  assert.equal(escapeErr.error.code, 'invalid_path')

  const roErr = await harness.store.validateWrite({ path: join(rolesRoot, '_SCHEMA.md'), afterText: 'x' })
  assert.equal(roErr.ok, false)
  assert.equal(roErr.error.code, 'read_only_path')

  const reservedErr = await harness.store.validateWrite({
    path: join(rolesRoot, 'sessions', 'ROLE.md'),
    afterText: '---\nname: Reserved\n---\n\nPrompt\n',
  })
  assert.equal(reservedErr.ok, false)
  assert.equal(reservedErr.error.code, 'invalid_id')

  const nonBuiltinErr = await harness.store.validateWrite({
    path: join(rolesRoot, 'custom-role', 'ROLE.md'),
    afterText: '---\nname: Custom\nbuiltin: true\n---\n\nPrompt\n',
  })
  assert.equal(nonBuiltinErr.ok, false)
  assert.equal(nonBuiltinErr.error.code, 'invalid_field')

  const customPath = join(rolesRoot, 'custom-role', 'ROLE.md')
  const validNew = await harness.store.validateWrite({
    path: customPath,
    afterText: '---\nid: custom-role\nname: Custom Role\nicon: "⚡"\nlocalSkills: [research]\n---\n\nBe concise.\n',
  })
  assert.equal(validNew.ok, true)
  assert.equal(validNew.nextRev, 1)
  await mkdir(join(rolesRoot, 'custom-role'), { recursive: true })
  await writeFile(customPath, validNew.normalizedText, 'utf8')
  const commitNew = await harness.store.commitWrite({ path: customPath, afterText: validNew.normalizedText, validation: validNew })
  assert.equal(commitNew.ok, true)
  assert.equal(harness.getLibrary().roles.length, 2)

  const skillCollision = await harness.store.validateWrite({
    path: join(rolesRoot, 'custom-role', 'skills', 'research', 'SKILL.md'),
    afterText: '---\nname: research\ndescription: Collides\n---\n\nBody\n',
  })
  assert.equal(skillCollision.ok, false)
  assert.equal(skillCollision.error.code, 'invalid_field')

  const skillPath = join(rolesRoot, 'custom-role', 'skills', 'checklist', 'SKILL.md')
  const validSkill = await harness.store.validateWrite({
    path: skillPath,
    afterText: '---\nname: checklist\ndescription: Pre-ship checks\n---\n\nRun all tests.\n',
  })
  assert.equal(validSkill.ok, true)
  await mkdir(join(rolesRoot, 'custom-role', 'skills', 'checklist'), { recursive: true })
  await writeFile(skillPath, validSkill.normalizedText, 'utf8')
  await harness.store.commitWrite({ path: skillPath, afterText: validSkill.normalizedText, validation: validSkill })
  assert.equal(harness.getLibrary().roles.find(r => r.id === 'custom-role').skills.length, 1)

  const reviewerPath = join(rolesRoot, 'code-reviewer', 'ROLE.md')
  const staleRev = await harness.store.validateWrite({
    path: reviewerPath,
    afterText: '---\nrev: 9\nid: code-reviewer\nname: Code Reviewer\n---\n\nPrompt\n',
  })
  assert.equal(staleRev.ok, false)
  assert.equal(staleRev.error.code, 'rev_conflict')
  assert.equal(staleRev.error.currentRev, 1)

  const preparedEdit = await harness.store.validateWrite({
    path: reviewerPath,
    afterText: '---\nrev: 1\nid: code-reviewer\nname: Agent Edit\n---\n\nAgent prompt\n',
  })
  assert.equal(preparedEdit.ok, true)
  assert.equal(preparedEdit.nextRev, 2)

  const prevLib = harness.getLibrary()
  const webUpdated = {
    ...prevLib,
    roles: prevLib.roles.map(r => (r.id === 'code-reviewer' ? { ...r, name: 'Web Edit', updatedAt: 2000 } : r)),
  }
  harness.setLibrary(webUpdated)
  await harness.store.syncOpChanges({ prevLibrary: prevLib, nextLibrary: webUpdated })

  const toctou = await harness.store.commitWrite({
    path: reviewerPath,
    afterText: preparedEdit.normalizedText,
    validation: preparedEdit,
  })
  assert.equal(toctou.ok, false)
  assert.equal(toctou.error.code, 'rev_conflict')
  assert.equal(toctou.error.currentRev, 2)
  assert.match(await readFile(reviewerPath, 'utf8'), /name: Web Edit/)

  const orderPath = join(rolesRoot, '_order.yaml')
  const orderBad = await harness.store.validateWrite({ path: orderPath, afterText: 'order:\n  - missing-id\n' })
  assert.equal(orderBad.ok, false)
  assert.equal(orderBad.error.code, 'invalid_field')

  const orderOk = await harness.store.validateWrite({ path: orderPath, afterText: 'order:\n  - custom-role\n  - code-reviewer\n' })
  assert.equal(orderOk.ok, true)
  await writeFile(orderPath, orderOk.normalizedText, 'utf8')
  await harness.store.commitWrite({ path: orderPath, afterText: orderOk.normalizedText, validation: orderOk })
  assert.deepEqual(harness.getLibrary().roles.map(r => r.id), ['custom-role', 'code-reviewer'])

  const sessPath = join(rolesRoot, 'sessions', 'sess-2.json')
  const sessOk = await harness.store.validateWrite({ path: sessPath, afterText: '{"roleId":"custom-role","at":500}' })
  assert.equal(sessOk.ok, true)
  await writeFile(sessPath, sessOk.normalizedText, 'utf8')
  await harness.store.commitWrite({ path: sessPath, afterText: sessOk.normalizedText, validation: sessOk })
  assert.equal(harness.getSessions().get('sess-2').roleId, 'custom-role')

  const sessClear = await harness.store.validateWrite({ path: sessPath, afterText: '{"roleId":null}' })
  assert.equal(sessClear.ok, true)
  await harness.store.commitWrite({ path: sessPath, afterText: '{"roleId":null}', validation: sessClear })
  assert.equal(harness.getSessions().has('sess-2'), false)

  await writeFile(reviewerPath, '---\nrev: 1\nid: code-reviewer\nname: Stale External\n---\n\nStale body\n', 'utf8')
  await waitFor(async () => {
    try {
      const conflictMd = await readFile(join(rolesRoot, 'code-reviewer', 'ROLE.conflict.md'), 'utf8')
      const errJson = await readFile(join(rolesRoot, 'code-reviewer', 'ROLE.error.json'), 'utf8')
      return conflictMd.includes('Stale External') && errJson.includes('rev_conflict')
    } catch {
      return false
    }
  })
  assert.match(await readFile(reviewerPath, 'utf8'), /rev: 2/)

  await harness.store.restoreFromBackup([
    { targetPath: orderPath, content: 'order:\n  - code-reviewer\n  - custom-role\n' },
  ])
  assert.deepEqual(harness.getLibrary().roles.map(r => r.id), ['code-reviewer', 'custom-role'])
})
