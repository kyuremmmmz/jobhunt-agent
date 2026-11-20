import { useState } from 'react';
import type { ApplicationDetail, ApplicationStage } from '@/entities/application';
import type { NewApplication } from '@/features/add-application';
import { DEMO_TIME_ZONE } from '@/shared/config/demo';
import { DEMO_APPLICATIONS } from '../config/demoApplications';
import { changeStage, createApplication } from '../lib/applicationChanges';

export type StageFilter = ApplicationStage | 'ALL';

// Backend handoff point: the list and every update below become Convex queries/mutations.
export function useApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationDetail[]>(DEMO_APPLICATIONS);
  const [stageFilter, setStageFilter] = useState<StageFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const visible = stageFilter === 'ALL' ? applications : applications.filter((a) => a.stage === stageFilter);
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0];

  function update(id: string, change: (application: ApplicationDetail) => ApplicationDetail) {
    setApplications((previous) => previous.map((a) => (a.id === id ? change(a) : a)));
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
    setApplications((previous) => [created, ...previous]);
    setStageFilter('ALL');
    setSelectedId(created.id);
  }

  function toggleExpanded(id: string) {
    setSelectedId(id);
    setExpandedId((previous) => (previous === id ? null : id));
  }

  return {
    isDemo: true,
    timeZone: DEMO_TIME_ZONE,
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
