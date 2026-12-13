import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isTopLevelSession, normalizeEfforts } from '../lib/index.js'

test('normalizeEfforts keeps provider/model keys with string efforts', () => {
  assert.deepEqual(normalizeEfforts({ 'a/b': 'high', bad: 'low', 'c/d': 1, '/e': 'x', 'f/g': '' }), { 'a/b': 'high' })
  assert.deepEqual(normalizeEfforts(null), {})
  assert.deepEqual(normalizeEfforts('nope'), {})
})

test('isTopLevelSession checks the session itself before agent registration', () => {
  const selection = { type: 'model/selection' }
  const descriptor = { type: 'subagent/descriptor' }
  const root = { header: { id: 'r' }, ownEvents: () => [selection] }
  assert.equal(isTopLevelSession(root), true)
  assert.equal(isTopLevelSession({ ...root, header: { id: 'c', origin: 'subagent' } }), false)
  assert.equal(isTopLevelSession({ ...root, ownEvents: () => [descriptor, selection] }), false)
  assert.equal(isTopLevelSession({
    header: { id: 'f', origin: 'rewind', parentSession: 'c' },
    inheritedEventCount: 1,
    ownEvents: () => [descriptor, selection].slice(1),
  }), true)
  assert.equal(isTopLevelSession({ header: root.header }), false)
  assert.equal(isTopLevelSession(undefined), false)
})
