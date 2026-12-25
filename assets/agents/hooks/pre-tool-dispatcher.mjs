#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
    emitHookOutcome,
    isHookEnabled,
    loadSessionState,
    normalizeHookPayload,
    normalizePath,
    readBoundedStdin,
} from './lib/hook-core.mjs';
import { saveSessionCheckpoint, shouldSuggestPlanToConceptCompact } from './lib/session-memory.mjs';
import { validateTaskDocByPath } from './lib/task-doc-validator.mjs';

const SECRET_REGEX =
    /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/;
const PROTECTED_CONFIG_REGEX =
    /(\.agents\/hooks|\.claude\/hooks|\.gemini\/(config\/)?hooks|\.claude\/settings\.json|hooks\.json|eslint\.config\.|\.prettierrc)/i;
const HEAVY_CMD_REGEX = /\b(npm run build|npm run lint|npm run format:check|tsc\s+--noEmit)\b/i;
const DESTRUCTIVE_SHELL_REGEX =
    /(\bgit\s+push\b[^\n]*(--force|-f)\b[^\n]*\b(main|master|production)\b|\bgit\s+reset\s+--hard\b|\brm\s+-[a-z]*r[a-z]*f\s+(\/|\.|~|\*)(\s|$)|\bRemove-Item\b[^\n]*-Recurse[^\n]*-Force[^\n]*([A-Za-z]:\\(\s|$)|\/(\s|$)))/i;
const BULK_REWRITE_REGEX =
    /(\beslint\b[^\n|;&]*\s--fix(?=\s|$)|\bprettier\b[^\n|;&]*\s(--write|-w)(?=\s|$)|\b(npm|pnpm|yarn)\s+(run\s+)?(lint:fix|format|prettier|prettier:write)(?=\s|$|[;&|])|\b(npm|pnpm|yarn)\s+(run\s+)?lint\b[^\n|;&]*\s--fix(?=\s|$))/i;
const DIRECT_REWRITE_REGEX = /^(?:npx\s+)?(?:eslint|prettier)\s+(.+)$/i;
const REWRITE_FLAGS = new Set(['--fix', '--write', '-w']);
const SOURCE_FILE_REGEX = /^[^*?{}$`]+\.[a-z]+$/i;
const SCRIPT_WRITE_REGEX = /(\bsed\s+-i|\bperl\s+-[a-z]*i|writeFileSync|write_text|\bopen\([^)]*['"][wa]['"])/i;
const CONVENTIONAL_MSG_REGEX = /^(feat|fix|refactor|docs|test|chore|perf|ci|build|style)(\([^)]+\))?!?:\s+.+/;
const ALLOWED_DOC_REGEX =
    /(^|\/)(only-one\/(tasks|archives|rules)\/|docs\/|README\.md$|CHANGELOG\.md$|CONTRIBUTING\.md$|LICENSE(\.md)?$|SKILL\.md$|CONTEXT\.md$|CLAUDE\.md$|AGENTS\.md$)/i;

// Only a direct eslint/prettier call that lists plain files can be proven safe; anything else stays blocked.
function targetsOnlyUneditedFiles(command, editedFiles, cwd) {
    if (/(^|[\s;&|])cd\s/.test(command)) return false;
    const edited = new Set(editedFiles.map((file) => normalizePath(resolve(cwd, file))));
    const segments = command.split(/&&|\|\||[;|\n]/).map((part) => part.trim());
    return segments
        .filter((segment) => BULK_REWRITE_REGEX.test(segment))
        .every((segment) => {
            const args = (segment.match(DIRECT_REWRITE_REGEX)?.[1] ?? '').split(/\s+/).map((arg) => arg.replace(/^["']|["']$/g, ''));
            const targets = args.filter((arg) => !REWRITE_FLAGS.has(arg));
            return (
                targets.length > 0 &&
                targets.every((arg) => !arg.startsWith('-') && SOURCE_FILE_REGEX.test(arg) && !edited.has(normalizePath(resolve(cwd, arg))))
            );
        });
}

function rewritesEditedFile(command, editedFiles, cwd) {
    if (editedFiles.length === 0) return false;
    if (BULK_REWRITE_REGEX.test(command) && !targetsOnlyUneditedFiles(command, editedFiles, cwd)) return true;
    if (!SCRIPT_WRITE_REGEX.test(command)) return false;
    const root = `${normalizePath(resolve(cwd))}/`;
    return editedFiles.some((file) => command.includes(normalizePath(file).replace(root, '')));
}

function isInPlanningPhase(cwd) {
    const tasksDir = join(cwd, 'only-one', 'tasks');
    if (!existsSync(tasksDir)) return false;
    try {
        for (const entry of readdirSync(tasksDir, { withFileTypes: true })) {
            if (!entry.isDirectory()) continue;
            const dir = join(tasksDir, entry.name);
            if (existsSync(join(dir, 'concept.md')) && !existsSync(join(dir, 'plan.md'))) return true;
            const planFile = join(dir, 'plan.md');
            if (existsSync(planFile) && /status:\s*planning/i.test(readFileSync(planFile, 'utf8'))) return true;
        }
    } catch {
        return false;
    }
    return false;
}

// Frontmatter written by generateEvidenceReport in only-one-apply/scripts/aggregate-evidence.ts.
const GENERATED_EVIDENCE_REGEX = /^---\r?\ntask_slug: \S+\r?\nstatus: (verified|partial)\r?\nverified_at: \S+\r?\n---/;

function checkStagedTaskCloseOut(cwd) {
    let stagedFiles = [];
    try {
        const out = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], {
            cwd,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        stagedFiles = out
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);
    } catch {
        return null;
    }
    if (stagedFiles.length === 0) return null;

    const hasCodeChanges = stagedFiles.some((f) => !f.startsWith('only-one/') && !f.startsWith('docs/') && !/\.md$/i.test(f));
    for (const file of stagedFiles) {
        const match = file.match(/^only-one\/tasks\/([^/]+)\/(plan|debug)\.md$/);
        if (!match) continue;
        const [, slug, docType] = match;
        const fullPath = join(cwd, file);
        if (!existsSync(fullPath)) continue;
        const content = readFileSync(fullPath, 'utf8');
        const statusMatch = content.match(/^---[\s\S]*?\bstatus:\s*(\S+)[\s\S]*?---/);
        const status = statusMatch?.[1]?.toLowerCase() ?? '';
        if (hasCodeChanges && status === 'planned') {
            return `🛑 [pre:pre-commit-quality] Task '${slug}' đang stage cùng code nhưng ${docType}.md vẫn ở 'status: planned'. Hãy chạy close-out.ts và cập nhật ${docType}.md trước khi commit.`;
        }
        if (status !== 'done' && status !== 'fixed') continue;
        const evidencePath = join(cwd, 'only-one', 'tasks', slug, 'evidence.md');
        if (!existsSync(evidencePath)) {
            return `🛑 [pre:pre-commit-quality] Task '${slug}' có 'status: ${status}' nhưng thiếu evidence.md. Hãy chạy close-out.ts để sinh evidence.md trước khi commit.`;
        }
        if (!GENERATED_EVIDENCE_REGEX.test(readFileSync(evidencePath, 'utf8'))) {
            return `🛑 [pre:pre-commit-quality] evidence.md của task '${slug}' không do close-out.ts sinh ra. Hãy chạy lại close-out.ts, không tự viết evidence.md.`;
        }
    }
    return null;
}

export function evaluatePreToolUse(event, options = {}) {
    const env = options.env || process.env;
    const cwd = options.cwd || event.cwd || process.cwd();
    const state = options.state || loadSessionState(event.sessionId);
    const warnings = [];
    const normFile = normalizePath(event.filePath);

    // 1. pre:no-secrets (minimal+, fail-closed)
    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:no-secrets', 'minimal', env)) {
        if (SECRET_REGEX.test(event.content)) {
            return {
                decision: 'deny',
                blockedBy: 'pre:no-secrets',
                reason: '🛑 [pre:no-secrets] Phát hiện secret/token hardcode. Hãy dùng biến môi trường.',
                warnings,
            };
        }
    }

    // 2. pre:protect-configs (minimal+, fail-closed)
    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:protect-configs', 'minimal', env)) {
        if (PROTECTED_CONFIG_REGEX.test(normFile)) {
            return {
                decision: 'deny',
                blockedBy: 'pre:protect-configs',
                reason: `🛑 [pre:protect-configs] Không được phép tự ý chỉnh sửa cấu hình nhạy cảm: ${event.filePath}`,
                warnings,
            };
        }
    }

    // 2b. pre:validate-task-doc (minimal+, fail-closed)
    if ((event.tool === 'Write' || event.tool === 'Edit') && isHookEnabled('pre:validate-task-doc', 'minimal', env)) {
        const docCheck = validateTaskDocByPath(normFile, event.content, { isPartialEdit: event.tool === 'Edit' });
        if (docCheck.checked && !docCheck.valid) {
            const preview = docCheck.errors
                .slice(0, 5)
                .map((err) => `- ${err}`)
                .join('\n');
            const extra = docCheck.errors.length > 5 ? `\n- ... (+${docCheck.errors.length - 5} lỗi khác)` : '';
            return {
                decision: 'deny',
                blockedBy: 'pre:validate-task-doc',
                reason: `🛑 [pre:validate-task-doc] Tài liệu '${basename(normFile)}' sai chuẩn hoặc lỗi Mermaid:\n${preview}${extra}`,
                warnings,
            };
        }
    }

    // 3. pre:block-heavy-planning (minimal+, fail-closed)
    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:block-heavy-planning', 'minimal', env)) {
        if (HEAVY_CMD_REGEX.test(event.command) && isInPlanningPhase(cwd)) {
            return {
                decision: 'deny',
                blockedBy: 'pre:block-heavy-planning',
                reason: `🛑 [pre:block-heavy-planning] Chặn lệnh nặng '${event.command}' trong pha lập kế hoạch.`,
                warnings,
            };
        }
    }

    // 4. pre:pre-commit-quality (minimal+, fail-closed)
    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:pre-commit-quality', 'minimal', env)) {
        if (/\bgit\s+commit\b/i.test(event.command)) {
            if (/(^|\s)(--no-verify|-n)(\s|$)/.test(event.command)) {
                return {
                    decision: 'deny',
                    blockedBy: 'pre:pre-commit-quality',
                    reason: '🛑 [pre:pre-commit-quality] Cấm dùng --no-verify để lách kiểm tra chất lượng.',
                    warnings,
                };
            }
            const msgMatch = event.command.match(/-m\s+["']([^"']+)["']/);
            if (msgMatch && !CONVENTIONAL_MSG_REGEX.test(msgMatch[1].trim())) {
                return {
                    decision: 'deny',
                    blockedBy: 'pre:pre-commit-quality',
                    reason: `🛑 [pre:pre-commit-quality] Commit message không đúng chuẩn Conventional Commits: "${msgMatch[1]}"`,
                    warnings,
                };
            }
            const closeOutError = checkStagedTaskCloseOut(cwd);
            if (closeOutError) {
                return { decision: 'deny', blockedBy: 'pre:pre-commit-quality', reason: closeOutError, warnings };
            }
        }
    }

    // 5. pre:destructive-shell (minimal+, fail-closed)
    if ((event.tool === 'Bash' || event.tool === 'PowerShell') && isHookEnabled('pre:destructive-shell', 'minimal', env)) {
        if (DESTRUCTIVE_SHELL_REGEX.test(event.command)) {
            return {
                decision: 'deny',
                blockedBy: 'pre:destructive-shell',
                reason: `🛑 [pre:destructive-shell] Chặn lệnh phá hủy nguy hiểm: ${event.command}`,
                warnings,
            };
        }
    }

    // 5b. pre:ide-buffer-shield (standard+, Antigravity only: edit_file leaves unsaved IDE buffers)
    if (event.ide === 'antigravity' && event.tool === 'Bash' && isHookEnabled('pre:ide-buffer-shield', 'standard', env)) {
        if (rewritesEditedFile(event.command, state.editedFiles || [], cwd)) {
            return {
                decision: 'deny',
                blockedBy: 'pre:ide-buffer-shield',
                reason: '🛑 [pre:ide-buffer-shield] Lệnh này ghi đè file đang mở trong IDE và gây xung đột khi lưu. Hãy lấy bản sửa bằng `npx eslint --fix-dry-run --format json <file>` và `npx prettier <file> | diff -u <file> -`, rồi áp dụng qua edit_file.',
                warnings,
            };
        }
    }

    // 6. pre:gateguard-read-before-edit (standard+, fail-closed when enabled)
    if ((event.tool === 'Edit' || event.tool === 'Write') && isHookEnabled('pre:gateguard-read-before-edit', 'standard', env)) {
        const absTarget = event.filePath ? resolve(cwd, event.filePath) : '';
        if (absTarget && existsSync(absTarget)) {
            const readSet = new Set((state.readFiles || []).map((f) => normalizePath(resolve(cwd, f))));
            const targetNorm = normalizePath(absTarget);
            if (!readSet.has(targetNorm) && event.content.trim().length > 0) {
                return {
                    decision: 'deny',
                    blockedBy: 'pre:gateguard-read-before-edit',
                    reason: `🛑 [pre:gateguard-read-before-edit] Hãy đọc hoặc tìm kiếm '${basename(absTarget)}' trước khi sửa để tránh sửa mù.`,
                    warnings,
                };
            }
        }
    }

    // 7. pre:doc-file-warning (standard+, fail-open)
    if (event.tool === 'Write' && /\.md$/i.test(normFile) && isHookEnabled('pre:doc-file-warning', 'standard', env)) {
        if (!ALLOWED_DOC_REGEX.test(normFile)) {
            warnings.push(
                `⚠️ [pre:doc-file-warning] Tệp Markdown '${event.filePath}' nằm ngoài vùng tài liệu chuẩn (only-one/tasks/, archives/, README).`,
            );
        }
    }

    // 8. pre:mcp-health-check (standard+, fail-open)
    if (event.tool === 'MCP' && event.mcpServer && isHookEnabled('pre:mcp-health-check', 'standard', env)) {
        const failCount = Number(state.mcpFailures?.[event.mcpServer] || 0);
        if (failCount >= 2) {
            warnings.push(`⚠️ [pre:mcp-health-check] MCP server '${event.mcpServer}' đã lỗi ${failCount} lần liên tiếp trong phiên này.`);
        }
    }

    // 9. pre:strategic-compact (standard+, fail-open: Plan done -> New Concept boundary)
    if (event.tool === 'Write' && isHookEnabled('pre:strategic-compact', 'standard', env)) {
        const compactCheck = shouldSuggestPlanToConceptCompact(cwd, normFile);
        if (compactCheck.suggest) {
            saveSessionCheckpoint(cwd, {
                activeTask: compactCheck.completedSlugs[0],
                editedFiles: state.editedFiles || [],
                note: `Transitioning to new concept: ${normFile}`,
            });
            warnings.push(compactCheck.message);
        }
    }

    return { decision: 'allow', warnings };
}

async function main() {
    const ideHint = process.argv.includes('--ide') ? process.argv[process.argv.indexOf('--ide') + 1] : undefined;
    const { raw, truncated } = await readBoundedStdin(process.stdin);
    if (truncated || !raw.trim()) {
        emitHookOutcome(ideHint || 'claude', {
            decision: 'deny',
            reason: '🛑 [only-one-hook] Stdin rỗng hoặc vượt giới hạn an toàn (fail-closed).',
        });
        return;
    }
    try {
        const event = normalizeHookPayload(JSON.parse(raw), ideHint);
        emitHookOutcome(event.ide, evaluatePreToolUse(event));
    } catch (error) {
        emitHookOutcome(ideHint || 'claude', {
            decision: 'deny',
            reason: `🛑 [only-one-hook] Lỗi phân tích payload (fail-closed): ${error.message}`,
        });
    }
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
    main();
}
