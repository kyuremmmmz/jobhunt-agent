import type { ModelWithRetries } from "@mastra/core/agent";
import { UnicodeNormalizer } from "@mastra/core/processors";
import { InjectionGuard } from "./injectionGuard";

export const guardRailNormalizer = new UnicodeNormalizer({
    stripControlChars: true,
    collapseWhitespace: true,
});

/** Builds the injection guard for one request, trying the user's guard models in key order. */
export function createInjectionGuard(models: ModelWithRetries[]): InjectionGuard {
    return new InjectionGuard({
        models,
        threshold: 0.8,
        detectionTypes: ['prompt-injection', 'jailbreak', 'malicious-prompt', 'system-override', 'injection'],
    });
}
