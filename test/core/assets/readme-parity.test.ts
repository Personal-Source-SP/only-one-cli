import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { COMBOS } from '../../../assets/agents/combos/index.js';
import herdrManifest from '../../../assets/agents/herdr/manifest.json' with { type: 'json' };
import hooksMetadata from '../../../assets/agents/hooks/hooks.metadata.json' with { type: 'json' };
import { MCPS } from '../../../assets/agents/mcps/index.js';
import { PACKAGES } from '../../../assets/agents/packages/index.js';
import { RULES } from '../../../assets/agents/rules/index.js';
import { SKILLS } from '../../../assets/agents/skills/index.js';
import { SUBAGENTS } from '../../../assets/agents/subagents/index.js';
import { VS_LIBRARY } from '../../../assets/devenv/editor/index.js';
import { GIT_MANIFESTS, GIT_SNIPPETS } from '../../../assets/devenv/shell/index.js';
import { CONFIGS } from '../../../assets/templates/configs/index.js';
import { IGNORE_TEMPLATES } from '../../../assets/templates/ignore/index.js';

const assetsDir = resolve(process.cwd(), 'assets');

const inventories: Record<string, string[]> = {
    'agents/combos': COMBOS.map(({ id }) => id),
    'agents/herdr': herdrManifest.items.map(({ id }) => id),
    'agents/hooks': hooksMetadata.hooks.map(({ id }) => id),
    'agents/mcps': MCPS.map(({ id }) => id),
    'agents/packages': PACKAGES.map(({ id }) => id),
    'agents/rules': RULES.map(({ id }) => id),
    'agents/skills': SKILLS.map(({ name }) => name),
    'agents/subagents': SUBAGENTS.map(({ id }) => id),
    'devenv/editor': VS_LIBRARY.extensions,
    'devenv/shell': [...Object.keys(GIT_MANIFESTS), ...GIT_SNIPPETS.map(({ id }) => id)],
    templates: [...Object.keys(CONFIGS), ...Object.keys(IGNORE_TEMPLATES)],
};
const documentedFolders = [...Object.keys(inventories), 'devenv/linter'];

const readReadme = (folder: string): string => readFileSync(join(assetsDir, folder, 'README.md'), 'utf8');

function findUndocumented(readme: string, ids: string[]): string[] {
    const tableRows = readme.split(/\r?\n/).filter((line) => line.startsWith('|'));

    return ids.filter((id) => !tableRows.some((row) => row.includes(`\`${id}\``)));
}

const listLocalLinks = (readme: string): string[] =>
    [...readme.matchAll(/\]\(([^)#\s]+)/g)].map(([, target]) => target).filter((target) => !/^https?:/.test(target));

describe('assets README parity', () => {
    it('reports an item that is missing or only mentioned outside a table', () => {
        const readme = '| `listed` | Role |\n\nSee `prose-only` for details.';

        expect(findUndocumented(readme, ['listed', 'prose-only', 'absent'])).toEqual(['prose-only', 'absent']);
    });

    it.each(Object.entries(inventories))('lists every manifest item in %s/README.md', (folder, ids) => {
        expect(findUndocumented(readReadme(folder), ids)).toEqual([]);
    });

    it('links every documented folder from assets/README.md', () => {
        const links = listLocalLinks(readReadme('.'));

        expect(documentedFolders.filter((folder) => !links.includes(`${folder}/README.md`))).toEqual([]);
    });

    it.each(['.', ...documentedFolders])('has no broken local link in %s/README.md', (folder) => {
        const links = listLocalLinks(readReadme(folder));

        expect(links.filter((target) => !existsSync(join(assetsDir, folder, target)))).toEqual([]);
    });
});
