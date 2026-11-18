import { PromptInjectionDetector, UnicodeNormalizer } from "@mastra/core/processors";

export const guardRailNormalizer = new UnicodeNormalizer({
    stripControlChars: true,
    collapseWhitespace: true,
});

export const promptInjectionGuard = new PromptInjectionDetector({
    model: 'google/gemini-3.8-flash',
    threshold: 0.8,
    strategy: 'rewrite',
    errorStrategy: 'strict',
    detectionTypes: ['prompt-injection', 'jailbreak', 'malicious-prompt', 'system-override', 'injection'],
})