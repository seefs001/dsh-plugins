import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isLinkedWorktreePaths } from '../lib/index.js'
import { isWithinDir, resolveSessionCwd } from '../lib/projects.js'

test('isLinkedWorktreePaths distinguishes linked worktrees from primary checkouts', () => {
  assert.equal(isLinkedWorktreePaths('.git', '.git', '/tmp/repo'), false)
  assert.equal(isLinkedWorktreePaths('/tmp/repo/.git/worktrees/feat', '/tmp/repo/.git', '/tmp/feat'), true)
  assert.equal(isLinkedWorktreePaths('', '.git', '/tmp/repo'), false)
})

test('worktree scope follows the session across cold replay and live directory changes', async () => {
  const log = { session: { cwd: '/tmp/primary' }, events: [] }
  const services = { sessionQuery: { readSession: async () => log } }
  const ctx = { get: key => services[key] }
  assert.equal(await resolveSessionCwd(ctx, 's1'), '/tmp/primary')
  log.events.push(
    { type: 'workspace-root/change', data: { cwd: '/tmp/old' } },
    { type: 'workspace-root/change', data: { cwd: '/tmp/feature/src' } },
    { type: 'turn/end' },
  )
  const cwd = await resolveSessionCwd(ctx, 's1')
  assert.equal(isWithinDir('/tmp/feature', cwd), true)
  assert.equal(isWithinDir('/tmp/feat', cwd), false)
  services.sessions = { get: () => ({ id: 's1' }) }
  services.workingDirectory = { get: () => '/tmp/live' }
  assert.equal(await resolveSessionCwd(ctx, 's1'), '/tmp/live')
})
