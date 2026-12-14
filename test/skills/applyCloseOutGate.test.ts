import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
    collectHybridTokenUsage,
    runCloseOutGate,
    updatePlanDocumentAtomically,
} from '../../assets/agents/skills/only-one-apply/scripts/close-out';

describe('Apply Atomic Close-Out Gate & Hybrid Token Collector', () => {
    let tempDir: string;
    const tsFolder = '202612141023-sample-task';
    let taskDir: string;
    let planPath: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-closeout-'));
        taskDir = join(tempDir, 'only-one/tasks', tsFolder);
        mkdirSync(taskDir, { recursive: true });
        planPath = join(taskDir, 'plan.md');
        const planContent = [
            '---',
            'status: in-progress',
            'slug: sample-task',
            'completed_at: ~',
            '---',
            '',
            '# Plan: Sample Task',
            '',
            '## Section 3. Test Cases & Verification Matrix',
            '| Test ID | Module Mục tiêu | Loại Kịch bản | Điều kiện | Kết quả |',
            '| :--- | :--- | :--- | :--- | :--- |',
            '| **TC-01** | `core` | Happy Path | Run test | Pass |',
            '',
            '## Section 4. File Changes',
            '### 1. `[MODIFY]` `src/index.ts`',
            '- **Status**: `[ ]`',
            '',
        ].join('\r\n');
        writeFileSync(planPath, planContent, 'utf8');
    });

    afterEach(() => {
        rmSync(tempDir, { recursive: true, force: true });
    });

    it('creates evidence.md, skips improvements.md on clean run, and marks plan.md done', () => {
        const result = runCloseOutGate({
            taskRef: 'sample-task',
            baseDir: tempDir,
            actualChangedFiles: ['src/index.ts'],
            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
        });

        expect(result.ok).toBe(true);
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);

        const updatedPlan = readFileSync(planPath, 'utf8');
        expect(updatedPlan).toContain('status: done');
        expect(updatedPlan).toContain('- **Status**: `[x]`');
        expect(updatedPlan).toContain('[evidence.md](file:///');
    });

    it('creates improvements.md inside timestamped folder when retries > 0 or friction provided', () => {
        const result = runCloseOutGate({
            taskRef: 'sample-task',
            baseDir: tempDir,
            actualChangedFiles: ['src/index.ts'],
            retries: 2,
            friction: {
                skill: 'only-one-apply',
                deficiency: 'Test retry occurred on wave 2',
                cause: 'Missing mock export',
            },
            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
        });

        expect(result.ok).toBe(true);
        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(true);
        expect(existsSync(join(tempDir, 'only-one/tasks/sample-task'))).toBe(false);
    });

    it('blocks status: done (fail-closed) when scope drift is detected', () => {
        const result = runCloseOutGate({
            taskRef: tsFolder,
            baseDir: tempDir,
            actualChangedFiles: ['src/index.ts', 'src/unplanned.ts'],
            testSuite: { command: 'npm test', status: 'PASS', passed: 5, failed: 0, total: 5, duration: '0.4s' },
        });

        expect(result.ok).toBe(false);
        expect(result.error).toContain('scope');
        expect(readFileSync(planPath, 'utf8')).toContain('status: in-progress');
    });

    it('preserves original CRLF line endings when updating plan.md atomically', () => {
        updatePlanDocumentAtomically(planPath, { evidenceLink: 'file:///tmp/evidence.md', completedAt: '2026-12-14' });
        const updated = readFileSync(planPath, 'utf8');
        expect(updated).toContain('\r\n');
        expect(updated.replace(/\r\n/g, '')).not.toContain('\n');
    });

    it('extracts exact tokens from JSONL transcript without leaking text and falls back to estimated on error', () => {
        const transcriptPath = join(tempDir, 'transcript.jsonl');
        writeFileSync(
            transcriptPath,
            [
                JSON.stringify({ text: 'SECRET_TOKEN_XYZ', usage: { input_tokens: 1200, output_tokens: 300 } }),
                JSON.stringify({ subagent: true, usage: { input_tokens: 500, output_tokens: 200 } }),
            ].join('\n'),
            'utf8',
        );

        const exact = collectHybridTokenUsage({ transcriptPath });
        expect(exact.source).toBe('exact');
        expect(exact.totalTokens).toBe(2200);
        expect(exact.mainAgentTokens).toBe(1500);
        expect(exact.subagentTokens).toBe(700);
        expect(JSON.stringify(exact)).not.toContain('SECRET_TOKEN_XYZ');

        const fallback = collectHybridTokenUsage({
            transcriptPath: join(tempDir, 'missing.jsonl'),
            hookMetrics: { toolCalls: 10, inputBytes: 4000, subagentCalls: 2, subagentBytes: 1200, retrySignals: 0 },
        });
        expect(fallback.source).toBe('estimated');
        expect(fallback.totalTokens).toBeGreaterThan(0);
        expect(fallback.subagentTokens).toBeGreaterThan(0);
    });
});
