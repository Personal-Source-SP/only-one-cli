import { execFileSync } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import yaml from 'js-yaml';

import type { Fetcher } from '@/core/client/index.js';
import {
    hasLocalConfig,
    type IndexModeSource,
    loadConfig,
    localConfigDisplayPath,
    type OnlyOneConfig,
    resolveIndexMode,
} from '@/core/config/index.js';
import { getDockerServerVersion, isDockerDaemonRunning } from '@/core/indexing/docker-runtime.js';
import { resolveLocalConfigPathForProject } from '@/core/prebuilt/index-output.js';
import { formatApiKeyConfigHint, HYBRID_API_KEY_ENV } from '@/core/runtime/credentials.js';

import type { DoctorMode } from './types.js';

export interface RunIndexingChecksOptions {
    autoStartContainers?: boolean;
}

export type ReadinessStatus = 'READY' | 'MISSING' | 'NOT_INITIALIZED';

export interface CheckResult {
    ok: boolean;
    name: string;
    detail: string;
    required: boolean;
    category?: string;
    remediation?: string;
}

export interface DoctorReport {
    mode: DoctorMode;
    missing: string[];
    checks: CheckResult[];
    remediation: string[];
    status: ReadinessStatus;
    modeSource: IndexModeSource;
}

export async function checkGit(): Promise<CheckResult> {
    try {
        const version = execFileSync('git', ['--version'], {
            encoding: 'utf-8',
        }).trim();
        const ver = version.replace(/^git version\s*/, '');
        return { ok: true, name: 'git', detail: ver, required: true };
    } catch {
        return { ok: false, name: 'git', required: true, detail: 'not found' };
    }
}

export async function checkNode(): Promise<CheckResult> {
    const version = process.version;
    const major = parseInt(version.slice(1), 10);
    return {
        name: 'node',
        required: true,
        ok: major >= 18,
        detail: version,
    };
}

export function checkHybridApiKey(): CheckResult {
    return {
        ok: true,
        required: true,
        name: 'api_key',
        detail: `constant (${maskApiKey(HYBRID_API_KEY_ENV)})`,
    };
}

export async function checkServer(serverUrl: string, fetcher: Fetcher, options: { apiKey?: string } = {}): Promise<CheckResult> {
    const apiKey = options.apiKey ?? HYBRID_API_KEY_ENV;

    try {
        const headers: Record<string, string> = {
            Authorization: `Bearer ${apiKey}`,
        };

        const response = await fetcher(`${serverUrl}/api/v1/projects?status=all`, {
            headers,
            method: 'GET',
            signal: AbortSignal.timeout(5000),
        });
        if (response.ok) {
            return {
                ok: true,
                required: true,
                name: `server ${serverUrl}`,
                detail: `status ${response.status}`,
            };
        }

        if (response.status === 401) {
            return {
                ok: false,
                required: true,
                name: `server ${serverUrl}`,
                remediation: `Verify ${formatApiKeyConfigHint()}`,
                detail: options.apiKey ? 'status 401 (invalid API key)' : 'status 401 (missing API key)',
            };
        }

        if (response.status === 403) {
            return {
                ok: false,
                required: true,
                name: `server ${serverUrl}`,
                detail: 'status 403 (forbidden)',
                remediation: 'Ensure the API key has access to this server',
            };
        }

        return {
            ok: false,
            required: true,
            name: `server ${serverUrl}`,
            detail: `status ${response.status}`,
        };
    } catch {
        return {
            ok: false,
            required: true,
            detail: 'unreachable',
            name: `server ${serverUrl}`,
            remediation: 'Check server URL in .onlyonecli.yml and that the backend is running',
        };
    }
}

async function fileExists(path: string): Promise<boolean> {
    try {
        await access(path);

        return true;
    } catch {
        return false;
    }
}

export async function checkLocalConfig(cwd: string): Promise<CheckResult> {
    const path = resolveLocalConfigPathForProject(cwd);
    if (!path) {
        return {
            ok: true,
            required: false,
            name: 'local config',
            detail: 'not found (optional)',
        };
    }

    try {
        const raw = await readFile(path, 'utf-8');
        yaml.load(raw);

        return { ok: true, required: true, detail: 'valid', name: 'local config' };
    } catch (err: any) {
        return {
            ok: false,
            required: true,
            name: 'local config',
            detail: `parse error: ${err.message}`,
        };
    }
}

export async function checkGlobalConfig(): Promise<CheckResult> {
    const path = join(homedir(), '.onlyonecli', 'config.yaml');
    if (!(await fileExists(path))) {
        return {
            ok: true,
            required: false,
            name: 'global config',
            detail: 'not found (optional)',
        };
    }

    try {
        const raw = await readFile(path, 'utf-8');
        yaml.load(raw);

        return { ok: true, required: true, detail: 'valid', name: 'global config' };
    } catch (err: any) {
        return {
            ok: false,
            required: true,
            name: 'global config',
            detail: `parse error: ${err.message}`,
        };
    }
}

function maskApiKey(key: string): string {
    if (key.length <= 4) {
        return '****';
    }

    return `${key.slice(0, 2)}...${key.slice(-2)}`;
}

/** Validates project settings in `.onlyonecli.yml` (not credentials — use `checkHybridApiKey`). */
export function checkYamlConfig(config: OnlyOneConfig): CheckResult[] {
    const checks: CheckResult[] = [
        {
            name: 'server',
            required: true,
            ok: Boolean(config.server),
            remediation: 'Set server in .onlyonecli.yml',
            detail: config.server ?? 'missing in .onlyonecli.yml',
        },
        {
            name: 'project',
            required: false,
            ok: Boolean(config.project),
            detail: config.project ?? 'missing in .onlyonecli.yml',
        },
        {
            required: false,
            name: 'index_mode',
            detail: config.index_mode ?? 'default: local',
            ok: Boolean(config.index_mode && ['docker', 'local'].includes(config.index_mode)),
        },
    ];
    return checks;
}

export async function checkDocker(mode: DoctorMode): Promise<CheckResult> {
    if (!isDockerDaemonRunning()) {
        return {
            ok: false,
            name: 'docker',
            required: mode === 'docker',
            detail: 'daemon not running',
            remediation: 'Start Docker Desktop or the Docker daemon, then re-run only-one doctor',
        };
    }

    const version = getDockerServerVersion();
    return {
        ok: true,
        name: 'docker',
        required: mode === 'docker',
        detail: version ? `running (${version})` : 'running',
    };
}

export async function runIndexingChecks(mode: DoctorMode, _options: RunIndexingChecksOptions = {}): Promise<CheckResult[]> {
    return Promise.all([checkDocker(mode)]);
}

export async function assertIndexingReadiness(cwd: string, modeOverride?: string): Promise<DoctorReport> {
    if (!(await hasLocalConfig(cwd))) {
        throw new Error('Project not initialized. Run only-one init before indexing.');
    }

    const config = await loadConfig(cwd);
    const { mode, source } = resolveIndexMode(config, modeOverride);
    const checks = await runIndexingChecks(mode, { autoStartContainers: true });
    const report = buildDoctorReport(mode, source, checks);
    if (report.status !== 'READY') {
        const remediation = report.remediation.length
            ? `\nRemediation:\n${report.remediation.map((step) => `  - ${step}`).join('\n')}`
            : '';

        throw new Error(`Indexing prerequisites are not ready (status: ${report.status}). Run only-one doctor.${remediation}`);
    }

    return report;
}

export function buildNotInitializedReport(mode: DoctorMode, modeSource: IndexModeSource): DoctorReport {
    return {
        mode,
        modeSource,
        checks: [],
        status: 'NOT_INITIALIZED',
        missing: [localConfigDisplayPath()],
        remediation: ['Run only-one init to create project configuration'],
    };
}

export function buildDoctorReport(mode: DoctorMode, modeSource: IndexModeSource, indexingChecks: CheckResult[]): DoctorReport {
    const missing = indexingChecks.filter((check) => !check.ok && check.required).map((check) => check.name);
    const remediation = [
        ...new Set(
            indexingChecks.filter((check) => !check.ok && check.required && check.remediation).map((check) => check.remediation as string),
        ),
    ];
    return {
        mode,
        missing,
        modeSource,
        remediation,
        checks: indexingChecks,
        status: missing.length ? 'MISSING' : 'READY',
    };
}

export interface SampleCommand {
    command: string;
    description: string;
}

export interface SampleCommandsContext {
    project?: string;
}

export function buildSampleCommands(status: ReadinessStatus, _config: SampleCommandsContext = {}): SampleCommand[] {
    if (status === 'NOT_INITIALIZED') {
        return [
            {
                command: 'only-one init',
                description: `Create ${localConfigDisplayPath()} for this project`,
            },
        ];
    }

    if (status === 'MISSING') {
        return [
            {
                description: 'Install missing dependencies',
                command: 'only-one doctor --install-missing',
            },
            {
                description: 'Print manual install commands',
                command: 'only-one doctor --print-install-script',
            },
        ];
    }

    return [
        {
            command: 'only-one structure-generate',
            description: 'Generate structural blueprint and supported agent workflow artifacts',
        },
        {
            description: 'Merge shared editor settings from assets/vs',
            command: 'only-one setting-vs --editors antigravity,cursor',
        },
        {
            command: 'only-one extensions-vs --editors antigravity,cursor',
            description: 'Install missing editor extensions from assets/vs',
        },
    ];
}

export async function checkSkillsFreshness(projectDir: string = process.cwd()): Promise<CheckResult> {
    try {
        const { checkAllSkillsFreshness } = await import('@/core/skill/remote/inspector.js');
        const reports = await checkAllSkillsFreshness(projectDir);
        const outdated = reports.filter((r) => r.state === 'update-available');
        if (outdated.length > 0) {
            return {
                ok: true,
                required: false,
                name: 'skills-freshness',
                remediation: `Run 'only-one skill update' to update skills to latest upstream versions`,
                detail: `${outdated.length} skill(s) have updates available (${outdated.map((s) => s.skillName).join(', ')})`,
            };
        }

        return {
            ok: true,
            required: false,
            name: 'skills-freshness',
            detail: 'All installed skills are up-to-date',
        };
    } catch {
        return {
            ok: true,
            required: false,
            name: 'skills-freshness',
            detail: 'Skipped skill freshness check (offline or no lockfile)',
        };
    }
}
