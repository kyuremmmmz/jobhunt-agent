import { useState } from 'react';
import {
  useApplicationMutations,
  useApplications,
  type ApplicationDetail,
  type ApplicationStage,
} from '@/entities/application';
import type { NewApplication } from '@/features/add-application';
import { DISPLAY_TIME_ZONE } from '@/shared/config/time';

export type StageFilter = ApplicationStage | 'ALL';

const NO_APPLICATIONS: ApplicationDetail[] = [];

export function useApplicationsPage() {
  const remote = useApplications();
  const mutations = useApplicationMutations();
  const applications = remote.status === 'ready' ? remote.data : NO_APPLICATIONS;
  const [stageFilter, setStageFilter] = useState<StageFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  // Checklist items with a save in flight, as "applicationId:itemId".
  const [savingItems, setSavingItems] = useState<ReadonlySet<string>>(() => new Set());

  const visible = stageFilter === 'ALL' ? applications : applications.filter((a) => a.stage === stageFilter);
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0];

  function report(saved: boolean) {
    setSaveFailed(!saved);
  }

  function setStage(id: string, stage: ApplicationStage): Promise<boolean> {
    return mutations.setStage(id, stage);
  }

  function markSavingItem(key: string, isSaving: boolean) {
    setSavingItems((previous) => {
      const next = new Set(previous);
      if (isSaving) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  async function toggleChecklistItem(id: string, itemId: string) {
    const key = `${id}:${itemId}`;
    const application = applications.find((a) => a.id === id);
    const item = application?.checklist.find((entry) => entry.id === itemId);
    if (!item || savingItems.has(key)) return;

    markSavingItem(key, true);
    report(await mutations.setChecklistItemDone(id, itemId, !item.done));
    markSavingItem(key, false);
  }

  function remove(id: string): Promise<boolean> {
    return mutations.remove(id);
  }

  async function add(application: NewApplication): Promise<boolean> {
    const createdId = await mutations.create(application);
    if (createdId === null) return false;
    setStageFilter('ALL');
    setSelectedId(createdId);
    return true;
  }

  function toggleExpanded(id: string) {
    setSelectedId(id);
    setExpandedId((previous) => (previous === id ? null : id));
  }

  return {
    status: remote.status,
    saveFailed,
    timeZone: DISPLAY_TIME_ZONE,
    total: applications.length,
    visible,
    selected,
    expandedId,
    stageFilter,
    setStageFilter,
    select: setSelectedId,
    toggleExpanded,
    setStage,
    toggleChecklistItem,
    isSavingItem: (id: string, itemId: string) => savingItems.has(`${id}:${itemId}`),
    remove,
    add,
  };
}

export type ApplicationsPageState = ReturnType<typeof useApplicationsPage>;
