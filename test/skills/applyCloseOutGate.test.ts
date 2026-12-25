import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { captureBaselineSnapshot, readScopeChanges } from '../../assets/agents/skills/only-one-apply/scripts/check-scope-alignment';
import {
    collectHybridTokenUsage,
    parseSkippedTests,
    parseVerifiedTests,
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
        rmSync(tempDir, { force: true, recursive: true });
    });

    it('creates evidence.md, returns planPatch, and leaves plan.md untouched on disk by default', () => {
        const beforeContent = readFileSync(planPath, 'utf8');
        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: 'sample-task',
            verifiedTests: ['TC-01'],
            actualChangedFiles: ['src/index.ts'],
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(true);
        expect(result.planUpdated).toBe(false);
        expect(result.planPatch?.finalStatus).toBe('done');
        expect(result.planPatch?.evidenceLink).toContain('file:///');
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);
        expect(readFileSync(planPath, 'utf8')).toBe(beforeContent);
    });

    it('updates plan.md directly on disk when writePlan opt-in is enabled for CI/headless', () => {
        const result = runCloseOutGate({
            writePlan: true,
            baseDir: tempDir,
            taskRef: 'sample-task',
            verifiedTests: ['TC-01'],
            actualChangedFiles: ['src/index.ts'],
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(true);
        expect(result.planUpdated).toBe(true);
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
        expect(existsSync(join(taskDir, 'improvements.md'))).toBe(false);

        const updatedPlan = readFileSync(planPath, 'utf8');
        expect(updatedPlan).toContain('status: done');
        expect(updatedPlan).toContain('- **Status**: `[x]`');
        expect(updatedPlan).toContain('[evidence.md](file:///');
    });

    it('blocks status: done (fail-closed) when scope drift is detected', () => {
        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: tsFolder,
            actualChangedFiles: ['src/index.ts', 'src/unplanned.ts'],
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(false);
        expect(result.error).toContain('scope');
        expect(readFileSync(planPath, 'utf8')).toContain('status: in-progress');
    });

    it('TC-07: báo lỗi scope, test và lint trong cùng một lần chạy', () => {
        mkdirSync(join(tempDir, 'src'));
        writeFileSync(join(tempDir, 'eslint.config.js'), 'export default [];\n', 'utf8');
        writeFileSync(join(tempDir, 'src/index.ts'), 'export const value = 1;\n', 'utf8');
        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: tsFolder,
            actualChangedFiles: ['src/index.ts', 'src/unplanned.ts'],
            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
        });

        expect(result.ok).toBe(false);
        expect(result.error).toContain('unexpected=[src/unplanned.ts]');
        expect(result.error).toContain('Test Gate');
        expect(result.error).toContain('Lint Gate');
        expect(result.error).toContain('chạy lại close-out.ts');
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(false);
    });

    it('TC-06: closes out a [RENAME] task moved with git mv', () => {
        const git = (...args: string[]) => execFileSync('git', args, { cwd: tempDir, stdio: 'ignore' });
        writeFileSync(planPath, readFileSync(planPath, 'utf8').replace('`[MODIFY]` `src/index.ts`', '`[RENAME]` `src/new.ts`'), 'utf8');
        mkdirSync(join(tempDir, 'src'));
        writeFileSync(join(tempDir, 'src/old.ts'), 'export const value = 1;\n', 'utf8');
        git('init');
        git('add', '.');
        git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
        git('mv', 'src/old.ts', 'src/new.ts');

        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: tsFolder,
            verifiedTests: ['TC-01'],
            testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
        });

        expect(result.error).toBeUndefined();
        expect(result.ok).toBe(true);
    });

    it.each([
        ['no result', {}],
        ['a skip without a reason', { skippedTests: { 'TC-01': ' ' } }],
        ['a result for another ID', { verifiedTests: ['TC-02'] }],
    ])('TC-03: blocks close-out when a planned test has %s', (_label, declared) => {
        const result = runCloseOutGate({
            ...declared,
            baseDir: tempDir,
            taskRef: tsFolder,
            actualChangedFiles: ['src/index.ts'],
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(false);
        expect(result.error).toContain('Test Gate');
        expect(result.error).toContain('TC-01');
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(false);
    });

    it('TC-04: closes out with a skipped test and returns it in planPatch', () => {
        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: tsFolder,
            actualChangedFiles: ['src/index.ts'],
            skippedTests: { 'TC-01': 'cần HOME tạm' },
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(true);
        expect(result.planPatch).toMatchObject({ verifiedTests: [], skippedTests: ['TC-01'] });
        expect(readFileSync(join(taskDir, 'evidence.md'), 'utf8')).toContain('⏭️ SKIPPED: cần HOME tạm');
    });

    it('TC-05: reads --verified and --skipped values, keeping commas and "=" inside a reason', () => {
        expect(parseVerifiedTests('TC-01, TC-02')).toEqual(['TC-01', 'TC-02']);
        expect(parseVerifiedTests(undefined)).toEqual([]);
        expect(parseSkippedTests('TC-05=cần HOME=tạm, chưa có; TC-06 = thiếu mạng')).toEqual({
            'TC-05': 'cần HOME=tạm, chưa có',
            'TC-06': 'thiếu mạng',
        });
    });

    it('preserves original CRLF line endings when updating plan.md atomically', () => {
        updatePlanDocumentAtomically(planPath, { completedAt: '2026-12-14', evidenceLink: 'file:///tmp/evidence.md' });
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
            hookMetrics: { toolCalls: 10, retrySignals: 0, inputBytes: 4000, subagentCalls: 2, subagentBytes: 1200 },
        });
        expect(fallback.source).toBe('estimated');
        expect(fallback.totalTokens).toBeGreaterThan(0);
        expect(fallback.subagentTokens).toBeGreaterThan(0);
    });

    it('extracts top-level Antigravity token fields and aggregates subagent transcripts by workspace', () => {
        const brainRoot = join(tempDir, 'brain');
        const mainConvDir = join(brainRoot, 'conv-main', '.system_generated', 'logs');
        const subConvDir = join(brainRoot, 'conv-sub-1', '.system_generated', 'logs');
        mkdirSync(mainConvDir, { recursive: true });
        mkdirSync(subConvDir, { recursive: true });

        writeFileSync(
            join(mainConvDir, 'transcript.jsonl'),
            [
                JSON.stringify({ content: `Workspace: ${tempDir} SECRET_ABC` }),
                JSON.stringify({
                    model: 'gemini',
                    input_tokens: 1000,
                    output_tokens: 200,
                    cache_read_tokens: 400,
                    tool_calls: [{ name: 'invoke_subagent', result: { conversationId: 'conv-sub-1' } }],
                }),
            ].join('\n'),
            'utf8',
        );
        writeFileSync(
            join(subConvDir, 'transcript.jsonl'),
            JSON.stringify({ input_tokens: 300, output_tokens: 50, cache_read_tokens: 100 }),
            'utf8',
        );

        const usage = collectHybridTokenUsage({ brainRoot, baseDir: tempDir });
        expect(usage.source).toBe('exact');
        expect(usage.mainAgentTokens).toBe(1600);
        expect(usage.subagentTokens).toBe(450);
        expect(usage.totalTokens).toBe(2050);
        expect(JSON.stringify(usage)).not.toContain('SECRET_ABC');
    });

    describe('session-accurate token source', () => {
        const usage = (input_tokens: number, output_tokens: number) => ({
            input_tokens,
            output_tokens,
            cache_read_input_tokens: 0,
            cache_creation_input_tokens: 0,
        });

        const writeAntigravity = (content: string) => {
            const logs = join(tempDir, 'brain', 'conv-old', '.system_generated', 'logs');
            mkdirSync(logs, { recursive: true });
            writeFileSync(
                join(logs, 'transcript.jsonl'),
                [
                    JSON.stringify({ content, created_at: '2026-12-23T16:00:00Z' }),
                    JSON.stringify({ input_tokens: 900000, created_at: '2026-12-23T16:01:00Z' }),
                ].join('\n'),
            );

            return join(tempDir, 'brain');
        };

        const writeClaude = () => {
            const project = join(tempDir, 'claude-projects', '-repo');
            const subagents = join(project, 'session-1', 'subagents');
            mkdirSync(subagents, { recursive: true });
            const old = { timestamp: '2026-12-24T10:00:00.000Z', message: { id: 'm0', usage: usage(5000, 0) } };
            const main = {
                timestamp: '2026-12-24T12:00:00.000Z',
                message: { id: 'm1', usage: { ...usage(10, 20), cache_read_input_tokens: 300, cache_creation_input_tokens: 70 } },
            };
            const sub = { isSidechain: true, timestamp: '2026-12-24T12:01:00.000Z', message: { id: 's1', usage: usage(40, 10) } };
            writeFileSync(join(project, 'session-1.jsonl'), [old, main, main].map((r) => JSON.stringify(r)).join('\n'));
            writeFileSync(join(subagents, 'agent-a.jsonl'), JSON.stringify(sub));

            return join(tempDir, 'claude-projects');
        };

        it('reads the current Claude Code session instead of an Antigravity transcript', () => {
            const result = collectHybridTokenUsage({
                baseDir: tempDir,
                claudeRoot: writeClaude(),
                claudeSessionId: 'session-1',
                since: '2026-12-24T11:00:00.000Z',
                brainRoot: writeAntigravity(`Workspace: ${tempDir}`),
            });

            expect(result).toMatchObject({ source: 'exact', totalTokens: 450, mainAgentTokens: 400, subagentTokens: 50 });
        });

        it('does not fall back to Antigravity when the Claude Code transcript is missing', () => {
            const result = collectHybridTokenUsage({
                hookMetrics: null,
                baseDir: tempDir,
                claudeSessionId: 'missing',
                claudeRoot: join(tempDir, 'claude-projects'),
                brainRoot: writeAntigravity(`Workspace: ${tempDir}`),
            });

            expect(result).toMatchObject({ totalTokens: 0, source: 'estimated' });
        });

        it('ignores Antigravity transcripts of other workspaces', () => {
            const result = collectHybridTokenUsage({
                hookMetrics: null,
                baseDir: tempDir,
                brainRoot: writeAntigravity('Workspace: /another/project'),
            });

            expect(result).toMatchObject({ totalTokens: 0, source: 'estimated' });
        });

        it('ignores usage recorded before the task baseline', () => {
            const result = collectHybridTokenUsage({
                hookMetrics: null,
                baseDir: tempDir,
                since: '2026-12-24T11:00:00.000Z',
                brainRoot: writeAntigravity(`Workspace: ${tempDir}`),
            });

            expect(result).toMatchObject({ totalTokens: 0, source: 'estimated' });
        });
    });

    it('uses baseline snapshot delta inside runCloseOutGate on dirty working tree', () => {
        writeFileSync(join(tempDir, 'dirty-prev.ts'), 'unchanged', 'utf8');
        writeFileSync(join(tempDir, 'src-placeholder.ts'), 'x', 'utf8');
        captureBaselineSnapshot(tempDir, tsFolder, ['dirty-prev.ts']);

        const result = runCloseOutGate({
            baseDir: tempDir,
            taskRef: tsFolder,
            verifiedTests: ['TC-01'],
            actualChangedFiles: ['dirty-prev.ts', 'src/index.ts'],
            testSuite: { total: 5, passed: 5, failed: 0, status: 'PASS', duration: '0.4s', command: 'npm test' },
        });

        expect(result.ok).toBe(true);
        expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
    });

    describe('file trong plan bị .gitignore', () => {
        const ignoredFile = 'scripts/local.ts';

        const createIgnoredRepo = (action: 'NEW' | 'MODIFY' | 'DELETE') => {
            mkdirSync(join(tempDir, 'scripts'), { recursive: true });
            writeFileSync(join(tempDir, '.gitignore'), '/scripts/\n', 'utf8');
            writeFileSync(
                planPath,
                readFileSync(planPath, 'utf8').replace('[MODIFY]` `src/index.ts', `[${action}]\` \`${ignoredFile}`),
                'utf8',
            );
            if (action !== 'NEW') writeFileSync(join(tempDir, ignoredFile), 'before', 'utf8');
            const git = (...args: string[]) => execFileSync('git', args, { cwd: tempDir, stdio: 'ignore' });
            git('init');
            git('add', '.');
            git('-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', 'commit', '--no-verify', '-m', 'base');
            captureBaselineSnapshot(tempDir, tsFolder, readScopeChanges(tempDir, readFileSync(planPath, 'utf8')).files);
        };
        const closeOut = () =>
            runCloseOutGate({
                baseDir: tempDir,
                taskRef: 'sample-task',
                verifiedTests: ['TC-01'],
                testSuite: { total: 1, passed: 1, failed: 0, status: 'PASS', duration: '0.1s', command: 'npm test' },
            });

        it.each(['NEW', 'MODIFY'] as const)('TC-01: chốt được task khi file [%s] bị ignore đã được ghi', (action) => {
            createIgnoredRepo(action);
            writeFileSync(join(tempDir, ignoredFile), 'after', 'utf8');
            expect(closeOut()).toMatchObject({ ok: true });
            expect(existsSync(join(taskDir, 'evidence.md'))).toBe(true);
        });

        it('TC-02: chốt được task khi file [DELETE] bị ignore đã được xóa', () => {
            createIgnoredRepo('DELETE');
            rmSync(join(tempDir, ignoredFile));
            expect(closeOut()).toMatchObject({ ok: true });
        });

        it.each(['NEW', 'MODIFY', 'DELETE'] as const)('TC-03: vẫn báo missing khi file [%s] bị ignore chưa được xử lý', (action) => {
            createIgnoredRepo(action);
            expect(closeOut().error).toContain(`missing=[${ignoredFile}]`);
        });
    });
});
