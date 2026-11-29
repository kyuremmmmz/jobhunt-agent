import { useState } from 'react';
import { useApplications, type ApplicationDetail, type ApplicationStage } from '@/entities/application';
import type { NewApplication } from '@/features/add-application';
import { DISPLAY_TIME_ZONE } from '@/shared/config/time';
import { changeStage, createApplication } from '../lib/applicationChanges';

export type StageFilter = ApplicationStage | 'ALL';

type ApplicationsChange = (previous: ApplicationDetail[]) => ApplicationDetail[];

const NO_APPLICATIONS: ApplicationDetail[] = [];

export function useApplicationsPage() {
  const remote = useApplications();
  const loaded = remote.status === 'ready' ? remote.data : NO_APPLICATIONS;
  // Edits aren't stored yet: they last for this visit, starting from the real list.
  const [edited, setEdited] = useState<ApplicationDetail[] | null>(null);
  const applications = edited ?? loaded;
  const [stageFilter, setStageFilter] = useState<StageFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visible = stageFilter === 'ALL' ? applications : applications.filter((a) => a.stage === stageFilter);
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0];

  function edit(change: ApplicationsChange) {
    setEdited((previous) => change(previous ?? loaded));
  }

  function update(id: string, change: (application: ApplicationDetail) => ApplicationDetail) {
    edit((previous) => previous.map((a) => (a.id === id ? change(a) : a)));
  }

  function setStage(id: string, stage: ApplicationStage) {
    update(id, (a) => changeStage(a, stage, new Date().toISOString()));
  }

  function toggleChecklistItem(id: string, itemId: string) {
    update(id, (a) => ({
      ...a,
      checklist: a.checklist.map((item) => (item.id === itemId ? { ...item, done: !item.done } : item)),
    }));
  }

  function add(application: NewApplication) {
    const created = createApplication(application, new Date().toISOString());
    edit((previous) => [created, ...previous]);
    setStageFilter('ALL');
    setSelectedId(created.id);
  }

  function toggleExpanded(id: string) {
    setSelectedId(id);
    setExpandedId((previous) => (previous === id ? null : id));
  }

  return {
    status: remote.status,
    hasUnsavedEdits: edited !== null,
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
    add,
  };
}

export type ApplicationsPageState = ReturnType<typeof useApplicationsPage>;
