import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
import { evaluateStopBatch, handlePostToolUse, handlePostToolUseFailure } from '../../assets/agents/hooks/post-stop-dispatcher.mjs';

describe('PostToolUse, Failure & Batch Stop Dispatcher (4 Hooks)', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-post-hook-'));
    });

    afterEach(() => {
        rmSync(tempDir, { recursive: true, force: true });
    });

    it('theo dõi readFiles, editedFiles và đếm/reset lỗi MCP', () => {
        let state = { readFiles: [] as string[], editedFiles: [] as string[], mcpFailures: {} as Record<string, number> };
        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'Read', tool_input: { file_path: 'src/a.ts' } }), state);
        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: 'src/a.ts' } }), state);
        expect(state.readFiles).toContain('src/a.ts');
        expect(state.editedFiles).toContain('src/a.ts');

        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
        expect(state.mcpFailures.github).toBe(2);

        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'mcp__github__create_pr', tool_input: {} }), state);
        expect(state.mcpFailures.github).toBe(0);
    });

    it('quét console.log ở Stop bỏ qua file test và dọn editedFiles', () => {
        const prodFile = join(tempDir, 'service.ts');
        const testFile = join(tempDir, 'service.test.ts');
        writeFileSync(prodFile, 'export const run = () => { console.log("debug"); };\n', 'utf8');
        writeFileSync(testFile, 'console.log("allowed in test");\n', 'utf8');

        const res = evaluateStopBatch(
            { readFiles: [], editedFiles: [prodFile, testFile], mcpFailures: {} },
            { cwd: tempDir, env: {}, skipExternalTools: true },
        );
        expect(res.warnings.some((w: string) => w.includes('service.ts'))).toBe(true);
        expect(res.warnings.some((w: string) => w.includes('service.test.ts'))).toBe(false);
        expect(res.nextState.editedFiles).toEqual([]);
    });

    it('tích lũy metrics toolCalls, bytes, subagentCalls và retrySignals trong phiên', () => {
        let state: Record<string, any> = { readFiles: [], editedFiles: [], mcpFailures: {} };
        state = handlePostToolUse(
            normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: 'src/a.ts', new_string: 'const x = 1;' } }),
            state,
        );
        state = handlePostToolUse(normalizeHookPayload({ tool_name: 'invoke_subagent', tool_input: { Prompt: 'run tests now' } }), state);
        state = handlePostToolUseFailure(normalizeHookPayload({ tool_name: 'Bash', tool_input: { command: 'npm test' } }), state);

        expect(state.metrics.toolCalls).toBe(2);
        expect(state.metrics.subagentCalls).toBe(1);
        expect(state.metrics.inputBytes).toBeGreaterThan(0);
        expect(state.metrics.retrySignals).toBe(1);
    });

    it('không tự ý ghi đè tệp trên đĩa khi chạy evaluateStopBatch (chế độ chỉ kiểm tra)', () => {
        const rawContent = 'export const a=1\n';
        const targetFile = join(tempDir, 'unformatted.ts');
        writeFileSync(targetFile, rawContent, 'utf8');

        evaluateStopBatch({ readFiles: [], editedFiles: [targetFile], mcpFailures: {} }, { cwd: tempDir, env: {} });
        expect(readFileSync(targetFile, 'utf8')).toBe(rawContent);
    });
});
