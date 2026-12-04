import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const [before, after, size = '8000'] = process.argv.slice(2)
if (!before || !after) throw new Error('Usage: node acp-handoff.mjs <baseline checkout> <candidate checkout> [history messages]')
const sides = await Promise.all([before, after].map(async dir => {
  const { NativeAcp } = await import(pathToFileURL(resolve(dir, 'packages/acp-workbench/lib/native.js')))
  return NativeAcp.prototype
}))
const session = { id: 'bench', providerId: 'acp-claude', native: {} }
const messages = Array.from({ length: Number(size) }, (_, i) => ({
  role: i % 2 ? 'assistant' : 'user', id: String(i),
  content: [{ type: 'text', text: 'Revision ' + i + ': ' + 'Inspect the changed file. '.repeat(16) }],
}))
messages.push({ role: 'user', id: 'current', content: [{ type: 'text', text: 'Continue' }] })
const samples = [[], []]
let reference
for (let round = 0; round <= 7; round++) {
  for (const side of round % 2 ? [1, 0] : [0, 1]) {
    const start = performance.now()
    const result = await sides[side].input(session, messages, undefined, ['current'], { policy: {} })
    const elapsed = performance.now() - start
    if (round) samples[side].push(elapsed)
    assert.equal(result.lastMessageId, 'current')
    assert.ok(result.context.items.some(item => item.kind === 'dsh-history' && item.action === 'compacted' && item.count > 0))
    if (reference) assert.deepEqual(result, reference)
    else reference = result
  }
}
console.log(JSON.stringify({ node: process.version, historyMessages: messages.length - 1, history: reference.context.items.find(i => i.kind === 'dsh-history'), msPerHandoff: samples }, null, 2))
