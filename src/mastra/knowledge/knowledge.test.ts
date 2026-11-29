import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { LibSQLStore } from '@mastra/libsql';
import { describe, expect, it } from 'vitest';
import { createKnowledge, userScope } from './index';
import { RESUME_PATH, chatPath, companyPath, slugify } from './pages';

function tempKnowledge() {
  const dir = mkdtempSync(join(tmpdir(), 'brain-'));
  const storage = new LibSQLStore({ id: 'brain-test', url: `file:${join(dir, 'brain.db')}` });
  return createKnowledge(storage);
}

describe('knowledge', () => {
  it('constructs with the declared scopes', () => {
    expect(() => tempKnowledge()).not.toThrow();
  });

  it('stores and reads the resume page', async () => {
    const brain = tempKnowledge();
    const scope = userScope('user_2abc');
    await brain.upsertPage({ scope, path: RESUME_PATH, name: 'Resume', body: '# Ada' });

    const store = await brain.getStorage();
    const [row] = await store.getScopesByAddress([scope]);
    const page = await store.getPageByPath({ scopeId: row.id, path: [RESUME_PATH], read: 'all' });
    expect(page?.body).toBe('# Ada');
  });

  it('refuses to remove the template resume page', async () => {
    const brain = tempKnowledge();
    const scope = userScope('user_2abc');
    await brain.upsertPage({ scope, path: RESUME_PATH, name: 'Resume', body: 'x' });
    await expect(brain.removePage({ scope, path: RESUME_PATH })).rejects.toThrow(/declared in config/);
  });
});

describe('page paths', () => {
  it('slugifies names', () => {
    expect(slugify('Acme, Inc.')).toBe('acme-inc');
    expect(slugify('  --  ')).toBe('unnamed');
    expect(companyPath('Acme, Inc.')).toBe('companies/acme-inc');
    expect(chatPath('t1')).toBe('chats/t1');
  });
});
