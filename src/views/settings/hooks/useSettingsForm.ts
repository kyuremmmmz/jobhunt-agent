import { useState } from 'react';
import {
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
  const saved = remote.status === 'ready' ? (remote.data ?? EMPTY_SETTINGS) : EMPTY_SETTINGS;
  // Unsaved edits. The resume always comes from Convex because it uploads on its own.
  const [draft, setDraft] = useState<Settings | null>(null);
  const values: Settings = { ...(draft ?? saved), resume: saved.resume };
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [resumeState, setResumeState] = useState<ResumeState>('idle');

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

  async function replaceResume(file: File) {
    if (file.size > RESUME_MAX_BYTES) {
      setResumeState('invalid');
      return;
    }
    setResumeState('uploading');
    const outcome = await mutations.uploadResume(file);
    setResumeState(outcome === 'saved' ? 'idle' : outcome);
  }

  async function removeResume() {
    setResumeState('removing');
    const isRemoved = await mutations.removeResume();
    setResumeState(isRemoved ? 'idle' : 'removeFailed');
  }

  async function save() {
    const nextErrors = validateSettings(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSaveState('invalid');
      return;
    }

    setSaveState('saving');
    const isSaved = await mutations.save(toInput(values));
    if (!isSaved) {
      setSaveState('failed');
      return;
    }
    setDraft(null);
    setSaveState('saved');
  }

  function discard() {
    setDraft(null);
    setErrors({});
    setSaveState('idle');
  }

  return {
    status: remote.status,
    values,
    errors,
    saveState,
    resumeState,
    isDirty: !isSameSettings(values, saved),
    setField,
    toggleArrangement,
    setNotification,
    replaceResume,
    removeResume,
    save,
    discard,
  };
}

export type SettingsFormState = ReturnType<typeof useSettingsForm>;
