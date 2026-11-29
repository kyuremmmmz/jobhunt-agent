import { useState } from 'react';
import {
  useBrainResume,
  useSettings,
  useSettingsMutations,
  type NotificationKey,
  type Settings,
  type SettingsInput,
  type WorkArrangement,
} from '@/entities/settings';
import { EMPTY_SETTINGS, RESUME_MAX_BYTES } from '../config/settingsOptions';
import { hasErrors, isSameSettings, validateSettings } from '../lib/validateSettings';
import type { ResumeState, SaveState, SettingsErrors } from '../model/types';

type TextField = 'fullName' | 'headline' | 'location' | 'targetRoles' | 'preferredLocations' | 'minSalary';

function toInput(settings: Settings): SettingsInput {
  return {
    fullName: settings.fullName,
    headline: settings.headline,
    location: settings.location,
    targetRoles: settings.targetRoles,
    preferredLocations: settings.preferredLocations,
    arrangements: settings.arrangements,
    minSalary: settings.minSalary,
    notifications: settings.notifications,
  };
}

export function useSettingsForm() {
  const remote = useSettings();
  const mutations = useSettingsMutations();
  const brainResume = useBrainResume();
  const saved = remote.status === 'ready' ? (remote.data ?? EMPTY_SETTINGS) : EMPTY_SETTINGS;
  // Unsaved edits. The resume always comes from Convex because it uploads on its own.
  const [draft, setDraft] = useState<Settings | null>(null);
  const values: Settings = { ...(draft ?? saved), resume: saved.resume };
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [isSaveConfirmOpen, setSaveConfirmOpen] = useState(false);
  const [resumeState, setResumeState] = useState<ResumeState>('idle');
  // A picked file waiting for "Replace resume?" to be confirmed.
  const [replacement, setReplacement] = useState<File | null>(null);

  function update(patch: Partial<Settings>) {
    setDraft((previous) => ({ ...(previous ?? saved), ...patch }));
    setSaveState('idle');
  }

  function setField(key: TextField, value: string) {
    update({ [key]: value });
  }

  function toggleArrangement(arrangement: WorkArrangement, checked: boolean) {
    const others = values.arrangements.filter((item) => item !== arrangement);
    update({ arrangements: checked ? [...others, arrangement] : others });
  }

  function setNotification(key: NotificationKey, enabled: boolean) {
    update({ notifications: { ...values.notifications, [key]: enabled } });
  }

  async function uploadResume(file: File): Promise<boolean> {
    const outcome = await mutations.uploadResume(file);
    setResumeState(outcome === 'saved' ? 'idle' : outcome);
    if (outcome !== 'saved') return false;
    // The upload already succeeded; the assistant's copy is best effort and shows its own status.
    void brainResume.sync();
    return true;
  }

  /** A first resume uploads at once; replacing one asks first. */
  function pickResume(file: File) {
    if (file.size > RESUME_MAX_BYTES) {
      setResumeState('invalid');
      return;
    }
    if (values.resume) {
      setReplacement(file);
      return;
    }
    setResumeState('uploading');
    void uploadResume(file);
  }

  function confirmReplace(): Promise<boolean> {
    if (!replacement) return Promise.resolve(false);
    return uploadResume(replacement);
  }

  function setReplaceOpen(open: boolean) {
    if (!open) setReplacement(null);
  }

  async function removeResume(): Promise<boolean> {
    const isRemoved = await mutations.removeResume();
    if (isRemoved) void brainResume.clear();
    return isRemoved;
  }

  /** Validates first; only a valid form opens "Save your profile?". */
  function requestSave() {
    const nextErrors = validateSettings(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSaveState('invalid');
      return;
    }
    setSaveConfirmOpen(true);
  }

  async function confirmSave(): Promise<boolean> {
    const isSaved = await mutations.save(toInput(values));
    if (!isSaved) return false;
    setDraft(null);
    setSaveState('saved');
    return true;
  }

  function discard(): Promise<boolean> {
    setDraft(null);
    setErrors({});
    setSaveState('idle');
    return Promise.resolve(true);
  }

  return {
    status: remote.status,
    values,
    errors,
    saveState,
    resumeState,
    brainResume: brainResume.state,
    retryBrainResume: brainResume.sync,
    isDirty: !isSameSettings(values, saved),
    isSaveConfirmOpen,
    setSaveConfirmOpen,
    replacement,
    setField,
    toggleArrangement,
    setNotification,
    pickResume,
    confirmReplace,
    setReplaceOpen,
    removeResume,
    requestSave,
    confirmSave,
    discard,
  };
}

export type SettingsFormState = ReturnType<typeof useSettingsForm>;
