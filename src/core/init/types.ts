import type { AgentToolOption } from '@/core/agent/tools.js';

export interface InitCommandOptions {
    ide?: string;
    step?: string;
    skip?: string;
    tool?: string;
    combo?: string;
    tools?: string;
    skills?: string;
    target?: string;
    configs?: string;
    packages?: string;
    noIgnore?: boolean;
}

export interface ToolsStepResult {
    selectedTools: AgentToolOption[];
}

export type { PackageInstaller, PackageManifest } from '@assets/types.js';

export interface PackagesStepResult {
    installedPackages: string[];
}

export interface SkillsStepResult {
    installedSkills: string[];
}

export interface ConfigsStepResult {
    selectedConfigs: string[];
}

export interface InitCommandRequest {
    options: InitCommandOptions;
    command: import('commander').Command;
    path?: string;
    json?: boolean;
}

export interface McpStepResult {
    selectedMcps: string[];
}

export interface InitCommandResponse {
    projectDir?: string;
    mcpStep?: McpStepResult;
    toolsStep?: ToolsStepResult;
    skillsStep?: SkillsStepResult;
    configsStep?: ConfigsStepResult;
    packagesStep?: PackagesStepResult;
}

export interface ComboManifest {
    name: string;
    skills?: string[];
    configs?: string[];
    packages?: string[];
    description?: string;
}
