import { describe, expect, it } from 'vitest'
import { approvalTargetsOf } from './approvals'

function toolPart(state: string, approvalId?: string) {
  return {
    type: 'tool-matchJob',
    toolCallId: 'call_1',
    state,
    ...(approvalId ? { approval: { id: approvalId, approved: true } } : {}),
  }
}

describe('approvalTargetsOf', () => {
  it('reads run and tool call from each answered approval (runId::toolCallId)', () => {
    const messages = [
      { role: 'assistant', parts: [toolPart('approval-responded', 'run-a::call_1')] },
      { role: 'assistant', parts: [{ type: 'text', text: 'hi' }, toolPart('approval-responded', 'run::b::call_2')] },
    ]
    expect(approvalTargetsOf(messages)).toEqual([
      { runId: 'run-a', toolCallId: 'call_1' },
      { runId: 'run::b', toolCallId: 'call_2' },
    ])
  })

  it('ignores parts that are not answered approvals', () => {
    const messages = [
      { role: 'user', parts: [{ type: 'text', text: 'run::call' }] },
      { role: 'assistant', parts: [toolPart('approval-requested', 'run::call_1'), toolPart('output-available')] },
    ]
    expect(approvalTargetsOf(messages)).toEqual([])
  })

  it('checks answered approvals in any role, so a reshaped message cannot skip the check', () => {
    const messages = [{ role: 'user', parts: [toolPart('approval-responded', 'run::call_1')] }]
    expect(approvalTargetsOf(messages)).toEqual([{ runId: 'run', toolCallId: 'call_1' }])
  })

  it('tolerates malformed messages', () => {
    expect(approvalTargetsOf([null, 'x', { parts: 'nope' }, { parts: [null] }])).toEqual([])
  })
})
