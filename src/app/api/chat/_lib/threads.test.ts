import { describe, expect, it, vi } from 'vitest'
import type { StorageThreadType } from '@mastra/core/memory'
vi.mock('../../../../mastra', () => ({ mastra: {} }))

import { isOwnedBy, titleFrom, toThreadSummary } from './threads'

function thread(overrides: Partial<StorageThreadType> = {}): StorageThreadType {
  return {
    id: 't1',
    title: 'Hello',
    resourceId: 'user_1',
    createdAt: new Date(1000),
    updatedAt: new Date(2000),
    ...overrides,
  }
}

describe('titleFrom', () => {
  it('cuts long text to 60 characters', () => {
    expect(titleFrom('a'.repeat(100))).toHaveLength(60)
  })

  it('trims and collapses whitespace', () => {
    expect(titleFrom('  hello \n\n  world\t ')).toBe('hello world')
  })

  it('falls back to New chat when empty', () => {
    expect(titleFrom('   \n ')).toBe('New chat')
  })
})

describe('isOwnedBy', () => {
  it('is false for a missing thread', () => {
    expect(isOwnedBy(null, 'user_1')).toBe(false)
  })

  it('is false for another user', () => {
    expect(isOwnedBy(thread({ resourceId: 'user_2' }), 'user_1')).toBe(false)
  })

  it('is true for the owner', () => {
    expect(isOwnedBy(thread(), 'user_1')).toBe(true)
  })
})

describe('toThreadSummary', () => {
  it('maps id, title and updatedAt in ms', () => {
    expect(toThreadSummary(thread())).toEqual({ id: 't1', title: 'Hello', updatedAt: 2000 })
  })

  it('uses New chat when the title is missing', () => {
    expect(toThreadSummary(thread({ title: undefined })).title).toBe('New chat')
  })
})
