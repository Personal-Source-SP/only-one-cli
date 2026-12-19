export enum VsEditorId {
    Antigravity = 'antigravity',
    Cursor = 'cursor',
    VSCode = 'vscode',
}

export enum VsPlatform {
    Darwin = 'darwin',
    Win32 = 'win32',
}

export interface VsEditorDescriptor {
    name: string;
    id: VsEditorId;
    commandCandidates: string[];
    resolveSettingsPath: (homeDir: string, platform: VsPlatform) => string;
}

export interface VsFileSystem {
    rm: (path: string) => Promise<void>;
    mkdir: (path: string) => Promise<void>;
    readFile: (path: string) => Promise<string>;
    removeEmptyDir: (path: string) => Promise<void>;
    rename: (source: string, target: string) => Promise<void>;
    stat: (path: string) => Promise<{ isFile: () => boolean }>;
    copyFile: (source: string, target: string) => Promise<void>;
    writeFile: (path: string, content: string) => Promise<void>;
}

export interface VsProcessResult {
    code: number;
    stderr: string;
    stdout: string;
}

export interface VsProcessRunner {
    run: (command: string, args: string[]) => Promise<VsProcessResult>;
}

export interface VsProgressReporter {
    step: (label: string) => void;
    rollback: (label: string) => void;
    start: (total: number, label: string) => void;
}
