import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const { id, plugin } = loadClient(fileURLToPath(new URL('../lib/client.js', import.meta.url)))
const { STYLE_ATTR, CSS, mountStyles, observeComposers } = plugin._internal

test('registers under the package name', () => {
  assert.equal(id, 'dsh-mobile-boost')
  assert.deepEqual([...plugin.inject], [])
})

test('scopes mobile effects by device and compact composer rules by available width', () => {
  assert.match(CSS, /^@media \(max-width:768px\),\(pointer:coarse\)\{/)
  assert.match(CSS, /content-visibility:auto/)
  assert.match(CSS, /--dsw-menu-backdrop-filter:none/)
  assert.match(CSS, /touch-action:manipulation/)
  assert.match(CSS, /\[data-composer-dock\]\[data-dsh-compact="true"\]/)
  assert.doesNotMatch(CSS, /scrollbar-width:none/)

  const sizes = new Map()
  let mutate
  const card = { dataset: {}, isConnected: true, hasAttribute: () => false }
  const dock = { dataset: {}, isConnected: true, hasAttribute: () => true, parentElement: {} }
  const dispose = observeComposers({
    body: { querySelectorAll: () => [card, dock] },
    defaultView: {
      ResizeObserver: class {
        constructor(fn) { this.resize = width => fn([{ borderBoxSize: [{ inlineSize: width }] }]) }
        observe(node) { this.node = node; sizes.set(node, this.resize) }
        disconnect() { sizes.delete(this.node) }
      },
      MutationObserver: class {
        constructor(fn) { mutate = fn }
        observe() {}
        disconnect() { mutate = null }
      },
    },
  })
  sizes.get(card)(760)
  sizes.get(dock.parentElement)(800)
  assert.equal(card.dataset.dshCompact, 'true')
  assert.equal(dock.dataset.dshCompact, 'false')
  sizes.get(card)(761)
  assert.equal(card.dataset.dshCompact, 'false')
  dock.isConnected = false
  mutate([{ addedNodes: [] }])
  assert.equal(dock.dataset.dshCompact, undefined)
  dispose()
  assert.equal(card.dataset.dshCompact, undefined)
  assert.equal(sizes.size, 0)
  assert.equal(mutate, null)
})

test('apply registers effect safely and mountStyles cleans up on dispose', () => {
  let effectCount = 0
  plugin.apply({
    effect(fn) {
      effectCount += 1
      fn()
    },
  })
  assert.equal(effectCount, 1)

  const appended = []
  let removed = false
  const fakeDoc = {
    createElement(tag) {
      assert.equal(tag, 'style')
      return {
        dataset: {},
        textContent: '',
        remove() { removed = true },
      }
    },
    head: {
      appendChild(node) { appended.push(node) },
    },
  }
  const dispose = mountStyles(fakeDoc)
  assert.equal(appended.length, 1)
  assert.equal(appended[0].dataset.plugin, STYLE_ATTR)
  assert.equal(appended[0].textContent, CSS)
  assert.equal(removed, false)
  dispose()
  assert.equal(removed, true)
})
