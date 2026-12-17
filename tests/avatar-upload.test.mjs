import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidAvatarUpload } from '../src/lib/avatar-upload.ts'

function makeImage({ type = 'image/png', size = 12 } = {}) {
  return new File([new Uint8Array(size)], 'avatar.png', { type })
}

test('avatar upload accepts supported, non-empty image files up to 5 MB', () => {
  assert.equal(isValidAvatarUpload(makeImage()), true)
  assert.equal(isValidAvatarUpload(makeImage({ type: 'image/webp', size: 5 * 1024 * 1024 })), true)
})

test('avatar upload rejects absent, empty, oversized, and non-image files', () => {
  assert.equal(isValidAvatarUpload(null), false)
  assert.equal(isValidAvatarUpload(makeImage({ size: 0 })), false)
  assert.equal(isValidAvatarUpload(makeImage({ size: 5 * 1024 * 1024 + 1 })), false)
  assert.equal(isValidAvatarUpload(makeImage({ type: 'image/svg+xml' })), false)
  assert.equal(isValidAvatarUpload(makeImage({ type: 'text/plain' })), false)
})
