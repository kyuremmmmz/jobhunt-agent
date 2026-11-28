import { describe, expect, it, vi } from 'vitest';
import { saveMatchQuietly } from './match-job-tool';
import type { JobMatch } from '../../shared/schemas/job-match';

const match = { score: 80 } as unknown as JobMatch;

describe('saveMatchQuietly', () => {
  it('skips saving when there is no token', async () => {
    const save = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(saveMatchQuietly(match, async () => null, save)).resolves.toBeUndefined();
    expect(save).not.toHaveBeenCalled();
  });

  it('skips saving when no token getter is provided', async () => {
    const save = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await saveMatchQuietly(match, undefined, save);
    expect(save).not.toHaveBeenCalled();
  });

  it('does not throw when the save is rejected as unauthenticated', async () => {
    const save = vi.fn().mockResolvedValue({ ok: false, error: 'UNAUTHENTICATED' });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(saveMatchQuietly(match, async () => 't', save)).resolves.toBeUndefined();
  });

  it('does not throw when the save throws', async () => {
    const save = vi.fn().mockRejectedValue(new Error('boom'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(saveMatchQuietly(match, async () => 't', save)).resolves.toBeUndefined();
  });

  it('does not throw when the token getter throws', async () => {
    const save = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(
      saveMatchQuietly(match, async () => { throw new Error('x'); }, save),
    ).resolves.toBeUndefined();
    expect(save).not.toHaveBeenCalled();
  });

  it('saves once with the match and token', async () => {
    const save = vi.fn().mockResolvedValue({ ok: true, data: 'id' });
    await saveMatchQuietly(match, async () => 't', save);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith('t', { match });
  });
});
