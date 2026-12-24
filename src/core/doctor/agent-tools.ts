import { existsSync } from 'node:fs';
import { join } from 'node:path';

export interface AgentTool {
    id: string;
    name: string;
    homePath: string;
    projectHooksPath: string;
}

export interface AssetLocation {
    detail: string;
    exists: boolean;
}

const AGENT_TOOLS: readonly AgentTool[] = [
    { id: 'antigravity', name: 'Antigravity', homePath: join('.gemini', 'config'), projectHooksPath: join('.gemini', 'hooks') },
    { id: 'claude', name: 'Claude', homePath: '.claude', projectHooksPath: join('.claude', 'hooks') },
    { id: 'cursor', name: 'Cursor', homePath: '.cursor', projectHooksPath: join('.cursor', 'hooks') },
];

export const resolveAgentTools = (selectedIds: string[]): AgentTool[] =>
    AGENT_TOOLS.filter((tool) => selectedIds.includes('all') || selectedIds.includes(tool.id));

/**
 * Describes where an asset is installed. A project copy serves every tool; otherwise each tool needs its own copy.
 */
export const locateAsset = (cwd: string, homeDir: string, tools: AgentTool[], assetPath: string): AssetLocation => {
    if (existsSync(join(cwd, '.agents', assetPath))) return { exists: true, detail: 'Present in .agents' };

    const missingNames = tools.filter((tool) => !existsSync(join(homeDir, tool.homePath, assetPath))).map((tool) => tool.name);

    if (tools.length === 0) return { exists: false, detail: 'Missing' };

    if (missingNames.length > 0) return { exists: false, detail: `Missing in ${missingNames.join(', ')}` };

    return { exists: true, detail: `Present in ${tools.map((tool) => tool.name).join(', ')}` };
};
