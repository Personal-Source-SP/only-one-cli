#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    isHookEnabled,
    loadSessionState,
    normalizeHookPayload,
    normalizePath,
    readBoundedStdin,
    saveSessionState,
} from './lib/hook-core.mjs';
import { buildSessionStartContext, saveSessionCheckpoint } from './lib/session-memory.mjs';

const TEST_FILE_REGEX = /(\.test\.|\.spec\.|_test\.)/i;
const JS_TS_REGEX = /\.(ts|tsx|js|jsx|mjs|cjs)$/i;

export function handlePostToolUse(event, state, env = process.env) {
    if (!isHookEnabled('post:session-state-tracker', 'standard', env)) return state;
    const prevMetrics = state.metrics || {
        toolCalls: 0,
        inputBytes: 0,
        subagentCalls: 0,
        subagentBytes: 0,
        retrySignals: 0,
        exactMainTokens: 0,
        exactSubagentTokens: 0,
    };
    const next = {
        readFiles: [...(state.readFiles || [])],
        editedFiles: [...(state.editedFiles || [])],
        mcpFailures: { ...(state.mcpFailures || {}) },
        metrics: { ...prevMetrics },
    };

    const bytes = Number(event.payloadBytes || 0);
    next.metrics.toolCalls += 1;
    next.metrics.inputBytes += bytes;
    if (event.isSubagent) {
        next.metrics.subagentCalls += 1;
        next.metrics.subagentBytes += bytes;
    }
    if (event.usage) {
        const total = event.usage.totalTokens || event.usage.inputTokens + event.usage.outputTokens;
        if (event.isSubagent) next.metrics.exactSubagentTokens += total;
        else next.metrics.exactMainTokens += total;
    }

    if ((event.tool === 'Read' || event.tool === 'Search') && event.filePath) {
        const norm = normalizePath(event.filePath);
        if (!next.readFiles.includes(norm)) next.readFiles.push(norm);
    }
    if ((event.tool === 'Write' || event.tool === 'Edit') && event.filePath) {
        const norm = normalizePath(event.filePath);
        if (!next.readFiles.includes(norm)) next.readFiles.push(norm);
        if (!next.editedFiles.includes(norm)) next.editedFiles.push(norm);
    }
    if (event.tool === 'MCP' && event.mcpServer) {
        next.mcpFailures[event.mcpServer] = 0;
    }
    return next;
}

export function handlePostToolUseFailure(event, state, env = process.env) {
    if (!isHookEnabled('post:mcp-failure-tracker', 'standard', env)) return state;
    const prevMetrics = state.metrics || {
        toolCalls: 0,
        inputBytes: 0,
        subagentCalls: 0,
        subagentBytes: 0,
        retrySignals: 0,
        exactMainTokens: 0,
        exactSubagentTokens: 0,
    };
    const next = {
        readFiles: [...(state.readFiles || [])],
        editedFiles: [...(state.editedFiles || [])],
        mcpFailures: { ...(state.mcpFailures || {}) },
        metrics: { ...prevMetrics, retrySignals: Number(prevMetrics.retrySignals || 0) + 1 },
    };
    if (event.tool === 'MCP' && event.mcpServer) {
        next.mcpFailures[event.mcpServer] = Number(next.mcpFailures[event.mcpServer] || 0) + 1;
    }
    return next;
}

export function evaluateStopBatch(state, options = {}) {
    const env = options.env || process.env;
    const cwd = options.cwd || process.cwd();
    const warnings = [];
    const edited = [...new Set(state.editedFiles || [])];
    const existingFiles = edited.map((f) => resolve(cwd, f)).filter((abs) => existsSync(abs));
    const jsTsFiles = existingFiles.filter((f) => JS_TS_REGEX.test(f));

    if (!options.skipExternalTools && jsTsFiles.length > 0 && isHookEnabled('stop:batch-format-typecheck', 'standard', env)) {
        const isWin = process.platform === 'win32';
        const fmt = spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'prettier', '--check', ...jsTsFiles], {
            cwd, timeout: 15000, encoding: 'utf8', shell: isWin,
        });
        if (fmt.status && fmt.status !== 0) {
            warnings.push('⚠️ [stop:batch-format-typecheck] Phát hiện tệp chưa đúng chuẩn Prettier (chạy `npm run format` để định dạng).');
        }
        if (existsSync(resolve(cwd, 'tsconfig.json'))) {
            const tsc = spawnSync(isWin ? 'npx.cmd' : 'npx', ['--no-install', 'tsc', '--noEmit'], {
                cwd, timeout: 30000, encoding: 'utf8', shell: isWin,
            });
            if (tsc.status && tsc.status !== 0) {
                const snippet = String(tsc.stdout || tsc.stderr || '').split(/\r?\n/).slice(0, 6).join('\n');
                warnings.push(`⚠️ [stop:batch-format-typecheck] Phát hiện lỗi TypeScript:\n${snippet}`);
            }
        }
    }

    if (isHookEnabled('stop:check-console-log', 'standard', env)) {
        for (const abs of jsTsFiles) {
            if (TEST_FILE_REGEX.test(abs)) continue;
            try {
                const content = readFileSync(abs, 'utf8');
                if (/\bconsole\.log\s*\(/.test(content)) {
                    warnings.push(`⚠️ [stop:check-console-log] Phát hiện console.log trong tệp đã sửa: ${abs}`);
                }
            } catch {
                // Ignore unreadable files
            }
        }
    }

    return { warnings, nextState: { ...state, editedFiles: [] } };
}

async function main() {
    const modeIdx = process.argv.indexOf('--event');
    const mode = modeIdx !== -1 ? process.argv[modeIdx + 1] : 'post';
    const { raw } = await readBoundedStdin(process.stdin);
    if (!raw.trim()) return;
    try {
        const payload = JSON.parse(raw);
        const event = normalizeHookPayload(payload);
        const state = loadSessionState(event.sessionId);
        if (mode === 'post') {
            saveSessionState(event.sessionId, handlePostToolUse(event, state));
        } else if (mode === 'failure') {
            saveSessionState(event.sessionId, handlePostToolUseFailure(event, state));
        } else if (mode === 'stop') {
            const { warnings, nextState } = evaluateStopBatch(state, { cwd: event.cwd });
            saveSessionState(event.sessionId, nextState);
            for (const w of warnings) process.stderr.write(`${w}\n`);
        } else if (mode === 'precompact' && isHookEnabled('precompact:save-checkpoint', 'standard')) {
            saveSessionCheckpoint(event.cwd, { editedFiles: state.editedFiles || [], note: 'Saved automatically before compaction' });
        } else if (mode === 'sessionstart' && isHookEnabled('session:start-hydrate', 'standard')) {
            const hydrated = buildSessionStartContext(event.cwd);
            if (hydrated) {
                process.stdout.write(`${JSON.stringify({ additionalContext: hydrated })}\n`);
            }
        }
    } catch {
        // Fail-open for post/stop quality hooks
    }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
    main();
}
