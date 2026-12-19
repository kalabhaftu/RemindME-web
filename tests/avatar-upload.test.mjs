import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidAvatarUpload, readBoundedRequestBody } from '../src/lib/avatar-upload.ts'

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

test('avatar request body reader accepts chunked content at the byte limit', async () => {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2]))
      controller.enqueue(new Uint8Array([3, 4]))
      controller.close()
    },
  })

  assert.deepEqual(await readBoundedRequestBody(body, 4), new Uint8Array([1, 2, 3, 4]))
})

test('avatar request body reader cancels chunked content once it exceeds the byte limit', async () => {
  let cancelled = false
  const body = new ReadableStream({
    pull(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]))
    },
    cancel() {
      cancelled = true
    },
  })

  assert.equal(await readBoundedRequestBody(body, 2), null)
  assert.equal(cancelled, true)
})
