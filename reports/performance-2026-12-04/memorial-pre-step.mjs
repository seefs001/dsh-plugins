import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [before, after] = process.argv.slice(2)
if (!before || !after) throw new Error('Usage: node memorial-pre-step.mjs <baseline checkout> <candidate checkout>')

const raw = { rev: 1, memorials: Array.from({ length: 80 }, (_, i) => ({
  id: 'm-' + i, sessionId: 's-' + i, title: 'Review ' + i,
  revisions: Array.from({ length: 4 }, (_, v) => ({
    version: v + 1, capturedAt: 1_700_000_000_000 + v,
    body: ('# Review ' + i + '\n\nFindings for revision ' + (v + 1) + '.\n').repeat(200),
  })),
  annotations: [{ id: 'a-' + i, shortId: 'Z1', note: 'Check revision ' + i, state: 'draft', createdAt: 1_700_000_000_000 }],
})) }
const decision = { messages: [{ role: 'user', content: [{ type: 'text', text: 'Continue' }] }] }

async function mount(root) {
  const { apply } = await import(pathToFileURL(join(resolve(root), 'packages/memorial/lib/index.js')))
  let step, replace
  const cleanups = []
  apply({
    storageDomain: { async open(spec) {
      let snapshot = spec.global.schema.parse(structuredClone(raw))
      replace = () => { snapshot = { ...snapshot, rev: snapshot.rev + 1, memorials: [] } }
      return { global: { get: () => snapshot }, close() {} }
    } },
    webServer: { register() {} },
    effect(fn) { const cleanup = fn(); if (typeof cleanup === 'function') cleanups.push(cleanup) },
    on(event, fn) { if (event === 'agent/pre-step') step = fn },
    inject() {},
  })
  return {
    run: i => step({ agent: { id: 's-' + i }, turn: 1 }, async () => decision),
    replace: () => replace(),
    close: async () => { for (const cleanup of cleanups.reverse()) await cleanup() },
  }
}

const plugins = await Promise.all([mount(before), mount(after)])
const samples = [[], []]
const expected = new Map()
try {
  for (let round = 0; round <= 7; round++) {
    for (const side of round % 2 ? [1, 0] : [0, 1]) {
      const results = []
      const start = performance.now()
      for (let i = 0; i < 16; i++) results.push(await plugins[side].run(i))
      const elapsed = (performance.now() - start) / results.length
      if (round) samples[side].push(elapsed)
      for (const [i, result] of results.entries()) {
        assert.equal(result.messages.length, 2)
        const [{ id, ...notice }, user] = result.messages
        assert.ok(id)
        assert.equal(notice.source.memorialId, 'm-' + i)
        assert.deepEqual(notice.source.annotationIds, ['a-' + i])
        assert.deepEqual(user, decision.messages[0])
        if (expected.has(i)) assert.deepEqual(notice, expected.get(i))
        else expected.set(i, notice)
      }
    }
  }
  for (const plugin of plugins) {
    plugin.replace()
    assert.deepEqual(await plugin.run(0), decision)
  }
  console.log(JSON.stringify({ node: process.version, fixtureBytes: Buffer.byteLength(JSON.stringify(raw)), msPerHook: samples }, null, 2))
} finally {
  for (const plugin of plugins) await plugin.close()
}
