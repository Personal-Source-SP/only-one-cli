import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PROFILE_RANK = { minimal: 1, standard: 2, strict: 3 };
const DEFAULT_MAX_BYTES = 1048576;
const DEFAULT_IDLE_TIMEOUT_MS = 3000;

export const normalizePath = (value) => String(value || '').replace(/\\/g, '/').replace(/^\.\//, '').trim();

export function isHookEnabled(hookId, minProfile = 'standard', env = process.env) {
    const master = String(env.ONLY_ONE_HOOKS_ENABLED ?? 'true').trim().toLowerCase();
    if (['0', 'false', 'no', 'off'].includes(master)) return false;

    const disabled = new Set(
        String(env.ONLY_ONE_DISABLED_HOOKS || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
    );
    if (disabled.has(hookId)) return false;

    const activeProfile = String(env.ONLY_ONE_HOOK_PROFILE || 'standard').trim().toLowerCase();
    const activeRank = PROFILE_RANK[activeProfile] ?? PROFILE_RANK.standard;
    const requiredRank = PROFILE_RANK[minProfile] ?? PROFILE_RANK.standard;
    return activeRank >= requiredRank;
}

export function normalizeHookPayload(payload, ideHint) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('Invalid hook payload');
    }

    const isAgy = ideHint === 'antigravity' || Boolean(payload.toolCall);
    const ide = isAgy ? 'antigravity' : 'claude';
    const rawTool = isAgy ? String(payload.toolCall?.name || '') : String(payload.tool_name || '');
    const args = isAgy ? payload.toolCall?.args || {} : payload.tool_input || {};
    const lower = rawTool.toLowerCase();

    let tool = rawTool;
    if (lower === 'run_command' || lower === 'bash') tool = 'Bash';
    else if (lower === 'powershell') tool = 'PowerShell';
    else if (['write_file', 'write_to_file', 'write'].includes(lower)) tool = 'Write';
    else if (['edit_file', 'replace_file_content', 'multi_replace_file_content', 'edit', 'multiedit'].includes(lower)) tool = 'Edit';
    else if (['read_file', 'view_file', 'read'].includes(lower)) tool = 'Read';
    else if (['grep', 'glob', 'find_by_name', 'grep_search', 'search'].includes(lower)) tool = 'Search';
    else if (rawTool.startsWith('mcp__')) tool = 'MCP';

    const filePath = String(args.file_path || args.TargetFile || args.Path || args.path || args.file || '');
    const content = String(args.content || args.Content || args.CodeContent || args.ReplacementContent || args.new_string || '');
    const command = String(args.command || args.CommandLine || '');
    const mcpMatch = rawTool.match(/^mcp__([^_]+)__/);
    const mcpServer = mcpMatch ? mcpMatch[1] : String(args.ServerName || '');

    const cwd = isAgy && Array.isArray(payload.workspacePaths) && payload.workspacePaths[0]
        ? String(payload.workspacePaths[0])
        : String(payload.cwd || process.cwd());
    const sessionId = String(payload.session_id || payload.conversationId || 'default');

    const isSubagent = Boolean(payload.subagent || payload.parentConversationId || lower === 'invoke_subagent');
    const rawUsage = payload.usage && typeof payload.usage === 'object' ? payload.usage : null;
    const usage = rawUsage
        ? {
              inputTokens: Number(rawUsage.input_tokens ?? rawUsage.inputTokens ?? 0) || 0,
              outputTokens: Number(rawUsage.output_tokens ?? rawUsage.outputTokens ?? 0) || 0,
              totalTokens: Number(rawUsage.total_tokens ?? rawUsage.totalTokens ?? 0) || 0,
          }
        : null;
    let payloadBytes = 0;
    try {
        payloadBytes = Buffer.byteLength(JSON.stringify(args), 'utf8');
    } catch {
        payloadBytes = Buffer.byteLength(content + command + filePath, 'utf8');
    }

    return { ide, rawTool, tool, filePath, content, command, mcpServer, cwd, sessionId, isSubagent, usage, payloadBytes };
}

export function readBoundedStdin(stream = process.stdin, options = {}) {
    const maxBytes = Number(options.maxBytes || process.env.ONLY_ONE_HOOK_INPUT_MAX_BYTES || DEFAULT_MAX_BYTES);
    const idleTimeoutMs = Number(options.idleTimeoutMs ?? process.env.ONLY_ONE_HOOK_IDLE_TIMEOUT_MS ?? DEFAULT_IDLE_TIMEOUT_MS);

    return new Promise((resolvePromise) => {
        const chunks = [];
        let bytes = 0;
        let settled = false;
        let timer = null;

        const finish = (result) => {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            resolvePromise(result);
        };

        if (idleTimeoutMs > 0) {
            timer = setTimeout(() => {
                stream.destroy?.();
                finish({ raw: Buffer.concat(chunks).toString('utf8'), truncated: true, timedOut: true });
            }, idleTimeoutMs);
        }

        stream.on('data', (chunk) => {
            bytes += chunk.length;
            if (bytes > maxBytes) {
                stream.destroy?.();
                finish({ raw: '', truncated: true, timedOut: false });
            } else if (!settled) {
                chunks.push(chunk);
            }
        });
        stream.once('error', () => finish({ raw: '', truncated: true, timedOut: false }));
        stream.once('end', () => finish({ raw: Buffer.concat(chunks).toString('utf8'), truncated: false, timedOut: false }));
    });
}

function sessionStatePath(sessionId) {
    const hash = createHash('sha256').update(String(sessionId || 'default')).digest('hex').slice(0, 16);
    const dir = join(tmpdir(), 'only-one-hooks');
    mkdirSync(dir, { recursive: true });
    return join(dir, `${hash}.json`);
}

const DEFAULT_METRICS = () => ({
    toolCalls: 0,
    inputBytes: 0,
    subagentCalls: 0,
    subagentBytes: 0,
    retrySignals: 0,
    exactMainTokens: 0,
    exactSubagentTokens: 0,
});

export function loadSessionState(sessionId) {
    const file = sessionStatePath(sessionId);
    if (!existsSync(file)) return { readFiles: [], editedFiles: [], mcpFailures: {}, metrics: DEFAULT_METRICS() };
    try {
        const parsed = JSON.parse(readFileSync(file, 'utf8'));
        return {
            readFiles: Array.isArray(parsed.readFiles) ? parsed.readFiles : [],
            editedFiles: Array.isArray(parsed.editedFiles) ? parsed.editedFiles : [],
            mcpFailures: parsed.mcpFailures && typeof parsed.mcpFailures === 'object' ? parsed.mcpFailures : {},
            metrics: parsed.metrics && typeof parsed.metrics === 'object' ? { ...DEFAULT_METRICS(), ...parsed.metrics } : DEFAULT_METRICS(),
        };
    } catch {
        return { readFiles: [], editedFiles: [], mcpFailures: {}, metrics: DEFAULT_METRICS() };
    }
}

export function loadLatestSessionMetrics(sessionId) {
    if (sessionId) {
        return loadSessionState(sessionId).metrics;
    }
    try {
        const dir = join(tmpdir(), 'only-one-hooks');
        if (!existsSync(dir)) return null;
        const files = readdirSync(dir)
            .filter((f) => f.endsWith('.json'))
            .map((f) => ({ path: join(dir, f), mtimeMs: statSync(join(dir, f)).mtimeMs }))
            .sort((a, b) => b.mtimeMs - a.mtimeMs);
        if (files.length === 0) return null;
        const parsed = JSON.parse(readFileSync(files[0].path, 'utf8'));
        return parsed.metrics && typeof parsed.metrics === 'object' ? { ...DEFAULT_METRICS(), ...parsed.metrics } : null;
    } catch {
        return null;
    }
}

export function saveSessionState(sessionId, state) {
    try {
        writeFileSync(sessionStatePath(sessionId), JSON.stringify(state), 'utf8');
    } catch {
        // Non-blocking state persistence
    }
}

export function emitHookOutcome(ide, outcome) {
    for (const warning of outcome.warnings || []) {
        process.stderr.write(`${warning}\n`);
    }
    if (ide === 'antigravity') {
        const body = outcome.decision === 'deny'
            ? { decision: 'deny', reason: outcome.reason || 'Blocked by only-one safety hook' }
            : { decision: 'allow' };
        process.stdout.write(`${JSON.stringify(body)}\n`);
        process.exitCode = 0;
        return;
    }
    if (outcome.decision === 'deny') {
        process.stderr.write(`${outcome.reason || 'Blocked by only-one safety hook'}\n`);
        process.exitCode = 2;
    } else {
        process.exitCode = 0;
    }
}
