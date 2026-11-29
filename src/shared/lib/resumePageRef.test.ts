import { describe, expect, it } from 'vitest';
import { isResumePageRef } from './resumePageRef';

describe('isResumePageRef', () => {
  it.each(['resource:user_1#resume', 'resource:user_1#resume/', '  resource:user_1#resume ', 'resume', 'Resume', 'RESUME'])(
    'matches the resume page by path or name: %s',
    (ref) => {
      expect(isResumePageRef(ref)).toBe(true);
    },
  );

  it.each(['resource:user_1#companies/resume', 'resource:user_1#resume/notes', 'companies/acme', 'resume-tips', '', undefined, 42])(
    'leaves other pages alone: %s',
    (ref) => {
      expect(isResumePageRef(ref)).toBe(false);
    },
  );
});
