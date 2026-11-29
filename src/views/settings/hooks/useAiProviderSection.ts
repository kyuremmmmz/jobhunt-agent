import { useState } from 'react';
import {
  useModelKeys,
  type AddKeyOutcome,
  type ModelKeysState,
  type ModelProvider,
  type PublicModelKey,
} from '@/entities/model-key';
import { MAX_MODEL_KEYS, MODEL_PROVIDERS } from '@/shared/config/modelProviders';

const PROVIDERS = Object.keys(MODEL_PROVIDERS) as ModelProvider[];

/** Outcomes that keep "Save this key?" open with a reason. */
type SaveFailure = Exclude<AddKeyOutcome, 'saved' | 'rejected'>;

const SAVE_ERROR_TEXT: Record<SaveFailure, string> = {
  duplicate: 'You already saved a key for this provider. Remove it first to replace it.',
  limit: `You can save up to ${MAX_MODEL_KEYS} keys. Remove one first.`,
  failed: "Couldn't save. Check your connection and try again.",
};

type AddFormErrors = Partial<Record<'provider' | 'apiKey', string>>;

function savedKeys(keys: ModelKeysState): PublicModelKey[] {
  return keys.status === 'ready' ? keys.data : [];
}

/** State for Settings → AI provider: the saved keys in order plus the Add key form. */
export function useAiProviderSection() {
  const modelKeys = useModelKeys();
  const saved = savedKeys(modelKeys.keys);
  const availableProviders = PROVIDERS.filter((provider) => !saved.some((key) => key.provider === provider));
  const canAdd = modelKeys.keys.status === 'ready' && saved.length < MAX_MODEL_KEYS && availableProviders.length > 0;

  const [pickedProvider, setPickedProvider] = useState<ModelProvider | null>(null);
  // The key lives only in this form field: sent once on save, then cleared.
  const [apiKey, setApiKey] = useState('');
  const [errors, setErrors] = useState<AddFormErrors>({});
  const [isSaveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [saveErrorText, setSaveErrorText] = useState(SAVE_ERROR_TEXT.failed);

  // A provider saved meanwhile (or never picked) falls back to the first one still free.
  const provider = pickedProvider && availableProviders.includes(pickedProvider) ? pickedProvider : (availableProviders[0] ?? null);

  function pickProvider(next: ModelProvider) {
    setPickedProvider(next);
    setErrors({});
  }

  function changeApiKey(value: string) {
    setApiKey(value);
    setErrors({});
  }

  /** Checks the form first; only a filled-in form opens "Save this key?". */
  function requestSave() {
    if (!provider) {
      setErrors({ provider: 'Choose a provider.' });
      return;
    }
    if (!apiKey.trim()) {
      setErrors({ apiKey: 'Paste your API key.' });
      return;
    }
    setSaveConfirmOpen(true);
  }

  /**
   * Resolves to true when the dialog is done: the key was saved, or the provider rejected it (the
   * form then says so next to the key field). Other failures keep the dialog open with the reason.
   */
  async function confirmSave(): Promise<boolean> {
    if (!provider) return false;
    const outcome = await modelKeys.add({ provider, apiKey: apiKey.trim() });
    if (outcome === 'saved') {
      setApiKey('');
      setPickedProvider(null);
      return true;
    }
    if (outcome === 'rejected') {
      setErrors({ apiKey: `That key was rejected by ${MODEL_PROVIDERS[provider].label}.` });
      return true;
    }
    setSaveErrorText(SAVE_ERROR_TEXT[outcome]);
    return false;
  }

  return {
    keys: modelKeys.keys,
    reload: modelKeys.reload,
    remove: modelKeys.remove,
    move: modelKeys.move,
    canAdd,
    availableProviders,
    provider,
    apiKey,
    errors,
    isSaveConfirmOpen,
    setSaveConfirmOpen,
    saveErrorText,
    pickProvider,
    changeApiKey,
    requestSave,
    confirmSave,
  };
}

export type AiProviderSectionState = ReturnType<typeof useAiProviderSection>;
