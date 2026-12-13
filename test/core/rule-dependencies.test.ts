import { RULES } from '@assets/rules/index.js';
import { describe, expect, it } from 'vitest';

import { AllowedToolId } from '@/constants/allowed-tools.js';
import { buildDeduplicatedDependencyPlan, validateRuleDependenciesPreflight } from '@/core/rule/dependencies.js';

describe('architecture rule dependencies', () => {
    it('validates unified typescript-architecture rule for supported targets', () => {
        const result = validateRuleDependenciesPreflight(['typescript-architecture'], [AllowedToolId.Antigravity]);
        expect(result).toEqual({ valid: true, errors: [] });
    });

    it('keeps typescript-architecture decoupled from stack-specific skills', () => {
        expect(buildDeduplicatedDependencyPlan(['typescript-architecture']).skills).toEqual([]);
    });

    it('removes redundant split and duplicate rule IDs', () => {
        expect(RULES.some(({ id }) => id === 'next-architecture-stack')).toBe(false);
        expect(RULES.some(({ id }) => id === 'nest-architecture-stack')).toBe(false);
        expect(RULES.some(({ id }) => id === 'karpathy-ste100-discipline')).toBe(false);
    });
});
