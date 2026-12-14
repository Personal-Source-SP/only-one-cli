import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { access, readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { MCPS } from '@assets/mcps/index.js';
import { RULES } from '@assets/rules/index.js';
import { SKILLS } from '@assets/skills/index.js';
import { VS_LIBRARY } from '@assets/vs/index.js';

import { checkGit, checkNode, type CheckResult } from '@/core/doctor/checks.js';
import {
    runArchiveLintChecks,
    runHooksHealthChecks,
    runSecurityAuditChecks,
    runSkillsHealthChecks,
    runSubagentsHealthChecks,
} from '@/core/doctor/security-audit.js';
import type { RunDoctorOptions } from '@/core/doctor/types.js';
import { findMcpIdeAdapter } from '@/core/mcp/index.js';
import { getAllowedVsSettingsTargets } from '@/core/target-selection/index.js';
import { findVsEditor } from '@/core/vs/index.js';

export const runDoctorChecksStep = async (options: RunDoctorOptions = {}): Promise<CheckResult[]> => {
    const results: CheckResult[] = [];
    const cwd = options.cwd || process.cwd();

    const isWindows = process.platform === 'win32';
    const home = homedir();

    // 1. Môi trường: Node.js, npm, nvm, git
    const gitRes = await checkGit();
    results.push({ ...gitRes, category: 'Environment' });

    const nodeRes = await checkNode();
    results.push({ ...nodeRes, category: 'Environment' });

    try {
        const npmVersion = execFileSync('npm', ['--version'], {
            encoding: 'utf-8',
            shell: isWindows,
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        results.push({
            category: 'Environment',
            name: 'npm',
            ok: true,
            detail: npmVersion,
            required: true,
        });
    } catch {
        results.push({
            category: 'Environment',
            name: 'npm',
            ok: false,
            detail: 'not found',
            required: true,
            remediation: 'Install Node.js & npm from https://nodejs.org/',
        });
    }

    try {
        const nvmOutput = isWindows
            ? execFileSync('nvm', ['version'], {
                  encoding: 'utf-8',
                  shell: true,
                  stdio: ['ignore', 'pipe', 'ignore'],
              }).trim()
            : execFileSync('bash', ['-c', 'source ~/.nvm/nvm.sh 2>/dev/null && nvm --version'], {
                  encoding: 'utf-8',
                  stdio: ['ignore', 'pipe', 'ignore'],
              }).trim();
        results.push({
            category: 'Environment',
            name: 'nvm',
            ok: Boolean(nvmOutput),
            detail: nvmOutput || 'not loaded in shell',
            required: false,
            remediation: nvmOutput ? undefined : 'Install or configure nvm (Node Version Manager)',
        });
    } catch {
        results.push({
            category: 'Environment',
            name: 'nvm',
            ok: false,
            detail: 'not found',
            required: false,
            remediation: 'Install nvm from https://github.com/nvm-sh/nvm',
        });
    }

    // 2. Thư viện & Tools: GitNexus
    try {
        const gitNexusVer = execFileSync('gitnexus', ['--version'], {
            encoding: 'utf-8',
            shell: isWindows,
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        results.push({
            category: 'Libraries',
            name: 'GitNexus',
            ok: true,
            detail: gitNexusVer,
            required: false,
        });
    } catch {
        results.push({
            category: 'Libraries',
            name: 'GitNexus',
            ok: false,
            detail: 'not found',
            required: false,
            remediation: 'Install gitnexus global CLI or check path',
        });
    }

    // Target IDE resolution
    const rawTarget = options.targetEditorId || 'antigravity,claude';
    const selectedEditorIds = rawTarget
        .split(',')
        .map((id) => id.trim().toLowerCase())
        .filter(Boolean);
    const checkAllEditors = selectedEditorIds.includes('all');
    const selectedSet = new Set(selectedEditorIds);

    const effectiveTargets = checkAllEditors
        ? getAllowedVsSettingsTargets()
        : getAllowedVsSettingsTargets().filter((t) => selectedSet.has(t.id.toLowerCase()));

    for (const target of effectiveTargets) {
        const editorDescriptor = target.vs || findVsEditor(target.id as any);
        const editorName = editorDescriptor?.name || target.id;

        // 3. Setting Editor
        if (editorDescriptor) {
            const settingsPath = editorDescriptor.resolveSettingsPath(homedir(), process.platform as any);

            try {
                await access(settingsPath);
                results.push({
                    category: 'IDE Settings',
                    name: `${editorName} settings.json`,
                    ok: true,
                    detail: settingsPath,
                    required: true,
                });
            } catch {
                results.push({
                    category: 'IDE Settings',
                    name: `${editorName} settings.json`,
                    ok: false,
                    detail: `Missing at ${settingsPath}`,
                    required: false,
                    remediation: `Open ${editorName} to create initial settings or sync via only-one`,
                });
            }
        }

        // 7. Extensions: Check individually against VS_LIBRARY.extensions
        if (editorDescriptor && editorDescriptor.commandCandidates.length) {
            let installedExts: string[] = [];

            for (const cmd of editorDescriptor.commandCandidates) {
                try {
                    const extOutput = execFileSync(cmd, ['--list-extensions'], {
                        encoding: 'utf-8',
                        shell: isWindows,
                        windowsHide: true,
                    });
                    installedExts = extOutput
                        .split(/\r?\n/)
                        .map((e) => e.trim().toLowerCase())
                        .filter(Boolean);
                    break;
                } catch {
                    // Command candidate failed
                }
            }

            for (const extId of VS_LIBRARY.extensions) {
                const isInstalled = installedExts.includes(extId.toLowerCase());
                results.push({
                    category: 'Extensions',
                    name: `extension: ${extId}`,
                    ok: isInstalled,
                    detail: isInstalled ? 'Installed' : 'Missing',
                    required: false,
                    remediation: isInstalled ? undefined : `Install extension ${extId} on ${editorName}`,
                });
            }
        }
    }

    // 4. Các MCP: Check using target IDE adapter global config + local mcp.json fallback
    let configuredMcps: string[] = [];
    const primaryMcpTarget = checkAllEditors
        ? 'antigravity'
        : selectedEditorIds.find((id) => Boolean(findMcpIdeAdapter(id))) || 'antigravity';
    const mcpAdapter = findMcpIdeAdapter(primaryMcpTarget);
    let mcpServersObj: Record<string, unknown> = {};

    if (mcpAdapter) {
        try {
            const globalMcpPath = mcpAdapter.getConfigPath(homedir(), process.platform);

            if (existsSync(globalMcpPath)) {
                const parsed = mcpAdapter.codec.parse(await readFile(globalMcpPath, 'utf-8'), globalMcpPath);
                mcpServersObj = mcpAdapter.getMcpServers(parsed);
            }
        } catch {
            // Failed reading global MCP config
        }
    }

    if (Object.keys(mcpServersObj).length === 0) {
        try {
            const localMcpPath = join(cwd, 'mcp.json');
            const content = JSON.parse(await readFile(localMcpPath, 'utf-8'));
            mcpServersObj = content.mcpServers || {};
        } catch {
            // No local mcp.json
        }
    }

    configuredMcps = Object.keys(mcpServersObj).map((k) => k.toLowerCase());

    for (const mcpManifest of MCPS) {
        const isConfigured = configuredMcps.includes(mcpManifest.id.toLowerCase());
        results.push({
            category: 'MCP Servers',
            name: `MCP: ${mcpManifest.id}`,
            ok: isConfigured,
            detail: isConfigured ? 'Configured in IDE/Workspace' : 'Not configured',
            required: false,
            remediation: isConfigured ? undefined : `Configure MCP server '${mcpManifest.id}' via only-one`,
        });
    }

    // 5. Skills: Check against SKILLS manifest (local workspace or global IDE config)
    const skillLocations = [
        { label: '.agents/skills', dir: join(cwd, '.agents', 'skills') },
        ...(checkAllEditors || selectedSet.has('antigravity')
            ? [{ label: '~/.gemini/config/skills', dir: join(home, '.gemini', 'config', 'skills') }]
            : []),
        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/skills', dir: join(home, '.claude', 'skills') }] : []),
        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/skills', dir: join(home, '.cursor', 'skills') }] : []),
    ];

    for (const skill of SKILLS) {
        const matchedLoc = skillLocations.find((loc) => existsSync(join(loc.dir, skill.name, 'SKILL.md')));
        const exists = Boolean(matchedLoc);

        results.push({
            category: 'Agent Skills',
            name: `skill: ${skill.name}`,
            ok: exists,
            detail: matchedLoc ? matchedLoc.label : 'Missing',
            required: false,
            remediation: exists ? undefined : `Sync skill '${skill.name}' via only-one setup --skill ${skill.name}`,
        });
    }

    // Rules: Check AGENTS.md files + RULES manifest (local workspace or global IDE config)
    try {
        const rulesPath = join(cwd, '.agents', 'AGENTS.md');
        await access(rulesPath);
        results.push({
            category: 'Agent Rules',
            name: 'rules: .agents/AGENTS.md',
            ok: true,
            detail: 'Present in project',
            required: false,
        });
    } catch {
        results.push({
            category: 'Agent Rules',
            name: 'rules: .agents/AGENTS.md',
            ok: false,
            detail: 'Missing in project root',
            required: false,
            remediation: 'Create .agents/AGENTS.md rules file',
        });
    }

    const ruleLocations = [
        { label: '.agents/rules', dir: join(cwd, '.agents', 'rules') },
        ...(checkAllEditors || selectedSet.has('antigravity')
            ? [{ label: '~/.gemini/config/rules', dir: join(home, '.gemini', 'config', 'rules') }]
            : []),
        ...(checkAllEditors || selectedSet.has('claude') ? [{ label: '~/.claude/rules', dir: join(home, '.claude', 'rules') }] : []),
        ...(checkAllEditors || selectedSet.has('cursor') ? [{ label: '~/.cursor/rules', dir: join(home, '.cursor', 'rules') }] : []),
    ];

    for (const ruleManifest of RULES) {
        const matchedLoc = ruleLocations.find((loc) => existsSync(join(loc.dir, ruleManifest.sourceFile)));
        const exists = Boolean(matchedLoc);

        results.push({
            category: 'Agent Rules',
            name: `rule: ${ruleManifest.id}`,
            ok: exists,
            detail: matchedLoc ? `${matchedLoc.label}/${ruleManifest.sourceFile}` : 'Missing',
            required: false,
            remediation: exists ? undefined : `Install rule '${ruleManifest.id}' via only-one setup --rule ${ruleManifest.id}`,
        });
    }

    // 6. Git, npm, docker ignore
    const ignoreFiles = [
        { name: '.gitignore', path: join(cwd, '.gitignore') },
        { name: '.npmignore', path: join(cwd, '.npmignore') },
        { name: '.dockerignore', path: join(cwd, '.dockerignore') },
    ];

    for (const ignoreFile of ignoreFiles) {
        try {
            await access(ignoreFile.path);
            results.push({
                category: 'Ignore Files',
                name: ignoreFile.name,
                ok: true,
                detail: 'Present',
                required: false,
            });
        } catch {
            results.push({
                category: 'Ignore Files',
                name: ignoreFile.name,
                ok: false,
                detail: 'Missing',
                required: false,
                remediation: `Create ${ignoreFile.name} in project root if needed`,
            });
        }
    }

    // 7. Agent Ecosystem Health (Skills drift/frontmatter, 15 Hooks, Sub-agents, Archive Lint) & Security Audit
    results.push(...(await runSkillsHealthChecks(cwd)));
    results.push(...(await runHooksHealthChecks(cwd)));
    results.push(...(await runSubagentsHealthChecks(cwd)));
    results.push(...runArchiveLintChecks(cwd));

    if (options.security !== false) {
        results.push(...(await runSecurityAuditChecks(cwd)));
    }

    return results.sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1));
};
