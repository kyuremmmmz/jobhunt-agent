import type { ModelWithRetries } from "@mastra/core/agent";
import type { MastraModelConfig } from "@mastra/core/llm";
import { PromptInjectionDetector, UnicodeNormalizer } from "@mastra/core/processors";

export const guardRailNormalizer = new UnicodeNormalizer({
    stripControlChars: true,
    collapseWhitespace: true,
});

/** Builds the injection guard for one request, trying the user's guard models in key order. */
export function createInjectionGuard(models: ModelWithRetries[]): PromptInjectionDetector {
    // The detector forwards `model` to an inner Agent, which accepts a fallback list.
    // Its type says MastraModelConfig as of @mastra/core 1.83; normalizer.test.ts pins the
    // fallback behavior so an upgrade that breaks it fails loudly.
    const fallbackModels = models as unknown as MastraModelConfig;
    return new PromptInjectionDetector({
        model: fallbackModels,
        threshold: 0.8,
        strategy: 'rewrite',
        errorStrategy: 'strict',
        lastMessageOnly: true,
        detectionTypes: ['prompt-injection', 'jailbreak', 'malicious-prompt', 'system-override', 'injection'],
    });
}
