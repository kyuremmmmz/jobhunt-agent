import { describe, expect, it } from 'vitest';
import type { JobPosting } from '@/entities/job';
import { filterPostings, type PostingsCriteria } from './filterPostings';

const NO_FILTERS: PostingsCriteria = {
  query: '',
  location: '',
  remoteOnly: false,
};

function posting(overrides: Partial<JobPosting>): JobPosting {
  return {
    id: 'p1',
    title: 'Frontend Developer',
    company: 'Acme',
    location: 'Manila, Philippines',
    workMode: null,
    skills: ['react'],
    applyUrl: 'https://example.com/p1',
    postedAt: 0,
    ...overrides,
  };
}

function ids(postings: JobPosting[]): string[] {
  return postings.map((item) => item.id);
}

describe('filterPostings', () => {
  it('matches keyword against title, company, and skills, case-insensitive', () => {
    const postings = [
      posting({ id: 'skill', skills: ['vue'] }),
      posting({ id: 'title', title: 'Vue Engineer' }),
      posting({ id: 'company', company: 'VueSchool' }),
      posting({ id: 'none' }),
    ];

    const result = filterPostings(postings, { ...NO_FILTERS, query: 'VUE' });

    expect(ids(result)).toEqual(['skill', 'title', 'company']);
  });

  it('matches location text', () => {
    const postings = [
      posting({ id: 'cy', location: 'Cyprus' }),
      posting({ id: 'uk', location: 'Remote, United Kingdom' }),
      posting({ id: 'none', location: null }),
    ];

    const result = filterPostings(postings, { ...NO_FILTERS, location: 'cyprus' });

    expect(ids(result)).toEqual(['cy']);
  });

  it('remote only keeps workMode remote, or a null workMode with "remote" in location', () => {
    const postings = [
      posting({ id: 'remote-mode', workMode: 'remote', location: 'Berlin' }),
      posting({ id: 'remote-text', workMode: null, location: 'Remote, United Kingdom' }),
      posting({ id: 'onsite', workMode: 'onsite', location: 'Remote office, Berlin' }),
      posting({ id: 'unknown', workMode: null, location: null }),
    ];

    const result = filterPostings(postings, { ...NO_FILTERS, remoteOnly: true });

    expect(ids(result)).toEqual(['remote-mode', 'remote-text']);
  });

  it('keeps the input order', () => {
    const postings = [
      posting({ id: 'b' }),
      posting({ id: 'a' }),
      posting({ id: 'c' }),
    ];

    expect(ids(filterPostings(postings, NO_FILTERS))).toEqual(['b', 'a', 'c']);
  });
});
