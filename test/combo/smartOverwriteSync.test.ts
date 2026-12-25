import { describe, expect, it, vi } from 'vitest';

import { COMBOS } from '../../assets/agents/combos/index.js';
import { confirmComboOverwriteStep } from '../../src/commands/combo/actions/step-4-confirm-overwrite.js';
import type { ExtendedComboManifest } from '../../src/core/combo/index.js';
import * as comboCore from '../../src/core/combo/index.js';

describe('Combo Smart Overwrite & Force Sync Engine', () => {
    it('should bypass interactive checkbox prompt and return all existing IDs when force flag is true', async () => {
        vi.spyOn(comboCore, 'checkExistingComboComponents').mockResolvedValueOnce([
            {
                meta: {},
                exists: true,
                type: 'rule',
                isOutdated: true,
                status: 'installed',
                versionDiff: '0.0.1 -> 0.0.2',
                id: 'rule:context-and-tools:antigravity',
                label: 'Rule: context-and-tools (antigravity)',
            },
            {
                meta: {},
                exists: true,
                type: 'rule',
                isOutdated: false,
                status: 'installed',
                id: 'rule:execution-terminal:antigravity',
                label: 'Rule: execution-terminal (antigravity)',
            },
        ]);

        const mockDeps: any = {
            prompts: {
                checkbox: vi.fn(),
            },
        };

        const mockCombo: ExtendedComboManifest = {
            scope: 'global',
            id: 'test-combo',
            version: '0.0.1',
            name: 'Test Combo',
            rules: ['context-and-tools'],
            supportedAgents: ['antigravity'],
        };

        const result = await confirmComboOverwriteStep(
            mockDeps,
            process.cwd(),
            mockCombo,
            [{ name: 'Antigravity', value: 'antigravity', rulesDir: '.agents/rules' }],
            true,
            true, // force = true
        );

        expect(mockDeps.prompts.checkbox).not.toHaveBeenCalled();
        expect(result).toEqual(['rule:context-and-tools:antigravity', 'rule:execution-terminal:antigravity']);
    });

    it('should pre-select checked true for outdated components with version label when prompt is interactive', async () => {
        let capturedChoices: any[] = [];
        vi.spyOn(comboCore, 'checkExistingComboComponents').mockResolvedValueOnce([
            {
                meta: {},
                exists: true,
                type: 'rule',
                isOutdated: true,
                status: 'installed',
                versionDiff: '0.0.1 -> 0.0.2',
                id: 'rule:context-and-tools:antigravity',
                label: 'Rule: context-and-tools (antigravity)',
            },
            {
                meta: {},
                exists: true,
                type: 'rule',
                isOutdated: false,
                status: 'installed',
                id: 'rule:execution-terminal:antigravity',
                label: 'Rule: execution-terminal (antigravity)',
            },
        ]);

        const mockDeps: any = {
            prompts: {
                checkbox: vi.fn().mockImplementation(async ({ choices }) => {
                    capturedChoices = choices;

                    return [];
                }),
            },
        };

        const mockCombo: ExtendedComboManifest = {
            scope: 'global',
            id: 'test-combo',
            version: '0.0.1',
            name: 'Test Combo',
            rules: ['context-and-tools'],
            supportedAgents: ['antigravity'],
        };

        await confirmComboOverwriteStep(
            mockDeps,
            process.cwd(),
            mockCombo,
            [{ name: 'Antigravity', value: 'antigravity', rulesDir: '.agents/rules' }],
            true,
            false, // force = false
        );

        expect(mockDeps.prompts.checkbox).toHaveBeenCalledTimes(1);
        expect(capturedChoices).toHaveLength(2);
        expect(capturedChoices[0]).toEqual({
            checked: true,
            value: 'rule:context-and-tools:antigravity',
            name: 'Rule: context-and-tools (antigravity) [UPDATE: 0.0.1 -> 0.0.2]',
        });
        expect(capturedChoices[1]).toEqual({
            checked: false,
            value: 'rule:execution-terminal:antigravity',
            name: 'Rule: execution-terminal (antigravity)',
        });
    });

    it('should declare core rules in only-one-setup combo manifest and bump version to 0.0.33', () => {
        const combo = COMBOS.find((c) => c.id === 'only-one-setup');

        expect(combo).toBeDefined();
        expect(combo?.version).toBe('0.0.33');
        expect(combo?.rules).toBeDefined();
        expect(combo?.rules).toContain('context-and-tools');
        expect(combo?.rules).toContain('execution-terminal');
        expect(combo?.rules).not.toContain('karpathy-ste100-discipline');
    });
});
