import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { lintArchiveGraph } from '@assets/skills/only-one-clean/scripts/auto-archive.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('Archive Graph Lint (only-one-clean)', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-graph-lint-'));
        mkdirSync(join(tempDir, 'only-one', 'archives'), { recursive: true });
    });

    afterEach(() => {
        rmSync(tempDir, { force: true, recursive: true });
    });

    it('xác nhận valid: true khi mọi archive có trong INDEX.md, references hợp lệ và trong ngưỡng dung lượng', () => {
        writeFileSync(
            join(tempDir, 'only-one', 'INDEX.md'),
            '# Index\n| `valid-doc` | [archives/valid-doc.md](archives/valid-doc.md) |\n',
            'utf8',
        );
        writeFileSync(join(tempDir, 'only-one', 'archives', 'valid-doc.md'), '---\nid: valid-doc\nreferences: []\n---\n# Valid\n', 'utf8');
        const report = lintArchiveGraph(tempDir);
        expect(report.valid).toBe(true);
        expect(report.orphanArchives).toEqual([]);
        expect(report.brokenLinks).toEqual([]);
        expect(report.oversizedFiles).toEqual([]);
    });

    it('phát hiện orphan archives, broken references và tệp vượt ngưỡng dung lượng', () => {
        writeFileSync(
            join(tempDir, 'only-one', 'INDEX.md'),
            `# Index\n| \`valid-doc\` | [archives/valid-doc.md](archives/valid-doc.md) |\n${'x'.repeat(2700)}\n`,
            'utf8',
        );
        writeFileSync(
            join(tempDir, 'only-one', 'archives', 'valid-doc.md'),
            `---\nid: valid-doc\nreferences:\n  - only-one/archives/missing.md\n---\n# Valid\n${'y'.repeat(10500)}\n`,
            'utf8',
        );
        writeFileSync(join(tempDir, 'only-one', 'archives', 'orphan-doc.md'), '---\nid: orphan-doc\n---\n# Orphan\n', 'utf8');
        const report = lintArchiveGraph(tempDir);
        expect(report.valid).toBe(false);
        expect(report.orphanArchives).toContain('orphan-doc.md');
        expect(report.brokenLinks.some((b) => b.includes('missing.md'))).toBe(true);
        expect(report.oversizedFiles.some((f) => f.file === 'only-one/INDEX.md')).toBe(true);
        expect(report.oversizedFiles.some((f) => f.file === 'only-one/archives/valid-doc.md')).toBe(true);
    });
});
