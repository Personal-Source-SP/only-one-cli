import { join } from 'node:path';

/** Aligned with open-spec-source/src/core/config.ts */
export type AgentToolOption = {
    name: string;
    value: string;
    rulesDir?: string;
    skillsDir?: string;
    available?: boolean;
    successLabel?: string;
    globalRulesDir?: string;
    globalSkillsDir?: string;
    detectionPaths?: string[];
};

export function resolveToolDestinationPaths(
    tool: AgentToolOption,
    assetType: 'skills' | 'workflows' | 'rules' | 'subagents',
    targetDir: string,
    isGlobal = false,
): string {
    const effectiveSkillsDir = isGlobal && tool.globalSkillsDir ? tool.globalSkillsDir : tool.skillsDir || '.agents';
    const effectiveRulesDir =
        isGlobal && tool.globalRulesDir
            ? tool.globalRulesDir
            : tool.rulesDir || (tool.skillsDir ? join(tool.skillsDir, 'rules') : '.agents/rules');

    if (assetType === 'skills') return join(targetDir, effectiveSkillsDir, 'skills');

    if (assetType === 'workflows') return join(targetDir, effectiveSkillsDir, 'workflows');

    if (assetType === 'subagents') {
        if (tool.value === 'claude') {
            return join(targetDir, isGlobal ? '.claude' : tool.skillsDir || '.claude', 'agents');
        }

        return join(targetDir, effectiveSkillsDir, 'agents');
    }

    return join(targetDir, effectiveRulesDir);
}

export const AI_TOOLS: AgentToolOption[] = [
    { available: true, value: 'amazon-q', skillsDir: '.amazonq', name: 'Amazon Q Developer', successLabel: 'Amazon Q Developer' },
    {
        available: true,
        name: 'Antigravity',
        skillsDir: '.agents',
        value: 'antigravity',
        rulesDir: '.agents/rules',
        successLabel: 'Antigravity',
        globalSkillsDir: '.gemini/config',
        globalRulesDir: '.gemini/config/rules',
    },
    { available: true, value: 'auggie', skillsDir: '.augment', successLabel: 'Auggie', name: 'Auggie (Augment CLI)' },
    { value: 'bob', available: true, name: 'Bob Shell', skillsDir: '.bob', successLabel: 'Bob Shell' },
    { available: true, value: 'claude', name: 'Claude Code', skillsDir: '.claude', rulesDir: '.claude/rules', successLabel: 'Claude Code' },
    { name: 'Cline', value: 'cline', available: true, skillsDir: '.cline', successLabel: 'Cline' },
    { name: 'Codex', value: 'codex', available: true, skillsDir: '.codex', successLabel: 'Codex' },
    { available: true, name: 'ForgeCode', value: 'forgecode', skillsDir: '.forge', successLabel: 'ForgeCode' },
    { available: true, value: 'codebuddy', skillsDir: '.codebuddy', name: 'CodeBuddy Code (CLI)', successLabel: 'CodeBuddy Code' },
    {
        available: true,
        name: 'Continue',
        value: 'continue',
        skillsDir: '.continue',
        successLabel: 'Continue (VS Code / JetBrains / Cli)',
    },
    { available: true, name: 'CoStrict', value: 'costrict', skillsDir: '.cospec', successLabel: 'CoStrict' },
    { name: 'Crush', value: 'crush', available: true, skillsDir: '.crush', successLabel: 'Crush' },
    { name: 'Cursor', available: true, value: 'cursor', skillsDir: '.cursor', successLabel: 'Cursor', rulesDir: '.cursor/rules' },
    { available: true, value: 'factory', name: 'Factory Droid', skillsDir: '.factory', successLabel: 'Factory Droid' },
    { available: true, value: 'gemini', name: 'Gemini CLI', skillsDir: '.gemini', successLabel: 'Gemini CLI' },
    {
        available: true,
        skillsDir: '.github',
        name: 'GitHub Copilot',
        value: 'github-copilot',
        successLabel: 'GitHub Copilot',
        detectionPaths: [
            '.github/copilot-instructions.md',
            '.github/instructions',
            '.github/workflows/copilot-setup-steps.yml',
            '.github/prompts',
            '.github/agents',
            '.github/skills',
            '.github/.mcp.json',
        ],
    },
    { name: 'iFlow', value: 'iflow', available: true, skillsDir: '.iflow', successLabel: 'iFlow' },
    { name: 'Junie', value: 'junie', available: true, skillsDir: '.junie', successLabel: 'Junie' },
    { available: true, name: 'Kilo Code', value: 'kilocode', skillsDir: '.kilocode', successLabel: 'Kilo Code' },
    { value: 'kimi', available: true, name: 'Kimi CLI', skillsDir: '.kimi', successLabel: 'Kimi CLI' },
    { name: 'Kiro', value: 'kiro', available: true, skillsDir: '.kiro', successLabel: 'Kiro' },
    { name: 'Lingma', available: true, value: 'lingma', skillsDir: '.lingma', successLabel: 'Lingma' },
    { value: 'vibe', available: true, skillsDir: '.vibe', name: 'Mistral Vibe', successLabel: 'Mistral Vibe' },
    { available: true, name: 'OpenCode', value: 'opencode', skillsDir: '.opencode', successLabel: 'OpenCode' },
    { name: 'Pi', value: 'pi', available: true, skillsDir: '.pi', successLabel: 'Pi' },
    { name: 'Qoder', value: 'qoder', available: true, skillsDir: '.qoder', successLabel: 'Qoder' },
    { value: 'qwen', available: true, name: 'Qwen Code', skillsDir: '.qwen', successLabel: 'Qwen Code' },
    { available: true, name: 'RooCode', value: 'roocode', skillsDir: '.roo', successLabel: 'RooCode' },
    { name: 'Trae', value: 'trae', available: true, skillsDir: '.trae', successLabel: 'Trae' },
    { available: true, name: 'Windsurf', value: 'windsurf', skillsDir: '.windsurf', successLabel: 'Windsurf' },
    {
        value: 'agents',
        available: false,
        name: 'AGENTS.md (works with Amp, VS Code, …)',
        successLabel: 'your AGENTS.md-compatible assistant',
    },
];

export const getToolsWithSkillsDir = (): string[] => AI_TOOLS.filter((t) => t.available !== false && t.skillsDir).map((t) => t.value);

export const getAgentToolById = (toolId: string): AgentToolOption | undefined => AI_TOOLS.find((t) => t.value === toolId);

export const getInstallableAgentTools = (): AgentToolOption[] => AI_TOOLS.filter((t) => t.available !== false && t.skillsDir);

/** @deprecated Use getToolsWithSkillsDir */
export const INSTALLABLE_AGENT_TOOL_IDS = getToolsWithSkillsDir();
