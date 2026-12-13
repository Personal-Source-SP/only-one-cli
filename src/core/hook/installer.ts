import { existsSync } from 'node:fs';
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

import { resolvePackageRoot } from '@/core/runtime/package-root.js';

export interface InstallHooksOptions {
    projectDir: string;
    isGlobal?: boolean;
    homeDir?: string;
    tools?: string[];
}

export interface InstallHooksResult {
    installedFiles: string[];
    agentsHooksDir: string;
    configsCreated: string[];
}

const MANAGED_MARKERS = ['pre-tool-dispatcher.mjs', 'post-stop-dispatcher.mjs'];

function isManagedEntry(entry: unknown): boolean {
    const serialized = JSON.stringify(entry || '');

    return MANAGED_MARKERS.some((marker) => serialized.includes(marker));
}

async function readJsonSafe(filePath: string): Promise<Record<string, unknown>> {
    if (!existsSync(filePath)) return {};

    const raw = await readFile(filePath, 'utf-8');

    if (!raw.trim()) return {};

    try {
        return JSON.parse(raw) as Record<string, unknown>;
    } catch {
        await copyFile(filePath, `${filePath}.bak`);

        throw new Error(`Existing hook config '${filePath}' contains malformed JSON. Backup saved to '${filePath}.bak'.`);
    }
}

function mergeHooksSection(
    existing: Record<string, unknown>,
    incoming: Record<string, unknown>,
    stripOnly = false,
): Record<string, unknown> {
    const next: Record<string, unknown> = { ...existing };
    const existingHooks = (existing.hooks && typeof existing.hooks === 'object' ? { ...existing.hooks } : {}) as Record<string, unknown[]>;
    const incomingHooks = (incoming.hooks && typeof incoming.hooks === 'object' ? incoming.hooks : {}) as Record<string, unknown[]>;
    const eventKeys = new Set([...Object.keys(existingHooks), ...Object.keys(incomingHooks)]);

    for (const eventKey of eventKeys) {
        const userEntries = (Array.isArray(existingHooks[eventKey]) ? existingHooks[eventKey] : []).filter((e) => !isManagedEntry(e));
        const managedEntries = stripOnly ? [] : Array.isArray(incomingHooks[eventKey]) ? incomingHooks[eventKey] : [];
        existingHooks[eventKey] = [...userEntries, ...managedEntries];
    }

    next.hooks = existingHooks;

    return next;
}

export async function installHooks(options: InstallHooksOptions): Promise<InstallHooksResult> {
    const { projectDir, isGlobal = false, homeDir = homedir(), tools = ['antigravity', 'claude'] } = options;
    const packageRoot = resolvePackageRoot(import.meta.url);
    const srcHooksDir = join(packageRoot, 'assets', 'agents', 'hooks');

    const hookScripts = [
        'lib/hook-core.mjs',
        'lib/session-memory.mjs',
        'pre-tool-dispatcher.mjs',
        'post-stop-dispatcher.mjs',
        'hooks.metadata.json',
    ];

    const installedFiles: string[] = [];
    const configsCreated: string[] = [];
    let primaryHooksDir = '';

    const copyScriptsTo = async (destDir: string) => {
        await mkdir(destDir, { recursive: true });

        for (const script of hookScripts) {
            const srcPath = join(srcHooksDir, script);
            const destPath = join(destDir, script);

            if (existsSync(srcPath)) {
                await mkdir(dirname(destPath), { recursive: true });
                await cp(srcPath, destPath, { force: true });
                installedFiles.push(destPath);
            }
        }
    };

    // 1. Antigravity hooks & config
    if (tools.includes('antigravity')) {
        const agyHooksDir = isGlobal ? join(homeDir, '.gemini', 'config', 'hooks') : join(projectDir, '.gemini', 'hooks');
        await copyScriptsTo(agyHooksDir);
        primaryHooksDir = agyHooksDir;

        const srcJson = join(srcHooksDir, 'hooks.json');
        const destJson = isGlobal ? join(homeDir, '.gemini', 'config', 'hooks.json') : join(projectDir, '.gemini', 'hooks.json');

        if (existsSync(srcJson)) {
            await mkdir(dirname(destJson), { recursive: true });
            const rawContent = await readFile(srcJson, 'utf-8');
            const commandPrefix = isGlobal ? '~/.gemini/config/hooks/' : '.gemini/hooks/';
            const incoming = JSON.parse(rawContent.replaceAll('.agents/hooks/', commandPrefix)) as Record<string, unknown>;
            const existing = await readJsonSafe(destJson);
            const merged = mergeHooksSection(existing, incoming);
            await writeFile(destJson, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');
            configsCreated.push(destJson);
        }
    }

    // 2. Claude Code hooks & config
    if (tools.includes('claude')) {
        const claudeHooksDir = isGlobal ? join(homeDir, '.claude', 'hooks') : join(projectDir, '.claude', 'hooks');
        await copyScriptsTo(claudeHooksDir);

        if (!primaryHooksDir) primaryHooksDir = claudeHooksDir;

        const srcClaude = join(srcHooksDir, 'claude-settings.json');
        const destClaude = isGlobal ? join(homeDir, '.claude', 'settings.json') : join(projectDir, '.claude', 'settings.json');

        if (existsSync(srcClaude)) {
            await mkdir(dirname(destClaude), { recursive: true });
            const rawContent = await readFile(srcClaude, 'utf-8');
            const customized = isGlobal
                ? rawContent
                      .replaceAll('$CLAUDE_PROJECT_DIR/.agents/hooks/', '~/.claude/hooks/')
                      .replaceAll('.agents/hooks/', '~/.claude/hooks/')
                : rawContent
                      .replaceAll('$CLAUDE_PROJECT_DIR/.agents/hooks/', '.claude/hooks/')
                      .replaceAll('.agents/hooks/', '.claude/hooks/');
            const incoming = JSON.parse(customized) as Record<string, unknown>;
            const existing = await readJsonSafe(destClaude);
            const merged = mergeHooksSection(existing, incoming);
            await writeFile(destClaude, `${JSON.stringify(merged, null, 2)}\n`, 'utf-8');
            configsCreated.push(destClaude);
        }
    }

    return {
        installedFiles,
        agentsHooksDir: primaryHooksDir,
        configsCreated,
    };
}

export async function uninstallHooks(options: InstallHooksOptions): Promise<string[]> {
    const { projectDir, isGlobal = false, homeDir = homedir(), tools = ['antigravity', 'claude'] } = options;
    const updatedConfigs: string[] = [];
    const targets: string[] = [];

    if (tools.includes('antigravity')) {
        targets.push(isGlobal ? join(homeDir, '.gemini', 'config', 'hooks.json') : join(projectDir, '.gemini', 'hooks.json'));
    }

    if (tools.includes('claude')) {
        targets.push(isGlobal ? join(homeDir, '.claude', 'settings.json') : join(projectDir, '.claude', 'settings.json'));
    }

    for (const target of targets) {
        if (!existsSync(target)) continue;

        const existing = await readJsonSafe(target);
        const stripped = mergeHooksSection(existing, {}, true);
        await writeFile(target, `${JSON.stringify(stripped, null, 2)}\n`, 'utf-8');
        updatedConfigs.push(target);
    }

    return updatedConfigs;
}
