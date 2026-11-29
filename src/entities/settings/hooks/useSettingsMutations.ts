'use client';

import { useMutation } from 'convex/react';
import { api, type StorageId } from '@/shared/api/convex';
import { resumeContentType } from '../lib/resumeContentType';
import type { ResumeUploadOutcome, SettingsInput } from '../model/types';

type UploadResponse = {
  storageId: StorageId;
};

export type SettingsMutations = {
  /** Resolves to false when the settings couldn't be saved. */
  save: (input: SettingsInput) => Promise<boolean>;
  uploadResume: (file: File) => Promise<ResumeUploadOutcome>;
  /** Resolves to false when the resume couldn't be removed. */
  removeResume: () => Promise<boolean>;
};

export function useSettingsMutations(): SettingsMutations {
  const saveMutation = useMutation(api.settings.mutations.save);
  const uploadUrlMutation = useMutation(api.settings.mutations.generateResumeUploadUrl);
  const setResumeMutation = useMutation(api.settings.mutations.setResume);
  const removeResumeMutation = useMutation(api.settings.mutations.removeResume);

  async function save(input: SettingsInput): Promise<boolean> {
    try {
      return (await saveMutation(input)).ok;
    } catch {
      return false;
    }
  }

  // Convex upload flow: short-lived URL → POST the file → record its storage id.
  async function uploadResume(file: File): Promise<ResumeUploadOutcome> {
    try {
      const uploadUrl = await uploadUrlMutation({});
      if (!uploadUrl.ok) return 'failed';

      const response = await fetch(uploadUrl.data, {
        method: 'POST',
        headers: { 'Content-Type': resumeContentType(file) },
        body: file,
      });
      if (!response.ok) return 'failed';

      const { storageId }: UploadResponse = await response.json();
      const saved = await setResumeMutation({ storageId, fileName: file.name });
      if (saved.ok) return 'saved';
      return saved.error === 'INVALID_FILE' ? 'invalid' : 'failed';
    } catch {
      return 'failed';
    }
  }

  async function removeResume(): Promise<boolean> {
    try {
      return (await removeResumeMutation({})).ok;
    } catch {
      return false;
    }
  }

  return { save, uploadResume, removeResume };
}
