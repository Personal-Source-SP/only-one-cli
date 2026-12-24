import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, isAbsolute, join } from 'node:path';

import { MCPS } from '@assets/mcps/index.js';

import { findMcpIdeAdapter, type McpIdeAdapter, mcpIdeAdapters } from '@/core/mcp/index.js';
import { getMcpCredentialKeys } from '@/core/mcp/merge.js';
import { isRecord } from '@/utils/index.js';

import type { CheckResult } from './checks.js';
import { findSecrets } from './security-audit.js';

const RETIRED_PACKAGES = ['@modelcontextprotocol/server-fetch', '@modelcontextprotocol/server-postgres', '@yikizi/tavily-mcp'];
const USER_DATA_DIR_FLAG = '--user-data-dir=';

function collectStrings(value: unknown): string[] {
    if (typeof value === 'string') return [value];

    if (Array.isArray(value)) return value.flatMap(collectStrings);

    return isRecord(value) ? Object.values(value).flatMap(collectStrings) : [];
}

function findServerIssues(server: unknown, credentialKeys: string[]): string[] {
    const config = isRecord(server) ? server : {};
    const env = isRecord(config.env) ? config.env : {};
    const args = collectStrings(config.args);
    const issues = credentialKeys.filter((key) => !env[key]).map((key) => `Empty credential: ${key}`);

    for (const arg of args) {
        if (RETIRED_PACKAGES.includes(arg)) issues.push(`Retired package: ${arg}`);

        const profilePath = arg.startsWith(USER_DATA_DIR_FLAG) ? arg.slice(USER_DATA_DIR_FLAG.length) : '';
        if (isAbsolute(profilePath) && !existsSync(dirname(profilePath))) issues.push(`Path of ${USER_DATA_DIR_FLAG} does not exist`);
    }

    return issues;
}

async function readProjectServers(cwd: string): Promise<Record<string, unknown>> {
    try {
        const parsed: unknown = JSON.parse(await readFile(join(cwd, 'mcp.json'), 'utf-8'));
        return isRecord(parsed) && isRecord(parsed.mcpServers) ? parsed.mcpServers : {};
    } catch {
        return {};
    }
}

function checkServers(adapter: McpIdeAdapter, servers: Record<string, unknown>): CheckResult[] {
    const results: CheckResult[] = [];
    const manifests = new Map(MCPS.map((manifest) => [manifest.id, manifest]));

    for (const id of new Set([...manifests.keys(), ...Object.keys(servers)])) {
        const manifest = manifests.get(id);
        const isConfigured = id in servers;
        const issues = isConfigured ? findServerIssues(servers[id], manifest ? getMcpCredentialKeys(manifest) : []) : ['Not configured'];
        if (!manifest && issues.length === 0) continue;

        results.push({
            required: false,
            ok: issues.length === 0,
            category: 'MCP Servers',
            name: `MCP: ${id} (${adapter.name})`,
            detail: issues.length === 0 ? 'Configured' : issues.join('; '),
            remediation:
                issues.length === 0
                    ? undefined
                    : isConfigured
                      ? `Edit or remove '${id}' in the ${adapter.name} MCP config`
                      : `Run only-one setup --mcp ${id} --tool ${adapter.id}`,
        });
    }

    return results;
}

function checkServerSecrets(configPath: string, servers: Record<string, unknown>): CheckResult[] {
    return Object.entries(servers).flatMap(([id, server]) =>
        collectStrings(server)
            .flatMap(findSecrets)
            .map(({ label, redacted }) => ({
                ok: false,
                required: false,
                category: 'Security Audit',
                name: `secret-scan: ${label}`,
                detail: `Potential leak (${redacted}) at ${configPath} (${id})`,
                remediation: 'Rotate the token, limit its permissions, and use an environment variable where the tool supports it',
            })),
    );
}

export async function runMcpHealthChecks(
    cwd: string,
    selectedIds: string[],
    homeDir: string,
    includeSecrets: boolean,
): Promise<CheckResult[]> {
    const results: CheckResult[] = [];
    const selected = selectedIds.includes('all')
        ? [...mcpIdeAdapters]
        : selectedIds.map(findMcpIdeAdapter).filter((adapter): adapter is McpIdeAdapter => Boolean(adapter));

    for (const adapter of selected) {
        try {
            const configPath = adapter.getConfigPath(homeDir, process.platform);
            const config = existsSync(configPath) ? adapter.codec.parse(await readFile(configPath, 'utf-8'), configPath) : {};
            const homeServers = adapter.getMcpServers(config);
            const servers = Object.keys(homeServers).length > 0 ? homeServers : await readProjectServers(cwd);
            results.push(...checkServers(adapter, servers));

            if (includeSecrets) results.push(...checkServerSecrets(configPath, homeServers));
        } catch {
            results.push({
                ok: false,
                required: false,
                category: 'MCP Servers',
                name: `MCP config (${adapter.name})`,
                detail: 'Cannot read or parse the MCP config',
                remediation: `Fix the ${adapter.name} MCP config syntax`,
            });
        }
    }

    return results;
}
