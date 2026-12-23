import { describe, expect, it } from 'vitest';

import combosData from '../../../assets/devenv/linter/combos.json' with { type: 'json' };
import { ignoreMeta, ignores } from '../../../assets/devenv/linter/ignores/index.js';
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };

describe('Linter Global Ignore Profiles & SSOT', () => {
    const expected = ['global', 'nestjs', 'nextjs', 'reactjs'];

    it('exports 4 standalone global ignore objects containing only the ignores key', () => {
        expect(Object.keys(ignores).sort()).toEqual(expected);
        expect(Object.keys(ignoreMeta).sort()).toEqual(expected);

        for (const [name, config] of Object.entries(ignores)) {
            expect(Object.keys(config), `${name} must only define ignores`).toEqual(['ignores']);
            expect(Array.isArray(config.ignores)).toBe(true);
            expect(config.ignores.length).toBeGreaterThan(0);
            expect(config.ignores.every((pattern) => typeof pattern === 'string' && pattern.length > 0)).toBe(true);
        }
    });

    it('matches manifest.json ignores entries and keeps combos.json free of global references', () => {
        expect(manifest.ignores.map((entry) => entry.group).sort()).toEqual(expected);

        for (const entry of manifest.ignores) {
            const meta = ignoreMeta[entry.group as keyof typeof ignoreMeta];
            expect(meta.id).toBe(entry.id);
            expect(meta.version).toBe(entry.version);

            if (entry.group === 'global') {
                expect(entry.always).toBe(true);
            } else {
                expect(entry.always).toBeUndefined();
            }
        }

        const validIgnoreIds = new Set(manifest.ignores.map((entry) => entry.id));
        expect(JSON.stringify(combosData)).not.toMatch(/\bglobal\b/);

        for (const combo of combosData.combos) {
            const comboIgnores = (combo as { ignores?: string[] }).ignores ?? [];

            for (const ignoreId of comboIgnores) {
                expect(validIgnoreIds.has(ignoreId), `${combo.id}: unknown ignore ${ignoreId}`).toBe(true);
            }
        }

        expect(combosData.combos.find((c) => c.id === 'nextjs-app')?.ignores).toEqual(['ignores/reactjs', 'ignores/nextjs']);
        expect(combosData.combos.find((c) => c.id === 'reactjs-spa')?.ignores).toEqual(['ignores/reactjs']);
        expect(combosData.combos.find((c) => c.id === 'nestjs-api')?.ignores).toEqual(['ignores/nestjs']);
    });
});
