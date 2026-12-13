import { resolve } from 'node:path';

export type SizeTier = 'trivial' | 'small' | 'standard' | 'large';
export type AmbiguityLevel = 'none' | 'low' | 'medium' | 'high';
export type TaskIntent = 'feature' | 'bugfix' | 'refactor';

export interface SizeSignals {
    intent?: TaskIntent;
    filesTouched: number;
    hasContractOrDepChange: boolean;
    designAmbiguity: AmbiguityLevel;
    rootCauseKnown?: boolean;
    touchesSecurity?: boolean;
    touchesPublicApi?: boolean;
}

export interface SizeClassification {
    intent: TaskIntent;
    tier: SizeTier;
    lane: 'fast' | 'debug' | 'full';
    entrySkill: 'only-one-flash' | 'only-one-debug' | 'only-one-idea' | 'only-one-plan';
    humanGates: 1 | 2;
    phases: string[];
    reason: string;
}

const TIER_ORDER: SizeTier[] = ['trivial', 'small', 'standard', 'large'];

function maxTier(a: SizeTier, b: SizeTier): SizeTier {
    return TIER_ORDER.indexOf(a) >= TIER_ORDER.indexOf(b) ? a : b;
}

export function classifyTaskSize(signals: SizeSignals): SizeClassification {
    if (!Number.isFinite(signals.filesTouched) || signals.filesTouched < 0) {
        throw new Error(`Invalid filesTouched: ${signals.filesTouched}. Must be >= 0.`);
    }

    const intent: TaskIntent = signals.intent ?? 'feature';
    let tier: SizeTier = 'trivial';
    if (signals.filesTouched > 5) tier = maxTier(tier, 'large');
    else if (signals.filesTouched >= 2) tier = maxTier(tier, 'standard');
    else if (signals.filesTouched === 1 && signals.designAmbiguity === 'low') tier = maxTier(tier, 'small');

    if (signals.hasContractOrDepChange) tier = maxTier(tier, 'standard');
    if (signals.designAmbiguity === 'high') tier = maxTier(tier, 'large');
    else if (signals.designAmbiguity === 'medium') tier = maxTier(tier, 'standard');

    const securityTieBreaker = Boolean(signals.touchesSecurity || signals.touchesPublicApi);
    if (securityTieBreaker) {
        tier = maxTier(tier, 'standard');
    }

    if (intent === 'bugfix') {
        const unknownCause = signals.rootCauseKnown !== true;
        if (!unknownCause && (tier === 'trivial' || tier === 'small')) {
            return {
                intent,
                tier,
                lane: 'fast',
                entrySkill: 'only-one-flash',
                humanGates: 1,
                phases: ['flash', 'verify'],
                reason: 'Known root-cause bug in small bounded scope without security risk.',
            };
        }
        const debugTier = unknownCause ? maxTier(tier, 'standard') : tier;
        return {
            intent,
            tier: debugTier,
            lane: 'debug',
            entrySkill: 'only-one-debug',
            humanGates: 2,
            phases: ['debug', 'apply', 'review', 'pr'],
            reason: unknownCause
                ? 'Bugfix with unproven root cause requires isolated Red Test Loop & RCA via only-one-debug.'
                : 'Multi-file or security-sensitive bugfix requires structured debug blueprint before apply.',
        };
    }

    if (tier === 'trivial' || tier === 'small') {
        return {
            intent,
            tier,
            lane: 'fast',
            entrySkill: 'only-one-flash',
            humanGates: 1,
            phases: ['flash', 'verify'],
            reason: 'Small bounded scope without security or public contract risk.',
        };
    }

    const needsIdea = tier === 'large' || signals.designAmbiguity === 'medium' || signals.designAmbiguity === 'high';
    return {
        intent,
        tier,
        lane: 'full',
        entrySkill: needsIdea ? 'only-one-idea' : 'only-one-plan',
        humanGates: 2,
        phases: needsIdea ? ['idea', 'plan', 'apply', 'review', 'pr'] : ['plan', 'apply', 'review', 'pr'],
        reason: securityTieBreaker
            ? 'Escalated to full SDLC lane due to security or public API tie-breaker.'
            : 'Multi-file or ambiguous scope requires full 2-gate SDLC pipeline.',
    };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const args = process.argv.slice(2);
    const filesIdx = args.indexOf('--files');
    const filesTouched = filesIdx !== -1 ? Number(args[filesIdx + 1]) : 1;
    const ambiguityIdx = args.indexOf('--ambiguity');
    const designAmbiguity = (ambiguityIdx !== -1 ? args[ambiguityIdx + 1] : 'none') as AmbiguityLevel;
    const intentIdx = args.indexOf('--intent');
    const intent = (intentIdx !== -1 ? args[intentIdx + 1] : 'feature') as TaskIntent;
    const result = classifyTaskSize({
        intent,
        filesTouched,
        hasContractOrDepChange: args.includes('--contract'),
        designAmbiguity,
        rootCauseKnown: args.includes('--known-cause') ? true : args.includes('--unknown-cause') ? false : undefined,
        touchesSecurity: args.includes('--security'),
        touchesPublicApi: args.includes('--public-api'),
    });
    console.log(JSON.stringify(result, null, 2));
}
