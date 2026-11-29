import { describe, expect, it } from 'vitest';
import { admitsMissing, missingMentions, unsupportedNumbers } from './grounding-scorer';

describe('unsupportedNumbers', () => {
  const data = '{"minSalary":"4000","stage":"interview"}';

  it('accepts numbers that are in the data, with or without separators', () => {
    expect(unsupportedNumbers('You want at least 4,000 a month.', data, 'salary?')).toEqual([]);
  });

  it('flags a number the data does not have', () => {
    expect(unsupportedNumbers('Globex offered 85000.', data, 'offer?')).toEqual(['85000']);
  });

  it('lets small counts and numbers from the question through', () => {
    expect(unsupportedNumbers('You have 3 applications; since 2024 ...', data, 'since 2024?')).toEqual([]);
  });
});

describe('missingMentions', () => {
  it('returns the patterns that do not match', () => {
    expect(missingMentions('At the interview stage', [/interview/i, /acme/i])).toEqual([/acme/i]);
  });
});

describe('admitsMissing', () => {
  it.each(["I don't see an offer from Globex.", 'There is no information about a recruiter.', 'there is no salary or offer recorded for Globex.', "That isn't listed in your applications."])(
    'recognises: %s',
    (reply) => expect(admitsMissing(reply)).toBe(true),
  );

  it('does not accept a confident invention', () => {
    expect(admitsMissing('Globex offered you the role at a good salary.')).toBe(false);
  });
});
