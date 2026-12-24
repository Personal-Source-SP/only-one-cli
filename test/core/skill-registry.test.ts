import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { COMBOS } from '@assets/combos/index.js';
import { SKILLS } from '@assets/skills/index.js';
import { describe, expect, it } from 'vitest';

import { resolvePackageRoot } from '@/core/runtime/package-root.js';

const SDLC_SKILLS = [
    'only-one-idea',
    'only-one-plan',
    'only-one-apply',
    'only-one-debug',
    'only-one-review',
    'only-one-conflict',
    'only-one-pr-git',
    'only-one-clean',
    'only-one-note',
    'only-one-flash',
];

// Repo-only skills: kept in the source tree, never listed for install.
const REPO_ONLY_SKILLS = ['only-one-evolve'];

const packageRoot = resolvePackageRoot(import.meta.url);
const skillsDir = join(packageRoot, 'assets/agents/skills');
const shippedLocalSkillNames = readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, 'SKILL.md')))
    .map((entry) => entry.name)
    .filter((name) => !REPO_ONLY_SKILLS.includes(name))
    .sort();

const readFrontmatterName = (skillName: string): string | undefined => {
    const content = readFileSync(join(skillsDir, skillName, 'SKILL.md'), 'utf8');
    const match = content.match(/^---\s*[\s\S]*?^name:\s*(.+?)\s*$[\s\S]*?^---$/m);

    return match?.[1];
};

describe('skill registry integrity', () => {
    it('keeps manifest names unique and distinguishes remote vs local skills', () => {
        const manifestNames = SKILLS.map(({ name }) => name);
        expect(new Set(manifestNames).size).toBe(manifestNames.length);

        const localSkills = SKILLS.filter((s) => s.sourceType === 'local').map((s) => s.name);
        expect([...localSkills].sort()).toEqual(shippedLocalSkillNames);
    });

    it('TC-03: never offers repo-only skills for install', () => {
        const comboSkills = COMBOS.flatMap(({ skills }) => skills ?? []);
        const { files } = JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as { files: string[] };

        for (const name of REPO_ONLY_SKILLS) {
            expect(SKILLS.some((skill) => skill.name === name)).toBe(false);
            expect(comboSkills).not.toContain(name);
            expect(files).toContain(`!assets/agents/skills/${name}`);
        }
    });

    it('registers i-have-adhd from latest GitHub main without a local copy', () => {
        const skill = SKILLS.find(({ name }) => name === 'i-have-adhd');

        expect(skill).toMatchObject({
            version: '0.0.1',
            sourceType: 'skills.sh',
            source: 'ayghri/i-have-adhd',
        });
        expect(existsSync(join(skillsDir, 'i-have-adhd'))).toBe(false);
    });

    it('registers c4-diagrams and gherkin-authoring from intent-driven-dev/skills without local copies', () => {
        const migratedSkills = [
            { name: 'c4-diagrams', skillPath: '.agents/skills/c4-diagrams/SKILL.md' },
            { name: 'gherkin-authoring', skillPath: '.agents/skills/gherkin-authoring/SKILL.md' },
        ];

        for (const expected of migratedSkills) {
            const skill = SKILLS.find(({ name }) => name === expected.name);

            expect(skill).toMatchObject({
                version: '0.0.2',
                sourceType: 'skills.sh',
                skillPath: expected.skillPath,
                source: 'intent-driven-dev/skills',
            });
            expect(existsSync(join(skillsDir, expected.name))).toBe(false);
        }
    });

    it('registers the 6 curated ECC gap skills from affaan-m/everything-claude-code without local copies', () => {
        const eccSkillNames = [
            'database-migrations',
            'postgres-patterns',
            'browser-qa',
            'e2e-testing',
            'react-performance',
            'search-first',
        ];

        for (const name of eccSkillNames) {
            const skill = SKILLS.find((entry) => entry.name === name);

            expect(skill, `ECC skill '${name}' must be registered`).toMatchObject({
                version: '0.0.1',
                sourceType: 'skills.sh',
                skillPath: `skills/${name}/SKILL.md`,
                source: 'affaan-m/everything-claude-code',
            });
            expect(existsSync(join(skillsDir, name))).toBe(false);
        }

        expect(SKILLS.some(({ name }) => name === 'performance-optimization')).toBe(false);
        expect(existsSync(join(skillsDir, 'performance-optimization'))).toBe(false);
    });

    it('requires local SKILL.md with frontmatter name matching each local manifest', () => {
        for (const skill of SKILLS) {
            if (skill.sourceType === 'skills.sh' || skill.sourceType === 'github') {
                expect(skill.source).toBeDefined();
            } else {
                const skillPath = join(skillsDir, skill.name, 'SKILL.md');
                expect(existsSync(skillPath), `${skill.name} must ship local SKILL.md`).toBe(true);
                expect(readFrontmatterName(skill.name)).toBe(skill.name);
            }
        }
    });

    it('registers coordinator skills and removes generic duplicates', () => {
        const manifestNames = SKILLS.map(({ name }) => name);

        expect(manifestNames).toEqual(expect.arrayContaining(['only-one-nextjs-development', 'only-one-nestjs-development']));
        expect(manifestNames).not.toEqual(expect.arrayContaining(['nextjs-development', 'nestjs-development']));
        expect(existsSync(join(skillsDir, 'nextjs-development'))).toBe(false);
        expect(existsSync(join(skillsDir, 'nestjs-development'))).toBe(false);
    });

    it('registers the 9 curated mattpocock/skills with valid paths', () => {
        const mattSkills = SKILLS.filter((s) => s.source === 'mattpocock/skills');
        expect(mattSkills).toHaveLength(9);

        const expectedNames = [
            'grill-me',
            'grill-with-docs',
            'domain-modeling',
            'wait-what',
            'to-tickets',
            'codebase-design',
            'diagnosing-bugs',
            'prototype',
            'wizard',
        ];

        const mattSkillNames = mattSkills.map((s) => s.name);
        expect(mattSkillNames.sort()).toEqual(expectedNames.sort());

        for (const skill of mattSkills) {
            expect(skill.sourceType).toBe('skills.sh');
        }

        const conflictSkill = SKILLS.find((s) => s.name === 'resolve-merge-conflicts');
        expect(conflictSkill).toBeDefined();
        expect(conflictSkill?.source).toBe('warpdotdev/common-skills');
        expect(conflictSkill?.sourceType).toBe('skills.sh');
        expect(conflictSkill?.aliases).toContain('resolving-merge-conflicts');
    });

    it('ensures all remote skills.sh manifest names match their skillPath directory exactly', () => {
        const skillsShManifests = SKILLS.filter((s) => s.sourceType === 'skills.sh' && s.skillPath);

        for (const manifest of skillsShManifests) {
            const pathParts = manifest.skillPath!.split('/');
            const skillDirName = pathParts[pathParts.length - 2];
            expect(
                manifest.name,
                `Skill manifest name '${manifest.name}' must match directory '${skillDirName}' in skillPath '${manifest.skillPath}'`,
            ).toBe(skillDirName);
        }
    });

    it('does not ship obsolete subagent-driven-development', () => {
        expect(SKILLS.some(({ name }) => name === 'subagent-driven-development')).toBe(false);
        expect(existsSync(join(skillsDir, 'subagent-driven-development'))).toBe(false);
    });

    it('registers all 10 core SDLC skills with valid local assets', () => {
        for (const skillName of SDLC_SKILLS) {
            const skill = SKILLS.find((s) => s.name === skillName);
            expect(skill, `SDLC skill '${skillName}' must be registered`).toBeDefined();
            expect(existsSync(join(skillsDir, skillName, 'SKILL.md'))).toBe(true);
        }
    });

    it('enforces Agent Skills specification format on all local skills', () => {
        const localSkills = SKILLS.filter((s) => s.sourceType === 'local');

        for (const skill of localSkills) {
            const skillPath = join(skillsDir, skill.name, 'SKILL.md');
            expect(existsSync(skillPath), `Skill '${skill.name}' must have SKILL.md`).toBe(true);
            const content = readFileSync(skillPath, 'utf8');
            expect(content).toMatch(/^---[\s\S]*?^name:\s*.+$[\s\S]*?^description:\s*.+$[\s\S]*?^---$/m);
            expect(content).toMatch(/^#\s+.+$/m);
            expect(content).toMatch(/^##\s+(Overview|Core Purpose)/m);
        }
    });
});
