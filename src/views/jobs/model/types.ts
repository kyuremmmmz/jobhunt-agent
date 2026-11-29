export type SentinelButton = {
  label: string;
  isBusy: boolean;
};

export type SentinelView = {
  button: SentinelButton | null;
  endText: string | null;
};
