import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { SUBAGENTS } from '@assets/agents/subagents/index.js';
import { SKILLS } from '@assets/skills/index.js';

import { readInstalledLockfile } from '@/core/assets/lockfile.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';

import { lintArchiveGraph } from '../../../assets/agents/skills/only-one-clean/scripts/auto-archive.js';
import type { AgentTool } from './agent-tools.js';
import type { CheckResult } from './checks.js';

export interface SecretMatch {
    label: string;
    redacted: string;
}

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

export function findSecrets(text: string): SecretMatch[] {
    if (PLACEHOLDER_RE.test(text)) return [];

    return SECRET_PATTERNS.flatMap(({ label, regex }) => {
        regex.lastIndex = 0;
        const match = regex.exec(text);
        return match ? [{ label, redacted: redactToken(match[0]) }] : [];
    });
}

export async function runSkillsHealthChecks(cwd: string, homeDir: string = homedir()): Promise<CheckResult[]> {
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

    const globalLock = await readInstalledLockfile(homeDir, true);

    for (const skill of SKILLS) {
        const installedVersion = globalLock.installed.skills?.[skill.name]?.version;
        if (!installedVersion || installedVersion === skill.version) continue;

        results.push({
            ok: false,
            required: false,
            category: 'Agent Skills',
            name: `skill: ${skill.name} (global)`,
            remediation: 'Run only-one setup --update --global to sync latest skill versions',
            detail: `Version drift (installed ${installedVersion} vs registry ${skill.version})`,
        });
    }

    return results;
}

async function readHookIds(hooksDir: string): Promise<string[]> {
    const meta: { hooks?: Array<{ id: string }> } = JSON.parse(await readFile(join(hooksDir, 'hooks.metadata.json'), 'utf-8'));
    return (meta.hooks ?? []).map((hook) => hook.id);
}

export async function runHooksHealthChecks(cwd: string, tools: AgentTool[], homeDir: string = homedir()): Promise<CheckResult[]> {
    const results: CheckResult[] = [];
    const expectedIds = await readHookIds(join(resolvePackageRoot(import.meta.url), 'assets', 'agents', 'hooks'));

    for (const tool of tools) {
        const candidates = [join(cwd, tool.projectHooksPath), join(homeDir, tool.homePath, 'hooks')];
        const activeHooksDir = candidates.find((dir) => existsSync(join(dir, 'hooks.metadata.json')));
        if (!activeHooksDir) {
            results.push({
                ok: false,
                required: false,
                category: 'Hooks Health',
                name: `hooks: runtime engine (${tool.name})`,
                detail: 'Not installed in workspace or global IDE config',
                remediation: `Run only-one setup --combo only-one-setup --tool ${tool.id} --global`,
            });
            continue;
        }

        const requiredFiles = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs', 'lib/session-memory.mjs', 'hooks.metadata.json'];
        const missingFiles = requiredFiles.filter((f) => !existsSync(join(activeHooksDir, f)));
        results.push({
            required: false,
            category: 'Hooks Health',
            ok: missingFiles.length === 0,
            name: `hooks: core dispatchers (${tool.name})`,
            remediation: missingFiles.length === 0 ? undefined : 'Run only-one setup --combo only-one-setup --force',
            detail: missingFiles.length === 0 ? `All 4 runtime files present in ${activeHooksDir}` : `Missing: ${missingFiles.join(', ')}`,
        });

        try {
            const presentIds = new Set(await readHookIds(activeHooksDir));
            const missingIds = expectedIds.filter((id) => !presentIds.has(id));
            results.push({
                required: false,
                category: 'Hooks Health',
                ok: missingIds.length === 0,
                name: `hooks: canonical hook IDs (${tool.name})`,
                remediation: missingIds.length === 0 ? undefined : 'Run only-one setup --update --force to refresh hooks',
                detail:
                    missingIds.length === 0
                        ? `${expectedIds.length}/${expectedIds.length} canonical hooks registered`
                        : `Missing IDs: ${missingIds.join(', ')}`,
            });
        } catch {
            results.push({
                ok: false,
                required: false,
                category: 'Hooks Health',
                name: `hooks: metadata JSON (${tool.name})`,
                detail: 'Malformed hooks.metadata.json',
                remediation: 'Run only-one setup --combo only-one-setup --force',
            });
        }
    }

    return results;
}

export async function runSubagentsHealthChecks(cwd: string, tools: AgentTool[], homeDir: string = homedir()): Promise<CheckResult[]> {
    return tools.map((tool) => {
        const dirs = [
            join(cwd, '.agents', 'agents'),
            join(cwd, '.agents', 'subagents'),
            join(homeDir, tool.homePath, 'agents'),
            join(homeDir, tool.homePath, 'subagents'),
        ];
        const missing = SUBAGENTS.filter((s) => !dirs.some((d) => existsSync(join(d, s.sourceFile))));
        return {
            required: false,
            ok: missing.length === 0,
            category: 'Sub-agents Health',
            name: `subagents: ${SUBAGENTS.length} canonical agents (${tool.name})`,
            remediation: missing.length === 0 ? undefined : `Run only-one setup --combo only-one-setup --tool ${tool.id} --global`,
            detail:
                missing.length === 0 ? `All ${SUBAGENTS.length} subagents available` : `Missing: ${missing.map((m) => m.id).join(', ')}`,
        };
    });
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
            for (const { label, redacted } of findSecrets(lines[i])) {
                leaksFound += 1;
                results.push({
                    ok: false,
                    required: true,
                    category: 'Security Audit',
                    name: `secret-scan: ${label}`,
                    detail: `Potential leak (${redacted}) at ${filePath}:${i + 1}`,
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
