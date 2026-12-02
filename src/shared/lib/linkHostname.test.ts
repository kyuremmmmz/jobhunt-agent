import { describe, expect, it } from 'vitest';
import { linkHostname } from './linkHostname';

describe('linkHostname', () => {
  it('returns the host without www', () => {
    expect(linkHostname('https://www.linkedin.com/in/someone')).toBe('linkedin.com');
  });

  it('keeps other subdomains', () => {
    expect(linkHostname('https://jobs.example.com/apply?id=1')).toBe('jobs.example.com');
  });

  it('returns null for a URL it cannot parse', () => {
    expect(linkHostname('not a url')).toBeNull();
  });

  it('returns null for a URL with no host', () => {
    expect(linkHostname('mailto:someone@example.com')).toBeNull();
  });
});
