import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { runAutoArchive, sortTaskFoldersChronologically } from '../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
import { formatTaskTimestamp, scaffoldConcept } from '../../assets/agents/skills/only-one-idea/scripts/scaffold-concept.js';

describe('timestamped task folders (YYYYMMDDHHmm-<slug>) and chronological archiving', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-timeline-test-'));
    });

    afterEach(() => {
        rmSync(tempDir, { force: true, recursive: true });
    });

    it('prefixes YYYYMMDDHHmm- on scaffoldConcept and avoids double-prefixing', () => {
        const fixedDate = new Date(2026, 11, 13, 22, 6, 0);
        expect(formatTaskTimestamp(fixedDate)).toBe('202612132206');

        const createdPath = scaffoldConcept('my-feature', 'My Feature', tempDir, fixedDate);
        expect(createdPath).toBe(join(tempDir, 'only-one/tasks', '202612132206-my-feature', 'concept.md'));
        expect(existsSync(createdPath)).toBe(true);

        const content = readFileSync(createdPath, 'utf-8');
        expect(content).toContain('slug: my-feature');

        // Calling again with already-prefixed slug must not double-prefix
        const idempotentPath = scaffoldConcept('202612132206-my-feature', 'My Feature', tempDir, fixedDate);
        expect(idempotentPath).toBe(createdPath);
    });

    it('sorts task folders chronologically across prefixed and legacy folders in runAutoArchive', () => {
        const tasksDir = join(tempDir, 'only-one/tasks');
        const folders = ['202612132206-latest-task', 'legacy-mid-task', '202611010900-oldest-task'];

        for (const folder of folders) {
            mkdirSync(join(tasksDir, folder), { recursive: true });
        }

        writeFileSync(join(tasksDir, '202612132206-latest-task', 'plan.md'), '---\nstatus: done\nslug: latest-task\n---\n', 'utf-8');
        writeFileSync(
            join(tasksDir, 'legacy-mid-task', 'plan.md'),
            '---\nstatus: done\nslug: legacy-mid-task\ncreated_at: 2026-12-01T10:00:00.000Z\n---\n',
            'utf-8',
        );
        writeFileSync(join(tasksDir, '202611010900-oldest-task', 'plan.md'), '---\nstatus: done\nslug: oldest-task\n---\n', 'utf-8');

        const sorted = sortTaskFoldersChronologically(tasksDir, folders);
        expect(sorted).toEqual(['202611010900-oldest-task', 'legacy-mid-task', '202612132206-latest-task']);

        const dryRunSummary = runAutoArchive(tempDir, true);
        expect(dryRunSummary.map((r) => r.slug)).toEqual(['202611010900-oldest-task', 'legacy-mid-task', '202612132206-latest-task']);
    });

    it('archives only finished tasks, with quoted or CRLF frontmatter, and writes nothing outside the project', () => {
        const tasksDir = join(tempDir, 'only-one/tasks');
        const docs = {
            '202612010900-crlf': '---\r\nstatus: done\r\n---\r\n',
            '202612020900-quoted': '---\nstatus: "fixed"\n---\n',
            '202612030900-active': '---\nstatus: in-progress\n---\nstatus: done\n',
        };

        for (const [folder, content] of Object.entries(docs)) {
            mkdirSync(join(tasksDir, folder), { recursive: true });
            writeFileSync(join(tasksDir, folder, 'debug.md'), content, 'utf-8');
        }

        expect(runAutoArchive(tempDir)).toEqual([
            { status: 'archived', slug: '202612010900-crlf' },
            { status: 'archived', slug: '202612020900-quoted' },
            { status: 'skipped', slug: '202612030900-active' },
        ]);
        expect(readdirSync(tasksDir)).toEqual(['202612030900-active']);
    });

    it('keeps auto-archive.ts free of packages that installed skills do not have', () => {
        const script = readFileSync('assets/agents/skills/only-one-clean/scripts/auto-archive.ts', 'utf-8');
        expect(script).not.toMatch(/from '(?!node:)/);
    });
});
