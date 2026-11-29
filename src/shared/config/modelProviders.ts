import type { ModelProvider, ProviderConfig } from '../model/modelKey';

export const MAX_MODEL_KEYS = 3;

export const MODEL_PROVIDERS: Record<ModelProvider, ProviderConfig> = {
  google: {
    label: 'Google Gemini',
    chatModel: 'google/gemini-3.8-flash',
    guardModel: 'google/gemini-3.8-flash',
    keyHint: 'Create a key in Google AI Studio (aistudio.google.com/apikey).',
  },
  anthropic: {
    label: 'Anthropic Claude',
    chatModel: 'anthropic/claude-sonnet-5-5',
    guardModel: 'anthropic/claude-haiku-5-5',
    keyHint: 'Create a key in the Anthropic Console (console.anthropic.com).',
  },
  openai: {
    label: 'OpenAI',
    chatModel: 'openai/gpt-6.1-sol',
    guardModel: 'openai/gpt-5-4-mini',
    keyHint: 'Create a key at platform.openai.com/api-keys.',
  },
};
