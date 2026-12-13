import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const SECRET_PATTERNS = /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY)/g;

export function redactMemorySecrets(text) {
    return String(text || '').replace(SECRET_PATTERNS, '[REDACTED]');
}

export function resolveProjectHash(cwd = process.cwd()) {
    let seed = resolve(cwd);
    try {
        const remote = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
        if (remote) seed = remote;
    } catch {
        // Fallback to absolute cwd when not a git repo or no remote
    }
    return createHash('sha256').update(seed).digest('hex').slice(0, 12);
}

function checkpointFilePath(cwd, storeRoot) {
    const root = storeRoot || join(homedir(), '.only-one', 'sessions');
    const dir = join(root, resolveProjectHash(cwd));
    mkdirSync(dir, { recursive: true });
    return join(dir, 'latest.json');
}

export function saveSessionCheckpoint(cwd, data, storeRoot) {
    const sanitized = {
        updatedAt: new Date().toISOString(),
        activeTask: data.activeTask || null,
        editedFiles: Array.isArray(data.editedFiles) ? data.editedFiles.slice(0, 30) : [],
        note: redactMemorySecrets(data.note || ''),
    };
    writeFileSync(checkpointFilePath(cwd, storeRoot), JSON.stringify(sanitized, null, 2), 'utf8');
    return sanitized;
}

export function loadSessionCheckpoint(cwd, storeRoot) {
    const file = checkpointFilePath(cwd, storeRoot);
    if (!existsSync(file)) return null;
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
}

export function shouldSuggestPlanToConceptCompact(cwd, targetFilePath) {
    const norm = String(targetFilePath || '').replace(/\\/g, '/').replace(/^\.\//, '');
    const conceptMatch = norm.match(/^only-one\/tasks\/([^/]+)\/concept\.md$/i);
    if (!conceptMatch) return { suggest: false, completedSlugs: [] };

    const incomingSlug = conceptMatch[1];
    const tasksDir = join(cwd, 'only-one', 'tasks');
    if (!existsSync(tasksDir)) return { suggest: false, completedSlugs: [] };

    const completedSlugs = [];
    try {
        for (const entry of readdirSync(tasksDir, { withFileTypes: true })) {
            if (!entry.isDirectory() || entry.name === incomingSlug) continue;
            const planFile = join(tasksDir, entry.name, 'plan.md');
            if (existsSync(planFile) && /^status:\s*(done|fixed)\b/m.test(readFileSync(planFile, 'utf8'))) {
                completedSlugs.push(entry.name);
            }
        }
    } catch {
        return { suggest: false, completedSlugs: [] };
    }

    return {
        suggest: completedSlugs.length > 0,
        completedSlugs,
        message: completedSlugs.length > 0
            ? `💡 [pre:strategic-compact] Plan '${completedSlugs.join(', ')}' đã hoàn tất. Bạn đang khởi tạo concept mới ('${incomingSlug}') — hãy chạy /compact lúc này để làm sạch ngữ cảnh trước khi phỏng vấn.`
            : '',
    };
}

export function buildSessionStartContext(cwd, options = {}) {
    const maxChars = Number(options.maxChars || process.env.ONLY_ONE_SESSION_START_MAX_CHARS || 4000);
    const parts = [];

    const indexPath = join(cwd, 'only-one', 'INDEX.md');
    if (existsSync(indexPath)) {
        parts.push(`## Project Knowledge Index (only-one/INDEX.md)\n${readFileSync(indexPath, 'utf8').trim()}`);
    }

    const ckpt = loadSessionCheckpoint(cwd, options.storeRoot);
    if (ckpt) {
        parts.push(
            [
                '## Latest Session Checkpoint',
                `- Updated: ${ckpt.updatedAt}`,
                `- Active Task: ${ckpt.activeTask || 'None'}`,
                `- Edited Files: ${(ckpt.editedFiles || []).join(', ') || 'None'}`,
                ckpt.note ? `- Note: ${ckpt.note}` : '',
            ]
                .filter(Boolean)
                .join('\n'),
        );
    }

    const combined = redactMemorySecrets(parts.join('\n\n'));
    return combined.length > maxChars ? `${combined.slice(0, maxChars - 18)}\n... [truncated]` : combined;
}
