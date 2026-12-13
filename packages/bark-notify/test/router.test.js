import assert from 'node:assert/strict'
import test from 'node:test'
import { formatRouterOwnerNotification } from '../lib/index.js'

test('router display names honor hidden content on the lock screen', () => {
  const event = {
    title: 'private fallback', content: 'private summary',
    display: { title: 'private name · DP-1', subtitle: 'private project', status: 'error' },
  }
  const visible = formatRouterOwnerNotification(event, true)
  assert.equal(visible.title, 'private name · DP-1｜执行出错')
  assert.equal(visible.content, 'private project')
  const hidden = formatRouterOwnerNotification(event, false)
  assert.doesNotMatch(hidden.title + hidden.content, /private|DP-1/)
})
