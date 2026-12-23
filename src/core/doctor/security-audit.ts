import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { SUBAGENTS } from '@assets/agents/subagents/index.js';
import { SKILLS } from '@assets/skills/index.js';

import { readInstalledLockfile } from '@/core/assets/lockfile.js';

import { lintArchiveGraph } from '../../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
import type { CheckResult } from './checks.js';

const EXPECTED_HOOK_IDS = [
    'pre:no-secrets',
    'pre:protect-configs',
    'pre:block-heavy-planning',
    'pre:pre-commit-quality',
    'pre:destructive-shell',
    'pre:ide-buffer-shield',
    'pre:gateguard-read-before-edit',
    'pre:doc-file-warning',
    'pre:mcp-health-check',
    'post:session-state-tracker',
    'post:mcp-failure-tracker',
    'stop:batch-format-typecheck',
    'stop:check-console-log',
    'pre:strategic-compact',
    'precompact:save-checkpoint',
    'session:start-hydrate',
];

const SECRET_PATTERNS: Array<{ regex: RegExp; label: string }> = [
    { label: 'GitHub PAT', regex: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g },
    { label: 'OpenAI/Anthropic Key', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/g },
    { label: 'AWS Access Key', regex: /\bAKIA[0-9A-Z]{16}\b/g },
    { label: 'Database URI Password', regex: /\b(?:postgres|postgresql|mongodb|mysql):\/\/[^:\s/]+:[^@\s]{6,}@/gi },
];

const PLACEHOLDER_RE = /(?:your[_-]|example|placeholder|xxxx|dummy|changeme|\$\{[^}]+\}|<[A-Z0-9_]+>)/i;

function redactToken(raw: string): string {
    const prefix = raw.slice(0, Math.min(4, raw.length));
    return `${prefix}***`;
}

export async function runSkillsHealthChecks(cwd: string): Promise<CheckResult[]> {
    const results: CheckResult[] = [];
    const lock = await readInstalledLockfile(cwd, false);
    const installedSkills = lock.installed.skills ?? {};

    for (const skill of SKILLS) {
        const localPath = join(cwd, '.agents', 'skills', skill.name, 'SKILL.md');
        if (!existsSync(localPath)) continue;

        const content = await readFile(localPath, 'utf-8');
        const hasFrontmatter = /^---\s*[\r\n]+[\s\S]*?[\r\n]+---/.test(content);
        if (!hasFrontmatter) {
            results.push({
                ok: false,
                required: false,
                category: 'Agent Skills',
                name: `skill: ${skill.name}`,
                detail: 'Invalid or missing YAML frontmatter in SKILL.md',
                remediation: `Re-sync skill '${skill.name}' via only-one setup --skill ${skill.name} --force`,
            });
            continue;
        }

        const lockRecord = installedSkills[skill.name];
        if (lockRecord && lockRecord.version && lockRecord.version !== skill.version) {
            results.push({
                ok: false,
                required: false,
                category: 'Agent Skills',
                name: `skill: ${skill.name}`,
                remediation: 'Run only-one setup --update to sync latest skill versions',
                detail: `Version drift (installed ${lockRecord.version} vs registry ${skill.version})`,
            });
            continue;
        }

        results.push({
            ok: true,
            required: false,
            category: 'Agent Skills',
            name: `skill: ${skill.name}`,
            detail: `Valid frontmatter (v${skill.version})`,
        });
    }

    return results;
}

export async function runHooksHealthChecks(cwd: string): Promise<CheckResult[]> {
    const results: CheckResult[] = [];
    const candidates = [
        join(cwd, '.gemini', 'hooks'),
        join(cwd, '.claude', 'hooks'),
        join(homedir(), '.gemini', 'config', 'hooks'),
        join(homedir(), '.claude', 'hooks'),
    ];
    const activeHooksDir = candidates.find((dir) => existsSync(join(dir, 'hooks.metadata.json')));
    if (!activeHooksDir) {
        results.push({
            ok: false,
            required: false,
            category: 'Hooks Health',
            name: 'hooks: runtime engine',
            detail: 'Not installed in workspace or global IDE config',
            remediation: 'Run only-one setup --combo only-one-setup --global',
        });

        return results;
    }

    const requiredFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs', 'hooks.metadata.json'];
    const missingFiles = requiredFiles.filter((f) => !existsSync(join(activeHooksDir, f)));
    results.push({
        required: false,
        category: 'Hooks Health',
        ok: missingFiles.length === 0,
        name: 'hooks: core dispatchers',
        remediation: missingFiles.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --force',
        detail: missingFiles.length === 0 ? `All 4 runtime files present in ${activeHooksDir}` : `Missing: ${missingFiles.join(', ')}`,
    });

    try {
        const raw = await readFile(join(activeHooksDir, 'hooks.metadata.json'), 'utf-8');
        const meta: { hooks?: Array<{ id: string }> } = JSON.parse(raw);
        const presentIds = new Set((meta.hooks ?? []).map((h) => h.id));
        const missingIds = EXPECTED_HOOK_IDS.filter((id) => !presentIds.has(id));
        results.push({
            required: false,
            category: 'Hooks Health',
            ok: missingIds.length === 0,
            name: 'hooks: 16 canonical hook IDs',
            remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
            detail: missingIds.length === 0 ? '16/16 canonical hooks registered' : `Missing IDs: ${missingIds.join(', ')}`,
        });
    } catch {
        results.push({
            ok: false,
            required: false,
            category: 'Hooks Health',
            name: 'hooks: metadata JSON',
            detail: 'Malformed hooks.metadata.json',
            remediation: 'Run only-one setup --combo only-one-setup --force',
        });
    }

    return results;
}

export async function runSubagentsHealthChecks(cwd: string, homeDir: string = homedir()): Promise<CheckResult[]> {
    const dirs = [
        join(cwd, '.agents', 'agents'),
        join(cwd, '.agents', 'subagents'),
        join(homeDir, '.gemini', 'config', 'agents'),
        join(homeDir, '.gemini', 'config', 'subagents'),
        join(homeDir, '.claude', 'agents'),
        join(homeDir, '.cursor', 'agents'),
    ];
    const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
    return [
        {
            required: false,
            ok: missing.length === 0,
            category: 'Sub-agents Health',
            name: `subagents: ${SUBAGENTS.length} canonical agents`,
            remediation: missing.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --global',
            detail:
                missing.length === 0 ? `All ${SUBAGENTS.length} subagents available` : `Missing: ${missing.map((m) => m.id).join(', ')}`,
        },
    ];
}

export function runArchiveLintChecks(cwd: string): CheckResult[] {
    if (!existsSync(join(cwd, 'only-one', 'INDEX.md'))) return [];

    const report = lintArchiveGraph(cwd);
    const issues: string[] = [
        ...report.orphanArchives.map((f) => `orphan:${f}`),
        ...report.brokenLinks.map((l) => `broken:${l}`),
        ...report.oversizedFiles.map((o) => `oversized:${o.file} (${o.bytes}B > ${o.limitBytes}B)`),
    ];
    return [
        {
            required: false,
            ok: report.valid,
            category: 'Archive Graph Lint',
            name: 'only-one knowledge graph',
            detail: report.valid ? '0 orphans, 0 broken links, within size budget' : issues.join('; '),
            remediation: report.valid ? undefined : 'Run /only-one-clean to compress oversized docs and fix links',
        },
    ];
}

export async function runSecurityAuditChecks(cwd: string): Promise<CheckResult[]> {
    const results: CheckResult[] = [];
    const scanFiles: string[] = [
        join(cwd, 'mcp.json'),
        join(cwd, '.claude', 'settings.json'),
        join(cwd, '.agents', 'hooks.json'),
        join(cwd, '.gemini', 'hooks.json'),
    ];

    for (const ruleDir of [join(cwd, '.agents', 'rules'), join(cwd, 'only-one', 'rules')]) {
        if (existsSync(ruleDir)) {
            for (const f of readdirSync(ruleDir).filter((name) => name.endsWith('.md'))) {
                scanFiles.push(join(ruleDir, f));
            }
        }
    }

    let leaksFound = 0;

    for (const filePath of scanFiles) {
        if (!existsSync(filePath)) continue;

        const content = await readFile(filePath, 'utf-8');
        const lines = content.split(/\r?\n/);

        for (let i = 0; i < lines.length; i += 1) {
            const line = lines[i];
            if (PLACEHOLDER_RE.test(line)) continue;

            for (const pattern of SECRET_PATTERNS) {
                pattern.regex.lastIndex = 0;
                const match = pattern.regex.exec(line);
                if (!match) continue;

                leaksFound += 1;
                results.push({
                    ok: false,
                    required: true,
                    category: 'Security Audit',
                    name: `secret-scan: ${pattern.label}`,
                    detail: `Potential leak (${redactToken(match[0])}) at ${filePath}:${i + 1}`,
                    remediation: 'Replace plaintext secret with an environment variable reference (e.g. ${ENV_VAR})',
                });
            }
        }
    }

    if (leaksFound === 0) {
        results.push({
            ok: true,
            required: false,
            category: 'Security Audit',
            detail: 'No plaintext secrets detected',
            name: 'secret-scan: workspace configs & rules',
        });
    }

    return results;
}
