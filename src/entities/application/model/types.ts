export type ApplicationStage =
  | 'SAVED'
  | 'PREPARING'
  | 'APPLIED'
  | 'SCREENING'
  | 'INTERVIEWING'
  | 'OFFER'
  | 'CLOSED';

export type ApplicationSummary = {
  id: string;
  role: string;
  company: string;
  stage: ApplicationStage;
};

export type Interview = {
  id: string;
  title: string;
  company: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
};
