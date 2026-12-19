import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
import {
    buildSessionStartContext,
    saveSessionCheckpoint,
    shouldSuggestPlanToConceptCompact,
} from '../../assets/agents/hooks/lib/session-memory.mjs';
import { evaluatePreToolUse } from '../../assets/agents/hooks/pre-tool-dispatcher.mjs';

describe('Session Memory, Strategic Compact & Auto-Hydration', () => {
    let tempDir: string;
    let storeDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-mem-repo-'));
        storeDir = mkdtempSync(join(tmpdir(), 'only-one-mem-store-'));
    });

    afterEach(() => {
        rmSync(tempDir, { force: true, recursive: true });
        rmSync(storeDir, { force: true, recursive: true });
    });

    it('nhắc /compact khi tạo concept mới sau khi đã có plan hoàn tất (status: done)', () => {
        const doneDir = join(tempDir, 'only-one', 'tasks', 'old-plan');
        mkdirSync(doneDir, { recursive: true });
        writeFileSync(join(doneDir, 'plan.md'), '---\nstatus: done\nslug: old-plan\n---\n', 'utf8');

        const check = shouldSuggestPlanToConceptCompact(tempDir, 'only-one/tasks/new-idea/concept.md');
        expect(check.suggest).toBe(true);

        const res = evaluatePreToolUse(
            normalizeHookPayload({
                tool_name: 'Write',
                tool_input: { content: '# Concept', file_path: 'only-one/tasks/new-idea/concept.md' },
            }),
            { env: {}, cwd: tempDir },
        );
        expect(res.decision).toBe('allow');
        expect(res.warnings.some((w: string) => w.includes('pre:strategic-compact'))).toBe(true);
    });

    it('không nhắc /compact khi sửa mã nguồn bình thường', () => {
        const check = shouldSuggestPlanToConceptCompact(tempDir, 'src/index.ts');
        expect(check.suggest).toBe(false);
    });

    it('SessionStart nạp INDEX.md + checkpoint có giới hạn <= 4000 ký tự và che secret', () => {
        mkdirSync(join(tempDir, 'only-one'), { recursive: true });
        writeFileSync(join(tempDir, 'only-one', 'INDEX.md'), '# Only-One Knowledge Index\n- core.md\n', 'utf8');
        saveSessionCheckpoint(
            tempDir,
            { activeTask: 'demo', editedFiles: ['src/a.ts'], note: `Bearer ghp_1234567890abcdefghij ${'x'.repeat(5000)}` },
            storeDir,
        );

        const ctx = buildSessionStartContext(tempDir, { maxChars: 4000, storeRoot: storeDir });
        expect(ctx.length).toBeLessThanOrEqual(4000);
        expect(ctx).toContain('Only-One Knowledge Index');
        expect(ctx).toContain('[REDACTED]');
        expect(ctx).not.toContain('ghp_1234567890abcdefghij');
    });
});
