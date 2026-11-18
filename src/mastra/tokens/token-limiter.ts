import { TokenLimiterProcessor } from "@mastra/core/processors";

export const tokenLimiter = new TokenLimiterProcessor({
    limit: 5000,
    trimMode: 'best-fit',
    strategy: 'abort',
    countMode: 'cumulative'
});