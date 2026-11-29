/** Payload of a `data-model-switch` part: provider labels, e.g. from "Google Gemini" to "OpenAI". */
export type ModelSwitchData = {
  from: string;
  to: string;
};

/** The fields of a `data-tripwire` part the chat reads. */
export type TripwireData = {
  reason: string;
};
