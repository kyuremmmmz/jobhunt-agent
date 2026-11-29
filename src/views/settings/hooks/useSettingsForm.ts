import { useState } from 'react';
import { EMPTY_SETTINGS } from '../config/settingsOptions';
import { hasErrors, isSameSettings, validateSettings } from '../lib/validateSettings';
import type { NotificationKey, Settings, SettingsErrors, WorkArrangement } from '../model/types';

type SaveState = 'idle' | 'saved' | 'invalid';

// Not stored yet: values live in component state and reset on reload.
export function useSettingsForm() {
  const [saved, setSaved] = useState<Settings>(EMPTY_SETTINGS);
  const [values, setValues] = useState<Settings>(EMPTY_SETTINGS);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saveState, setSaveState] = useState<SaveState>('idle');

  function update(patch: Partial<Settings>) {
    setValues((previous) => ({ ...previous, ...patch }));
    setSaveState('idle');
  }

  function setField(key: 'fullName' | 'headline' | 'location' | 'targetRoles' | 'preferredLocations' | 'minSalary', value: string) {
    update({ [key]: value });
  }

  function toggleArrangement(arrangement: WorkArrangement, checked: boolean) {
    const others = values.arrangements.filter((item) => item !== arrangement);
    update({ arrangements: checked ? [...others, arrangement] : others });
  }

  function setNotification(key: NotificationKey, enabled: boolean) {
    update({ notifications: { ...values.notifications, [key]: enabled } });
  }

  function replaceResume(file: File) {
    update({ resume: { fileName: file.name, updatedAt: new Date().toISOString() } });
  }

  function save() {
    const nextErrors = validateSettings(values);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) {
      setSaveState('invalid');
      return;
    }
    setSaved(values);
    setSaveState('saved');
  }

  function discard() {
    setValues(saved);
    setErrors({});
    setSaveState('idle');
  }

  return {
    values,
    errors,
    saveState,
    isDirty: !isSameSettings(values, saved),
    setField,
    toggleArrangement,
    setNotification,
    replaceResume,
    save,
    discard,
  };
}

export type SettingsFormState = ReturnType<typeof useSettingsForm>;
