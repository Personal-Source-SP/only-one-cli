import { describe, expect, it } from 'vitest';

import type { PlannedItem } from '@/core/init/plan-types.js';
import { deduplicatePlannedItems, renderFinalReport, renderPreExecutionSummary } from '@/core/init/plan-utils.js';

describe('Init Plan & Result Contracts (Tasks 1.1 - 1.5)', () => {
    it('deduplicates planned items and promotes auto-required to selected', () => {
        const items: PlannedItem[] = [
            {
                state: 'new',
                name: 'github',
                category: 'mcp',
                target: 'cursor',
                origin: 'auto-required',
                key: 'mcp:cursor:github',
                reason: 'pr-git workflow',
            },
            {
                state: 'new',
                name: 'github',
                category: 'mcp',
                target: 'cursor',
                origin: 'selected',
                key: 'mcp:cursor:github',
            },
        ];

        const deduplicated = deduplicatePlannedItems(items);
        expect(deduplicated.length).toBe(1);
        expect(deduplicated[0].origin).toBe('selected');
        expect(deduplicated[0].reason).toBeUndefined();
    });

    it('renders pre-execution plan summary cleanly', () => {
        const summary = renderPreExecutionSummary({
            projectDir: '/tmp/test',
            selectedTools: ['cursor'],
            items: [
                {
                    name: 'grill-me',
                    target: 'cursor',
                    category: 'skill',
                    state: 'existing',
                    origin: 'selected',
                    key: 'skill:cursor:grill-me',
                },
            ],
        });

        expect(summary).toContain('INITIALIZATION PLAN');
        expect(summary).toContain('[SKILL] grill-me (cursor) [EXISTING - Will Overwrite/Reinstall]');
    });

    it('renders final execution report cleanly', () => {
        const report = renderFinalReport({
            plan: { items: [], projectDir: '/tmp/test', selectedTools: ['cursor'] },
            summary: {
                failedCount: 0,
                skippedCount: 0,
                installedCount: 1,
                overwrittenCount: 0,
                actionRequiredCount: 0,
            },
            results: [
                {
                    status: 'installed',
                    item: {
                        state: 'new',
                        name: 'grill-me',
                        target: 'cursor',
                        category: 'skill',
                        origin: 'selected',
                        key: 'skill:cursor:grill-me',
                    },
                },
            ],
        });

        expect(report).toContain('SKILLS:');
        expect(report).toContain('- grill-me in cursor: installed');
        expect(report).toContain('Installed: 1');
    });
});
