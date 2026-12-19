import type { ProgramDeps } from '@/cli/deps.js';

import type { CheckResult, DoctorReport, SampleCommand } from './checks.js';

export type DoctorMode = 'docker' | 'local';

export type DoctorCategory = 'environment' | 'libraries' | 'ide_settings' | 'mcp' | 'agent_assets' | 'ignore_files' | 'extensions';

export interface RunDoctorOptions {
    cwd?: string;
    security?: boolean;
    targetEditorId?: string;
}

export interface InstallResult {
    ok: boolean;
    detail: string;
    dependency: string;
}

export interface InstallMissingOptions {
    skipConfirm?: boolean;
    confirm?: (message: string) => Promise<boolean>;
}

export interface DoctorCommandOptions {
    mode?: string;
    json?: boolean;
    editor?: string;
    security?: boolean;
    noInstall?: boolean;
    installMissing?: boolean;
    printInstallScript?: boolean;
}

export interface DoctorInstallFlowOptions {
    json?: boolean;
    noInstall?: boolean;
    installMissing?: boolean;
}

export interface DoctorInstallMissingRequest {
    mode: DoctorMode;
    deps: ProgramDeps;
    report: DoctorReport;
    options: DoctorInstallFlowOptions;
    modeSource: DoctorReport['modeSource'];
}

export interface DoctorInstallFlowResponse {
    report: DoctorReport;
    installResults: InstallResult[];
}

export interface DoctorInstallDependenciesRequest {
    mode: DoctorMode;
    missing: string[];
    options?: InstallMissingOptions;
}

export interface DoctorBuildInstallScriptRequest {
    mode: DoctorMode;
    missing: string[];
}

export interface DoctorPrintReportRequest {
    report: DoctorReport;
    envChecks: CheckResult[];
    configChecks: CheckResult[];
    sampleCommands: SampleCommand[];
    write: (line: string) => void;
}

export interface DoctorPrintInstallResultsRequest {
    results: InstallResult[];
    write: (line: string) => void;
}
