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

  const visible = stageFilter === 'ALL' ? applications : applications.filter((a) => a.stage === stageFilter);
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0];

  function report(saved: boolean) {
    setSaveFailed(!saved);
  }

  function setStage(id: string, stage: ApplicationStage) {
    void mutations.setStage(id, stage).then(report);
  }

  function toggleChecklistItem(id: string, itemId: string) {
    const application = applications.find((a) => a.id === id);
    const item = application?.checklist.find((entry) => entry.id === itemId);
    if (!item) return;
    void mutations.setChecklistItemDone(id, itemId, !item.done).then(report);
  }

  function remove(id: string) {
    void mutations.remove(id).then(report);
  }

  async function add(application: NewApplication) {
    const createdId = await mutations.create(application);
    report(createdId !== null);
    if (createdId === null) return;
    setStageFilter('ALL');
    setSelectedId(createdId);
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
    remove,
    add,
  };
}

export type ApplicationsPageState = ReturnType<typeof useApplicationsPage>;
