import { describe, expect, it } from 'vitest';
import { resumeContentType } from './resumeContentType';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

describe('resumeContentType', () => {
  it("keeps the browser's type when it has one", () => {
    expect(resumeContentType({ name: 'resume.pdf', type: 'application/pdf' })).toBe('application/pdf');
  });

  it('works the type out from the extension when the browser gives none', () => {
    expect(resumeContentType({ name: 'Resume.DOCX', type: '' })).toBe(DOCX);
    expect(resumeContentType({ name: 'resume.doc', type: '' })).toBe('application/msword');
    expect(resumeContentType({ name: 'resume.pdf', type: '' })).toBe('application/pdf');
  });

  it('falls back to a generic type the server will reject', () => {
    expect(resumeContentType({ name: 'resume.txt', type: '' })).toBe('application/octet-stream');
  });
});
