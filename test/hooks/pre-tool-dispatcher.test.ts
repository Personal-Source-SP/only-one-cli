import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { normalizeHookPayload } from '../../assets/agents/hooks/lib/hook-core.mjs';
import { evaluatePreToolUse } from '../../assets/agents/hooks/pre-tool-dispatcher.mjs';

describe('PreToolUse Single-Process Dispatcher (8 Hooks)', () => {
    let tempDir: string;

    beforeEach(() => {
        tempDir = mkdtempSync(join(tmpdir(), 'only-one-pre-hook-'));
    });

    afterEach(() => {
        rmSync(tempDir, { force: true, recursive: true });
    });

    it('chuẩn hóa payload đồng nhất cho Antigravity và Claude Code', () => {
        const agy = normalizeHookPayload({
            conversationId: 'c1',
            workspacePaths: [tempDir],
            toolCall: { name: 'run_command', args: { CommandLine: 'git status' } },
        });
        const claude = normalizeHookPayload({
            cwd: tempDir,
            session_id: 'c1',
            tool_name: 'Bash',
            tool_input: { command: 'git status' },
        });
        expect(agy.tool).toBe('Bash');
        expect(agy.command).toBe('git status');
        expect(claude.tool).toBe('Bash');
        expect(claude.command).toBe('git status');
    });

    it('chặn lộ secret hardcode (pre:no-secrets)', () => {
        const res = evaluatePreToolUse(
            normalizeHookPayload({
                tool_name: 'Write',
                tool_input: { file_path: 'src/a.ts', content: 'const t = "ghp_1234567890abcdefghij1234";' },
            }),
            { env: {}, cwd: tempDir },
        );
        expect(res.decision).toBe('deny');
        expect(res.blockedBy).toBe('pre:no-secrets');
    });

    it('chặn sửa tệp cấu hình hooks và linter (pre:protect-configs)', () => {
        const res = evaluatePreToolUse(
            normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: '.claude/hooks/pre-tool-dispatcher.mjs' } }),
            { env: {}, cwd: tempDir },
        );
        expect(res.decision).toBe('deny');
        expect(res.blockedBy).toBe('pre:protect-configs');
    });

    it('chặn --no-verify và lệnh phá hủy trên Bash/PowerShell', () => {
        const noVerify = evaluatePreToolUse(
            normalizeHookPayload({ tool_name: 'Bash', tool_input: { command: 'git commit --no-verify -m "wip"' } }),
            { env: {}, cwd: tempDir },
        );
        expect(noVerify.decision).toBe('deny');
        expect(noVerify.blockedBy).toBe('pre:pre-commit-quality');

        const psDestroy = evaluatePreToolUse(
            normalizeHookPayload({ tool_name: 'PowerShell', tool_input: { command: 'Remove-Item -Recurse -Force C:\\' } }),
            { env: {}, cwd: tempDir },
        );
        expect(psDestroy.decision).toBe('deny');
        expect(psDestroy.blockedBy).toBe('pre:destructive-shell');
    });

    it('GateGuard chặn sửa mù, cho qua sau khi đã đọc hoặc khi tắt riêng Hook ID', () => {
        const target = join(tempDir, 'existing.ts');
        writeFileSync(target, 'export const x = 1;\n', 'utf8');
        const event = normalizeHookPayload({ tool_name: 'Edit', tool_input: { file_path: target, content: 'export const x = 2;' } });

        const blocked = evaluatePreToolUse(event, { env: {}, cwd: tempDir, state: { readFiles: [], editedFiles: [], mcpFailures: {} } });
        expect(blocked.decision).toBe('deny');
        expect(blocked.blockedBy).toBe('pre:gateguard-read-before-edit');

        const allowed = evaluatePreToolUse(event, {
            env: {},
            cwd: tempDir,
            state: { editedFiles: [], mcpFailures: {}, readFiles: [target] },
        });
        expect(allowed.decision).toBe('allow');

        const disabled = evaluatePreToolUse(event, {
            cwd: tempDir,
            state: { readFiles: [], editedFiles: [], mcpFailures: {} },
            env: { ONLY_ONE_DISABLED_HOOKS: 'pre:gateguard-read-before-edit' },
        });
        expect(disabled.decision).toBe('allow');
    });

    it('cảnh báo fail-open với file .md rác và MCP lỗi liên tiếp', () => {
        const docRes = evaluatePreToolUse(
            normalizeHookPayload({ tool_name: 'Write', tool_input: { content: '# Notes', file_path: join(tempDir, 'WALKTHROUGH.md') } }),
            { env: {}, cwd: tempDir },
        );
        expect(docRes.decision).toBe('allow');
        expect(docRes.warnings.some((w: string) => w.includes('pre:doc-file-warning'))).toBe(true);

        const mcpRes = evaluatePreToolUse(normalizeHookPayload({ tool_input: {}, tool_name: 'mcp__github__list_issues' }), {
            env: {},
            cwd: tempDir,
            state: { readFiles: [], editedFiles: [], mcpFailures: { github: 2 } },
        });
        expect(mcpRes.decision).toBe('allow');
        expect(mcpRes.warnings.some((w: string) => w.includes('pre:mcp-health-check'))).toBe(true);
    });

    describe('pre:ide-buffer-shield', () => {
        const run = (command: string, options: { ide?: 'claude'; edited?: string[]; env?: Record<string, string> } = {}) => {
            const payload =
                options.ide === 'claude'
                    ? { cwd: tempDir, tool_name: 'Bash', tool_input: { command } }
                    : { workspacePaths: [tempDir], toolCall: { name: 'run_command', args: { CommandLine: command } } };
            return evaluatePreToolUse(normalizeHookPayload(payload), {
                cwd: tempDir,
                env: options.env ?? {},
                state: { readFiles: [], mcpFailures: {}, editedFiles: options.edited ?? [join(tempDir, 'src/a.ts')] },
            });
        };

        it.each([
            'npx eslint --fix src/a.ts && npm run build',
            'npx eslint --fix .',
            'npx prettier --write src',
            'npm run lint:fix',
            'npm run format && npm test',
            `node -e 'fs.writeFileSync("src/a.ts", s)'`,
            "sed -i '' 's/a/b/' src/a.ts",
        ])('chặn terminal ghi đè file đã sửa qua IDE: %s', (command) => {
            expect(run(command).blockedBy).toBe('pre:ide-buffer-shield');
        });

        it.each([
            'npx eslint src/a.ts',
            'npx eslint --fix-dry-run --format json src/a.ts',
            'npm run format:check',
            'npx prettier --check src/a.ts',
            `node -e 'fs.writeFileSync("tmp/out.json", s)'`,
        ])('cho qua lệnh không ghi đè file đã sửa: %s', (command) => {
            expect(run(command).decision).toBe('allow');
        });

        it('cho qua khi chưa sửa file nào, khi dùng Claude Code hoặc khi tắt hook', () => {
            const command = 'npx eslint --fix src/a.ts';
            expect(run(command, { edited: [] }).decision).toBe('allow');
            expect(run(command, { ide: 'claude' }).decision).toBe('allow');
            expect(run(command, { env: { ONLY_ONE_DISABLED_HOOKS: 'pre:ide-buffer-shield' } }).decision).toBe('allow');
        });
    });
});
