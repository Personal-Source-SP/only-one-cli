import { join } from 'node:path';

import { isRecord } from '@/utils/index.js';

import { jsonCodec, tomlCodec } from './codecs.js';
import type { McpIdeAdapter } from './types.js';

export enum McpIdeId {
    Antigravity = 'antigravity',
    Claude = 'claude',
    Cursor = 'cursor',
    Codex = 'codex',
}

const getObject = (config: Record<string, unknown>, key: string): Record<string, unknown> => {
    const value = config[key];
    return isRecord(value) ? value : {};
};

const getRootMcpServers = (config: Record<string, unknown>): Record<string, unknown> => getObject(config, 'mcpServers');
const getTomlMcpServers = (config: Record<string, unknown>): Record<string, unknown> => getObject(config, 'mcp_servers');
const setRootMcpServers = (config: Record<string, unknown>, servers: Record<string, unknown>): Record<string, unknown> => ({
    ...config,
    mcpServers: servers,
});
const setTomlMcpServers = (config: Record<string, unknown>, servers: Record<string, unknown>): Record<string, unknown> => ({
    ...config,
    mcp_servers: servers,
});

export const antigravityMcpAdapter: McpIdeAdapter = {
    codec: jsonCodec,
    name: 'Antigravity',
    id: McpIdeId.Antigravity,
    getMcpServers: getRootMcpServers,
    setMcpServers: setRootMcpServers,
    getConfigPath: (homeDir) => join(homeDir, '.gemini', 'config', 'mcp_config.json'),
};

export const claudeMcpAdapter: McpIdeAdapter = {
    name: 'Claude',
    codec: jsonCodec,
    id: McpIdeId.Claude,
    getMcpServers: getRootMcpServers,
    setMcpServers: setRootMcpServers,
    getConfigPath: (homeDir) => join(homeDir, '.claude.json'),
};

export const cursorMcpAdapter: McpIdeAdapter = {
    name: 'Cursor',
    codec: jsonCodec,
    id: McpIdeId.Cursor,
    getMcpServers: getRootMcpServers,
    setMcpServers: setRootMcpServers,
    getConfigPath(homeDir, platform) {
        if (!['darwin', 'win32'].includes(platform)) throw new Error(`Cursor MCP global config is unsupported on ${platform}`);

        return join(homeDir, '.cursor', 'mcp.json');
    },
};

export const codexMcpAdapter: McpIdeAdapter = {
    name: 'Codex',
    codec: tomlCodec,
    id: McpIdeId.Codex,
    getMcpServers: getTomlMcpServers,
    setMcpServers: setTomlMcpServers,
    getConfigPath: (homeDir) => join(homeDir, '.codex', 'config.toml'),
};

export const mcpIdeAdapters: readonly McpIdeAdapter[] = [antigravityMcpAdapter, claudeMcpAdapter, cursorMcpAdapter, codexMcpAdapter];
export const findMcpIdeAdapter = (id: string): McpIdeAdapter | undefined => mcpIdeAdapters.find((adapter) => adapter.id === id);
