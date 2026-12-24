import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// @ts-expect-error -- pure ESM .mjs hook library has no .d.ts declaration file
import { loadLatestSessionMetrics } from '../../../hooks/lib/hook-core.mjs';
import type { ConceptCriterion, ImageArtifact, RuntimeSanityCheck, TokenUsageSummary } from './aggregate-evidence.js';
import { extractPlannedTestsFromPlan, resolveTaskDir, saveEvidenceDoc } from './aggregate-evidence.js';
import { checkScopeAlignment, clearBaselineSnapshot, computeSessionDelta, readBaselineCreatedAt } from './check-scope-alignment.js';
import { isLintCompanion, runFormatGate, runLintGate } from './lint-gate.js';
import { recordTaskImprovement } from './record-improvement.js';

export interface HookSessionMetrics {
    toolCalls?: number;
    inputBytes?: number;
    subagentCalls?: number;
    subagentBytes?: number;
    retrySignals?: number;
    exactMainTokens?: number;
    exactSubagentTokens?: number;
}

export interface CollectTokenOptions {
    transcriptPath?: string;
    baseDir?: string;
    brainRoot?: string;
    sessionId?: string;
    claudeRoot?: string;
    claudeSessionId?: string;
    since?: string;
    hookMetrics?: HookSessionMetrics | null;
}

export interface FrictionPayload {
    skill: string;
    deficiency: string;
    cause: string;
    suggestion?: string;
}

export interface CloseOutOptions {
    taskRef: string;
    baseDir?: string;
    title?: string;
    testSuite: {
        command: string;
        status: 'PASS' | 'FAIL';
        passed: number;
        failed: number;
        total: number;
        duration: string;
    };
    conceptCriteria?: ConceptCriterion[];
    runtimeSanityChecks?: RuntimeSanityCheck[];
    imageArtifacts?: ImageArtifact[];
    retries?: number;
    friction?: FrictionPayload;
    transcriptPath?: string;
    sessionId?: string;
    actualChangedFiles?: string[];
    lintCompanions?: string[];
    skipScopeCheck?: boolean;
    dryRun?: boolean;
    writePlan?: boolean;
}

export interface PlanPatch {
    planPath: string;
    finalStatus: 'done' | 'fixed';
    completedAt: string;
    evidenceLink: string;
}

export interface CloseOutResult {
    ok: boolean;
    error?: string;
    resolvedTaskDir: string;
    folderName: string;
    slug: string;
    evidencePath?: string;
    evidenceLink?: string;
    improvementsPath: string | null;
    wouldCreateImprovements: boolean;
    tokenUsage: TokenUsageSummary;
    planUpdated: boolean;
    planPatch?: PlanPatch;
}

function readUsageNumbers(record: Record<string, any>): number {
    const usage = record.message?.usage || record.usage || record.tokenUsage || record.metadata?.usage;
    const source = usage && typeof usage === 'object' ? usage : record;
    const input = Number(source.input_tokens ?? source.inputTokens ?? 0) || 0;
    const output = Number(source.output_tokens ?? source.outputTokens ?? 0) || 0;
    const cache = Number(source.cache_read_input_tokens ?? source.cache_read_tokens ?? source.cacheReadInputTokens ?? 0) || 0;
    const cacheWrite = Number(source.cache_creation_input_tokens ?? 0) || 0;
    return Number(source.total_tokens ?? source.totalTokens ?? 0) || input + output + cache + cacheWrite;
}

function extractSubagentIds(record: Record<string, any>): string[] {
    const ids: string[] = [];
    const calls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
    for (const call of calls) {
        const cid = call?.result?.conversationId || call?.output?.conversationId;
        if (typeof cid === 'string' && cid.length > 0) ids.push(cid);
    }
    return ids;
}

function discoverWorkspaceTranscript(baseDir?: string, brainRoot?: string): string | null {
    const root = brainRoot || join(homedir(), '.gemini', 'antigravity', 'brain');
    if (!existsSync(root)) return null;
    try {
        const normBase = baseDir ? resolve(baseDir).replace(/\\/g, '/').toLowerCase() : '';
        const candidates = readdirSync(root, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => join(root, entry.name, '.system_generated', 'logs', 'transcript.jsonl'))
            .filter((file) => existsSync(file))
            .map((file) => ({ file, mtimeMs: statSync(file).mtimeMs }))
            .sort((a, b) => b.mtimeMs - a.mtimeMs);

        if (candidates.length === 0) return null;
        if (normBase) {
            // Never report another workspace's transcript as this task's exact usage.
            for (const candidate of candidates.slice(0, 12)) {
                const head = readFileSync(candidate.file, 'utf8').slice(0, 65536).replace(/\\\\/g, '/').replace(/\\/g, '/').toLowerCase();
                if (head.includes(normBase)) return candidate.file;
            }
            return null;
        }
        return candidates[0].file;
    } catch {
        return null;
    }
}

function findClaudeTranscript(sessionId: string, claudeRoot = join(homedir(), '.claude', 'projects')): string | null {
    if (!existsSync(claudeRoot)) return null;
    const files = readdirSync(claudeRoot).map((project) => join(claudeRoot, project, `${sessionId}.jsonl`));
    return files.find((file) => existsSync(file)) ?? null;
}

function sumClaudeSubagentTokens(transcriptPath: string, since?: string): number {
    const dir = join(transcriptPath.replace(/\.jsonl$/, ''), 'subagents');
    if (!existsSync(dir)) return 0;
    return readdirSync(dir)
        .filter((file) => file.endsWith('.jsonl'))
        .reduce((total, file) => total + sumJsonlTokens(join(dir, file), since).mainTokens, 0);
}

function sumJsonlTokens(
    transcriptPath: string,
    since?: string,
): {
    mainTokens: number;
    subagentTokens: number;
    found: boolean;
    subIds: Set<string>;
} {
    const subIds = new Set<string>();
    if (!existsSync(transcriptPath)) return { mainTokens: 0, subagentTokens: 0, found: false, subIds };
    const lines = readFileSync(transcriptPath, 'utf8').split(/\r?\n/).filter(Boolean);
    let mainTokens = 0;
    let subagentTokens = 0;
    let found = false;
    const countedByMessage = new Map<string, number>();
    for (const line of lines) {
        let record: Record<string, any>;
        try {
            record = JSON.parse(line);
        } catch {
            continue;
        }
        for (const id of extractSubagentIds(record)) subIds.add(id);
        const total = readUsageNumbers(record);
        if (total <= 0) continue;
        if (since && Date.parse(record.timestamp ?? record.created_at) < Date.parse(since)) continue;
        found = true;
        // Claude Code writes one line per content block and repeats the same message usage on each.
        const messageId = record.message?.id;
        if (messageId) {
            mainTokens += total - (countedByMessage.get(messageId) ?? 0);
            countedByMessage.set(messageId, total);
            continue;
        }
        if (record.subagent || record.parentConversationId || record.role === 'subagent') {
            subagentTokens += total;
        } else {
            mainTokens += total;
        }
    }
    return { mainTokens, subagentTokens, found, subIds };
}

function extractNumericUsageFromJsonl(transcriptPath: string, brainRoot?: string, since?: string): TokenUsageSummary | null {
    if (!existsSync(transcriptPath)) return null;
    try {
        const main = sumJsonlTokens(transcriptPath, since);
        let subTokens = main.subagentTokens + sumClaudeSubagentTokens(transcriptPath, since);
        let found = main.found;
        const resolvedBrain = brainRoot || resolve(dirname(transcriptPath), '../../..');
        for (const subId of main.subIds) {
            const subPath = join(resolvedBrain, subId, '.system_generated', 'logs', 'transcript.jsonl');
            const sub = sumJsonlTokens(subPath, since);
            if (sub.found) {
                found = true;
                subTokens += sub.mainTokens + sub.subagentTokens;
            }
        }
        if (!found) return null;
        return {
            source: 'exact',
            totalTokens: main.mainTokens + subTokens,
            mainAgentTokens: main.mainTokens,
            subagentTokens: subTokens,
        };
    } catch {
        return null;
    }
}

export function collectHybridTokenUsage(options: CollectTokenOptions = {}): TokenUsageSummary {
    const discovered = options.claudeSessionId
        ? findClaudeTranscript(options.claudeSessionId, options.claudeRoot)
        : discoverWorkspaceTranscript(options.baseDir, options.brainRoot);
    const transcriptPath = options.transcriptPath || discovered;
    if (transcriptPath) {
        const exact = extractNumericUsageFromJsonl(transcriptPath, options.brainRoot, options.since);
        if (exact) return exact;
    }

    const metrics =
        options.hookMetrics !== undefined ? options.hookMetrics : loadLatestSessionMetrics(options.sessionId ?? options.claudeSessionId);
    if (metrics) {
        const exactMain = Number(metrics.exactMainTokens || 0);
        const exactSub = Number(metrics.exactSubagentTokens || 0);
        if (exactMain + exactSub > 0) {
            return {
                source: 'exact',
                totalTokens: exactMain + exactSub,
                mainAgentTokens: exactMain,
                subagentTokens: exactSub,
                toolCalls: Number(metrics.toolCalls || 0),
            };
        }

        const totalBytes = Number(metrics.inputBytes || 0);
        const subBytes = Number(metrics.subagentBytes || 0);
        const mainBytes = Math.max(0, totalBytes - subBytes);
        const toolCalls = Number(metrics.toolCalls || 0);
        const subCalls = Number(metrics.subagentCalls || 0);
        const mainCalls = Math.max(0, toolCalls - subCalls);

        const mainTokens = Math.ceil(mainBytes / 4) + mainCalls * 180;
        const subagentTokens = Math.ceil(subBytes / 4) + subCalls * 180;
        return {
            source: 'estimated',
            totalTokens: mainTokens + subagentTokens,
            mainAgentTokens: mainTokens,
            subagentTokens,
            toolCalls,
            note: 'Estimated from hook session bytes and tool calls (~est)',
        };
    }

    return {
        source: 'estimated',
        totalTokens: 0,
        mainAgentTokens: 0,
        subagentTokens: 0,
        note: 'No exact transcript usage or hook session metrics available',
    };
}

export function updatePlanDocumentAtomically(
    planPath: string,
    options: { evidenceLink: string; completedAt?: string; finalStatus?: 'done' | 'fixed' },
): void {
    const raw = readFileSync(planPath, 'utf8');
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    const normalized = raw.replace(/\r\n/g, '\n');
    const completedAt = options.completedAt || new Date().toISOString().slice(0, 10);
    const finalStatus = options.finalStatus || (planPath.endsWith('debug.md') ? 'fixed' : 'done');

    let updated = normalized
        .replace(/^status:\s*(planned|planning|in-progress|open)\s*$/m, `status: ${finalStatus}`)
        .replace(/^completed_at:\s*.*$/m, `completed_at: ${completedAt}`)
        .replace(/^(- \*\*Status\*\*:\s*`)\[[\s/]\]`$/gm, '$1[x]`');

    const linkLine = `- **Verification Evidence**: [evidence.md](${options.evidenceLink})`;
    if (!updated.includes('[evidence.md](')) {
        if (/^## Section 3\./m.test(updated)) {
            updated = updated.replace(/(^## Section 3\.[^\n]*\n)/m, `$1\n${linkLine}\n`);
        } else {
            updated = `${updated.trimEnd()}\n\n${linkLine}\n`;
        }
    }

    const finalContent = eol === '\r\n' ? updated.replace(/\n/g, '\r\n') : updated;
    writeFileSync(planPath, finalContent, 'utf8');
}

function getGitChangedFiles(cwd: string): string[] {
    try {
        const rawDiff = execFileSync('git', ['status', '--porcelain', '-uall'], { cwd, encoding: 'utf8' });
        return rawDiff
            .split(/\r?\n/)
            .map((line) => line.slice(3).trim())
            .filter(Boolean);
    } catch {
        return [];
    }
}

export function runCloseOutGate(options: CloseOutOptions): CloseOutResult {
    const baseDir = options.baseDir || process.cwd();
    const resolved = resolveTaskDir(options.taskRef, baseDir);
    const planPath = existsSync(join(resolved.taskDir, 'plan.md')) ? join(resolved.taskDir, 'plan.md') : join(resolved.taskDir, 'debug.md');

    const tokenUsage = collectHybridTokenUsage({
        transcriptPath: options.transcriptPath,
        baseDir,
        sessionId: options.sessionId,
        claudeSessionId: process.env.CLAUDE_CODE_SESSION_ID,
        since: readBaselineCreatedAt(baseDir, resolved.folderName),
    });
    const retries = Number(options.retries || 0);
    const shouldCreateImprovements = Boolean(options.friction || retries > 0);

    if (!existsSync(planPath)) {
        return {
            ok: false,
            error: `Không tìm thấy plan.md hoặc debug.md trong ${resolved.taskDir}`,
            resolvedTaskDir: resolved.taskDir,
            folderName: resolved.folderName,
            slug: resolved.slug,
            improvementsPath: null,
            wouldCreateImprovements: shouldCreateImprovements,
            tokenUsage,
            planUpdated: false,
        };
    }

    const changedFiles = options.dryRun
        ? []
        : computeSessionDelta(baseDir, resolved.folderName, options.actualChangedFiles ?? getGitChangedFiles(baseDir));

    if (!options.skipScopeCheck && !options.dryRun) {
        const scope = checkScopeAlignment(readFileSync(planPath, 'utf8'), changedFiles);
        const companions = new Set((options.lintCompanions ?? []).map((file) => file.replace(/\\/g, '/').replace(/^\.\//, '').trim()));
        const unexpectedFiles = scope.unexpectedFiles.filter(
            (file) => !companions.has(file) || !isLintCompanion(baseDir, file, scope.plannedFiles),
        );
        if (unexpectedFiles.length > 0 || scope.missingFiles.length > 0) {
            return {
                ok: false,
                error: `Phát hiện lệch phạm vi (scope drift): unexpected=[${unexpectedFiles.join(', ')}], missing=[${scope.missingFiles.join(', ')}]`,
                resolvedTaskDir: resolved.taskDir,
                folderName: resolved.folderName,
                slug: resolved.slug,
                improvementsPath: null,
                wouldCreateImprovements: shouldCreateImprovements,
                tokenUsage,
                planUpdated: false,
            };
        }
    }

    if (options.dryRun) {
        return {
            ok: true,
            resolvedTaskDir: resolved.taskDir,
            folderName: resolved.folderName,
            slug: resolved.slug,
            improvementsPath: null,
            wouldCreateImprovements: shouldCreateImprovements,
            tokenUsage,
            planUpdated: false,
        };
    }

    const lint = runLintGate(baseDir, changedFiles);
    const format = runFormatGate(baseDir, changedFiles);
    if (lint.status === 'FAIL' || format.status === 'FAIL') {
        const errors = [
            lint.status === 'FAIL' ? `Lint Gate: ESLint chưa đạt trên file đã sửa:\n${lint.output}` : '',
            format.status === 'FAIL' ? `Format Gate: Prettier chưa đạt trên file đã sửa:\n${format.output}` : '',
        ];
        return {
            ok: false,
            error: errors.filter(Boolean).join('\n'),
            resolvedTaskDir: resolved.taskDir,
            folderName: resolved.folderName,
            slug: resolved.slug,
            improvementsPath: null,
            wouldCreateImprovements: shouldCreateImprovements,
            tokenUsage,
            planUpdated: false,
        };
    }
    const lintChecks: RuntimeSanityCheck[] = [];
    if (lint.status === 'PASS') {
        lintChecks.push({ command: `eslint ${lint.files.join(' ')}`, exitCode: 0, outputSnippet: 'No ESLint errors', status: 'PASS' });
    }
    if (format.status === 'PASS') {
        lintChecks.push({
            command: `prettier --check ${format.files.join(' ')}`,
            exitCode: 0,
            outputSnippet: 'All files formatted',
            status: 'PASS',
        });
    }

    const plannedTestCases = extractPlannedTestsFromPlan(planPath);
    const evidenceLink = saveEvidenceDoc(
        {
            taskSlug: resolved.folderName,
            title: options.title || resolved.slug,
            testSuite: options.testSuite,
            conceptCriteria: options.conceptCriteria,
            plannedTestCases,
            runtimeSanityChecks: [...(options.runtimeSanityChecks ?? []), ...lintChecks],
            imageArtifacts: options.imageArtifacts,
            tokenUsage,
        },
        baseDir,
    );

    const evidencePath = join(resolved.taskDir, 'evidence.md');
    if (!existsSync(evidencePath)) {
        return {
            ok: false,
            error: 'Fail-Closed Gate: Không thể xác nhận evidence.md trên đĩa.',
            resolvedTaskDir: resolved.taskDir,
            folderName: resolved.folderName,
            slug: resolved.slug,
            improvementsPath: null,
            wouldCreateImprovements: shouldCreateImprovements,
            tokenUsage,
            planUpdated: false,
        };
    }

    let improvementsPath: string | null = null;
    if (shouldCreateImprovements) {
        const friction = options.friction || {
            skill: 'only-one-apply',
            deficiency: `Task required ${retries} retry iteration(s) during execution.`,
            cause: 'Automated Red Feedback Loop detected test/runtime failure before passing.',
        };
        improvementsPath = recordTaskImprovement({
            slug: resolved.folderName,
            targetSkills: [friction.skill],
            deficiency: friction.deficiency,
            cause: friction.cause,
            suggestion: friction.suggestion,
            baseDir,
        });
    }

    const completedAt = new Date().toISOString().slice(0, 10);
    const finalStatus: 'done' | 'fixed' = planPath.endsWith('debug.md') ? 'fixed' : 'done';
    const planPatch: PlanPatch = { planPath, finalStatus, completedAt, evidenceLink };
    let planUpdated = false;
    if (options.writePlan) {
        updatePlanDocumentAtomically(planPath, { evidenceLink, completedAt, finalStatus });
        planUpdated = true;
    }
    clearBaselineSnapshot(baseDir, resolved.folderName);

    return {
        ok: true,
        resolvedTaskDir: resolved.taskDir,
        folderName: resolved.folderName,
        slug: resolved.slug,
        evidencePath,
        evidenceLink,
        improvementsPath,
        wouldCreateImprovements: shouldCreateImprovements,
        tokenUsage,
        planUpdated,
        planPatch,
    };
}

function parseArg(args: string[], flag: string): string | undefined {
    const idx = args.indexOf(flag);
    return idx !== -1 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename || '')) {
    const args = process.argv.slice(2);
    const taskRef = args[0];
    if (!taskRef || taskRef.startsWith('--')) {
        console.error(
            'Usage: npx tsx close-out.ts <task-folder-or-plan> --test-cmd "<cmd>" --passed <n> --total <n> --duration "<d>" [--retries <n>] [--friction "skill|deficiency|cause"] [--lint-companion <file,file>] [--transcript <path>] [--write-plan] [--dry-run]',
        );
        process.exit(1);
    }

    const passed = Number(parseArg(args, '--passed') ?? 0);
    const total = Number(parseArg(args, '--total') ?? passed);
    const failed = Math.max(0, total - passed);
    const frictionRaw = parseArg(args, '--friction');
    let friction: FrictionPayload | undefined;
    if (frictionRaw) {
        const [skill, deficiency, cause, suggestion] = frictionRaw.split('|');
        if (skill && deficiency && cause) {
            friction = { skill: skill.trim(), deficiency: deficiency.trim(), cause: cause.trim(), suggestion: suggestion?.trim() };
        }
    }

    const result = runCloseOutGate({
        taskRef,
        title: parseArg(args, '--title'),
        testSuite: {
            command: parseArg(args, '--test-cmd') || 'npm test',
            status: failed === 0 ? 'PASS' : 'FAIL',
            passed,
            failed,
            total,
            duration: parseArg(args, '--duration') || '0s',
        },
        retries: Number(parseArg(args, '--retries') ?? 0),
        friction,
        lintCompanions: parseArg(args, '--lint-companion')?.split(','),
        transcriptPath: parseArg(args, '--transcript'),
        sessionId: parseArg(args, '--session-id'),
        skipScopeCheck: args.includes('--skip-scope-check'),
        dryRun: args.includes('--dry-run'),
        writePlan: args.includes('--write-plan'),
    });

    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exit(1);
}
