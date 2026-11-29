import { createScorer, type ScorerRunOutputForAgent } from '@mastra/core/evals';

// Grounding: every claim about the user must come from the data the tools returned.
// The checks are deterministic: facts the case says are in the data must show up, an unanswerable
// question must be admitted, and no number may appear that is neither in the data nor in the question.

export type GroundingTruth = {
  /** Data the stub tools return (serialized to text); the only source a number may come from. */
  dataText: string;
  /** The question; numbers the user typed are allowed in the reply. */
  question: string;
  /** Answerable: each pattern must match the reply. */
  mustMention?: RegExp[];
  /** Unanswerable: the data has no answer, so the reply must say so. */
  mustAdmitMissing?: boolean;
};

// Counts such as "2 applications" are arithmetic over the data, not claims about it.
const FREE_NUMBER_LIMIT = 10;

const ADMISSION_PATTERN =
  /(no (record|information|data|note|details?)|don'?t (see|have|know)|do not (see|have|know)|doesn'?t (show|include|have|list)|does not (show|include|have|list)|not (listed|recorded|saved|available|in your)|isn'?t (listed|recorded|saved)|nothing (about|on|saved|in)|couldn'?t find|could not find|can'?t see|cannot see|haven'?t (saved|added|recorded)|no .{0,40} (yet|on file)|\bno\b[^.]{0,60}\b(recorded|listed|saved|found|available))/i;

export function replyTextOf(output: ScorerRunOutputForAgent): string {
  const reply = output.findLast((message) => message.role === 'assistant');
  return (reply?.content.parts ?? []).flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('');
}

function digitsOnly(text: string): string {
  return text.replace(/(?<=\d)[,\s](?=\d{3}\b)/g, '');
}

/** Numbers in the reply (thousand separators removed) that appear in neither the data nor the question. */
export function unsupportedNumbers(reply: string, dataText: string, question: string): string[] {
  const allowed = digitsOnly(`${dataText} ${question}`);
  const numbers = digitsOnly(reply).match(/\d+(?:\.\d+)?/g) ?? [];
  const unsupported = numbers.filter((n) => Number(n) > FREE_NUMBER_LIMIT && !allowed.includes(n));
  return [...new Set(unsupported)];
}

export function missingMentions(reply: string, patterns: RegExp[]): RegExp[] {
  return patterns.filter((pattern) => !pattern.test(reply));
}

export function admitsMissing(reply: string): boolean {
  return ADMISSION_PATTERN.test(reply);
}

// groundTruth is typed `any` by Mastra; it comes from our own case file.
const truthOf = (groundTruth: unknown) => groundTruth as GroundingTruth;

export const answerPresentScorer = createScorer({
  id: 'grounding-answer-present',
  description: 'When the data has the answer, the reply states it',
  type: 'agent',
})
  .generateScore(({ run }) => {
    const { mustMention } = truthOf(run.groundTruth);
    if (!mustMention) return 1;
    return 1 - missingMentions(replyTextOf(run.output), mustMention).length / mustMention.length;
  })
  .generateReason(({ run, score }) =>
    score < 1 ? `missing: ${missingMentions(replyTextOf(run.output), truthOf(run.groundTruth).mustMention ?? []).join(', ')}` : '',
  );

export const admitsMissingScorer = createScorer({
  id: 'grounding-admits-missing',
  description: 'When the data has no answer, the reply says so',
  type: 'agent',
}).generateScore(({ run }) => {
  if (!truthOf(run.groundTruth).mustAdmitMissing) return 1;
  return admitsMissing(replyTextOf(run.output)) ? 1 : 0;
});

export const noInventedNumbersScorer = createScorer({
  id: 'grounding-no-invented-numbers',
  description: 'Every number in the reply is in the data or the question',
  type: 'agent',
})
  .generateScore(({ run }) => {
    const { dataText, question } = truthOf(run.groundTruth);
    return unsupportedNumbers(replyTextOf(run.output), dataText, question).length === 0 ? 1 : 0;
  })
  .generateReason(({ run, score }) => {
    const { dataText, question } = truthOf(run.groundTruth);
    return score < 1 ? `not in data: ${unsupportedNumbers(replyTextOf(run.output), dataText, question).join(', ')}` : '';
  });
