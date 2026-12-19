import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { syncSkillCommandShims } from '@/core/skill/command-shims.js';

describe('Skills-First Multi-IDE Thin Command Shims', () => {
    let tempDir: string;

    beforeEach(async () => {
        tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'only-one-shims-'));
    });

    afterEach(async () => {
        await fs.rm(tempDir, { force: true, recursive: true });
    });

    it('tự sinh thin shims chuẩn cho antigravity, claude và cursor với only-one-* SDLC skills', async () => {
        const written = await syncSkillCommandShims({
            isGlobal: false,
            projectDir: tempDir,
            toolIds: ['antigravity', 'claude', 'cursor'],
            skillNames: ['only-one-do', 'only-one-plan'],
        });
        expect(written.length).toBe(6);
        const agyPath = path.join(tempDir, '.agents', 'workflows', 'only-one-do.md');
        const content = await fs.readFile(agyPath, 'utf-8');
        expect(content).toContain('only-one-do');
    });

    it('bỏ qua không sinh shim cho skill vệ tinh không phải SDLC', async () => {
        const written = await syncSkillCommandShims({
            isGlobal: false,
            projectDir: tempDir,
            toolIds: ['antigravity', 'claude'],
            skillNames: ['c4-diagrams', 'sparring-partner'],
        });
        expect(written).toEqual([]);
    });
});
