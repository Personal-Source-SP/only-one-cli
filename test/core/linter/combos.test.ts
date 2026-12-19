import { describe, expect, it } from 'vitest';

import combosData from '../../../assets/devenv/linter/combos.json' with { type: 'json' };
import manifest from '../../../assets/devenv/linter/manifest.json' with { type: 'json' };

describe('Linter Stack Combos', () => {
    const validPresetIds = new Set(manifest.presets.map((p) => p.id));
    const validGroups = new Set(manifest.groups);

    it('defines 4 main combos and 4 addon combos with zero global references', () => {
        const mainIds = combosData.combos
            .filter((c) => c.kind === 'main')
            .map((c) => c.id)
            .sort();
        const addonIds = combosData.combos
            .filter((c) => c.kind === 'addon')
            .map((c) => c.id)
            .sort();

        expect(mainIds).toEqual(['nestjs-api', 'nextjs-app', 'reactjs-spa', 'typescript-lib']);
        expect(addonIds).toEqual(['design-system', 'i18n', 'tests-jest', 'tests-vitest']);
        expect(JSON.stringify(combosData)).not.toMatch(/\bglobal\b/);
    });

    it('maps only valid preset IDs and rule groups from manifest.json', () => {
        for (const combo of combosData.combos) {
            expect(combo.detect).toBeDefined();

            for (const presetId of combo.presets) {
                expect(validPresetIds.has(presetId), `${combo.id}: unknown preset ${presetId}`).toBe(true);
            }

            for (const group of combo.ruleGroups) {
                expect(validGroups.has(group), `${combo.id}: unknown rule group ${group}`).toBe(true);
            }

            for (const excluded of combo.excludePresets ?? []) {
                expect(validPresetIds.has(excluded), `${combo.id}: unknown excluded preset ${excluded}`).toBe(true);
            }
        }
    });

    it('never attaches presets/jest to tests-vitest and keeps reactjs-spa free of nextjs', () => {
        const vitestCombo = combosData.combos.find((c) => c.id === 'tests-vitest');
        const reactCombo = combosData.combos.find((c) => c.id === 'reactjs-spa');

        expect(vitestCombo?.presets).not.toContain('presets/jest');
        expect(vitestCombo?.excludePresets).toContain('presets/jest');
        expect(vitestCombo?.ruleGroups).toContain('tests');

        expect(reactCombo?.presets).toContain('presets/reactjs');
        expect(reactCombo?.presets).not.toContain('presets/nextjs');
        expect(reactCombo?.ruleGroups).not.toContain('nextjs');
    });
});
