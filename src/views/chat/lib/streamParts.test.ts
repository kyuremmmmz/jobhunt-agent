import { describe, expect, it } from 'vitest';
import { modelSwitchOf, modelSwitchText, tripwireReasonOf } from './streamParts';

describe('tripwireReasonOf', () => {
  it('reads the reason of a data-tripwire part', () => {
    expect(tripwireReasonOf({ type: 'data-tripwire', data: { reason: 'MODEL_RATE_LIMITED' } })).toBe('MODEL_RATE_LIMITED');
  });

  it('is null for other parts or a malformed payload', () => {
    expect(tripwireReasonOf({ type: 'data-model-switch', data: { reason: 'x' } })).toBeNull();
    expect(tripwireReasonOf({ type: 'data-tripwire', data: null })).toBeNull();
    expect(tripwireReasonOf({ type: 'data-tripwire', data: { reason: 3 } })).toBeNull();
  });
});

describe('modelSwitchOf', () => {
  it('reads a data-model-switch part', () => {
    expect(modelSwitchOf({ type: 'data-model-switch', data: { from: 'Google Gemini', to: 'OpenAI' } })).toEqual({
      from: 'Google Gemini',
      to: 'OpenAI',
    });
  });

  it('is null for other parts or a malformed payload', () => {
    expect(modelSwitchOf({ type: 'text' })).toBeNull();
    expect(modelSwitchOf({ type: 'data-model-switch', data: { from: 'Google Gemini' } })).toBeNull();
  });
});

describe('modelSwitchText', () => {
  it('uses the controller-ruled copy', () => {
    expect(modelSwitchText({ from: 'Google Gemini', to: 'OpenAI' })).toBe(
      "Switched to OpenAI — Google Gemini didn't respond or is out of quota.",
    );
  });
});
