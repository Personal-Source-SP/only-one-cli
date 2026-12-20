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
import { findVsEditor, VsEditorId } from '@/core/vs/index.js';

const EXTENSION_DIR_CANDIDATES: Record<VsEditorId, string[]> = {
    [VsEditorId.VSCode]: ['.vscode'],
    [VsEditorId.Cursor]: ['.cursor'],
    [VsEditorId.Antigravity]: ['.antigravity-ide', '.antigravity'],
};

const readInstalledExtensionsFromDisk = async (home: string, editorId: VsEditorId): Promise<string[]> => {
    const dirCandidates = EXTENSION_DIR_CANDIDATES[editorId] ?? [];

    for (const dirName of dirCandidates) {
        const extensionsJsonPath = join(home, dirName, 'extensions', 'extensions.json');
        if (!existsSync(extensionsJsonPath)) continue;

        try {
            const parsed: unknown = JSON.parse(await readFile(extensionsJsonPath, 'utf-8'));
            if (!Array.isArray(parsed)) continue;

            const ids: string[] = [];

            for (const entry of parsed) {
                if (
                    entry &&
                    typeof entry === 'object' &&
                    'identifier' in entry &&
                    entry.identifier &&
                    typeof entry.identifier === 'object' &&
                    'id' in entry.identifier &&
                    typeof entry.identifier.id === 'string'
                ) {
                    ids.push(entry.identifier.id.trim().toLowerCase());
                }
            }

            return ids.filter(Boolean);
        } catch {
            // Try next candidate directory
        }
    }

    return [];
};

export const runDoctorChecksStep = async (options: RunDoctorOptions = {}): Promise<CheckResult[]> => {
    const results: CheckResult[] = [];
    const cwd = options.cwd || process.cwd();

    const isWindows = process.platform === 'win32';
    const home = homedir();

    const gitRes = await checkGit();
    results.push({ ...gitRes, category: 'Environment' });

    const nodeRes = await checkNode();
    results.push({ ...nodeRes, category: 'Environment' });

    try {
        const npmVersion = execFileSync('npm', ['--version'], {
            shell: isWindows,
            encoding: 'utf-8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        results.push({
            ok: true,
            name: 'npm',
            required: true,
            detail: npmVersion,
            category: 'Environment',
        });
    } catch {
        results.push({
            ok: false,
            name: 'npm',
            required: true,
            detail: 'not found',
            category: 'Environment',
            remediation: 'Install Node.js & npm from https://nodejs.org/',
        });
    }

    try {
        const nvmOutput = isWindows
            ? execFileSync('nvm', ['version'], {
                  shell: true,
                  encoding: 'utf-8',
                  stdio: ['ignore', 'pipe', 'ignore'],
              }).trim()
            : execFileSync('bash', ['-c', 'source ~/.nvm/nvm.sh 2>/dev/null && nvm --version'], {
                  encoding: 'utf-8',
                  stdio: ['ignore', 'pipe', 'ignore'],
              }).trim();
        results.push({
            name: 'nvm',
            required: false,
            ok: Boolean(nvmOutput),
            category: 'Environment',
            detail: nvmOutput || 'not loaded in shell',
            remediation: nvmOutput ? undefined : 'Install or configure nvm (Node Version Manager)',
        });
    } catch {
        results.push({
            ok: false,
            name: 'nvm',
            required: false,
            detail: 'not found',
            category: 'Environment',
            remediation: 'Install nvm from https://github.com/nvm-sh/nvm',
        });
    }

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

        if (editorDescriptor) {
            const settingsPath = editorDescriptor.resolveSettingsPath(homedir(), process.platform as any);

            try {
                await access(settingsPath);
                results.push({
                    ok: true,
                    required: true,
                    detail: settingsPath,
                    category: 'IDE Settings',
                    name: `${editorName} settings.json`,
                });
            } catch {
                results.push({
                    ok: false,
                    required: false,
                    category: 'IDE Settings',
                    name: `${editorName} settings.json`,
                    detail: `Missing at ${settingsPath}`,
                    remediation: `Open ${editorName} to create initial settings or sync via only-one`,
                });
            }
        }

        if (editorDescriptor && editorDescriptor.commandCandidates.length) {
            let installedExts: string[] = [];
            let cliSucceeded = false;

            const cleanEnv = { ...process.env };
            delete cleanEnv.NODE_OPTIONS;
            delete cleanEnv.ELECTRON_RUN_AS_NODE;

            for (const cmd of editorDescriptor.commandCandidates) {
                try {
                    const extOutput = execFileSync(cmd, ['--list-extensions'], {
                        env: cleanEnv,
                        shell: isWindows,
                        encoding: 'utf-8',
                        windowsHide: true,
                        stdio: ['ignore', 'pipe', 'pipe'],
                    });
                    installedExts = extOutput
                        .split(/\r?\n/)
                        .map((e) => e.trim().toLowerCase())
                        .filter(Boolean);
                    cliSucceeded = true;
                    break;
                } catch {
                    // Command candidate failed
                }
            }

            if (!cliSucceeded) {
                installedExts = await readInstalledExtensionsFromDisk(home, editorDescriptor.id);
            }

            for (const extId of VS_LIBRARY.extensions) {
                const isInstalled = installedExts.includes(extId.toLowerCase());
                results.push({
                    ok: isInstalled,
                    required: false,
                    category: 'Extensions',
                    name: `extension: ${extId}`,
                    detail: isInstalled ? 'Installed' : 'Missing',
                    remediation: isInstalled ? undefined : `Install extension ${extId} on ${editorName}`,
                });
            }
        }
    }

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
            required: false,
            ok: isConfigured,
            category: 'MCP Servers',
            name: `MCP: ${mcpManifest.id}`,
            detail: isConfigured ? 'Configured in IDE/Workspace' : 'Not configured',
            remediation: isConfigured ? undefined : `Configure MCP server '${mcpManifest.id}' via only-one`,
        });
    }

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
            ok: exists,
            required: false,
            category: 'Agent Skills',
            name: `skill: ${skill.name}`,
            detail: matchedLoc ? matchedLoc.label : 'Missing',
            remediation: exists ? undefined : `Sync skill '${skill.name}' via only-one setup --skill ${skill.name}`,
        });
    }

    try {
        const rulesPath = join(cwd, '.agents', 'AGENTS.md');
        await access(rulesPath);
        results.push({
            ok: true,
            required: false,
            category: 'Agent Rules',
            detail: 'Present in project',
            name: 'rules: .agents/AGENTS.md',
        });
    } catch {
        results.push({
            ok: false,
            required: false,
            category: 'Agent Rules',
            name: 'rules: .agents/AGENTS.md',
            detail: 'Missing in project root',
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
            ok: exists,
            required: false,
            category: 'Agent Rules',
            name: `rule: ${ruleManifest.id}`,
            detail: matchedLoc ? `${matchedLoc.label}/${ruleManifest.sourceFile}` : 'Missing',
            remediation: exists ? undefined : `Install rule '${ruleManifest.id}' via only-one setup --rule ${ruleManifest.id}`,
        });
    }

    const ignoreFiles = [
        { name: '.gitignore', path: join(cwd, '.gitignore') },
        { name: '.npmignore', path: join(cwd, '.npmignore') },
        { name: '.dockerignore', path: join(cwd, '.dockerignore') },
    ];

    for (const ignoreFile of ignoreFiles) {
        try {
            await access(ignoreFile.path);
            results.push({
                ok: true,
                required: false,
                detail: 'Present',
                name: ignoreFile.name,
                category: 'Ignore Files',
            });
        } catch {
            results.push({
                ok: false,
                required: false,
                detail: 'Missing',
                name: ignoreFile.name,
                category: 'Ignore Files',
                remediation: `Create ${ignoreFile.name} in project root if needed`,
            });
        }
    }

    results.push(...(await runSkillsHealthChecks(cwd)));
    results.push(...(await runHooksHealthChecks(cwd)));
    results.push(...(await runSubagentsHealthChecks(cwd)));
    results.push(...runArchiveLintChecks(cwd));

    if (options.security !== false) {
        results.push(...(await runSecurityAuditChecks(cwd)));
    }

    return results.sort((a, b) => (a.ok === b.ok ? 0 : a.ok ? -1 : 1));
};
