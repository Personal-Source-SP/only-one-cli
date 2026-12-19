import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';

import type { VsFileSystem, VsProcessResult, VsProcessRunner } from './types.js';

export const nodeVsFileSystem: VsFileSystem = {
    copyFile: fs.copyFile,
    mkdir: async (path) => {
        await fs.mkdir(path, { recursive: true });
    },
    readFile: async (path) => fs.readFile(path, 'utf8'),
    removeEmptyDir: (path) => fs.rmdir(path),
    rename: fs.rename,
    rm: async (path) => {
        await fs.rm(path, { force: true, recursive: true });
    },
    stat: fs.stat,
    writeFile: fs.writeFile,
};

export class NodeVsProcessRunner implements VsProcessRunner {
    public async run(command: string, args: string[]): Promise<VsProcessResult> {
        return new Promise((resolve) => {
            const isWin = process.platform === 'win32';
            const child = spawn(command, args, {
                shell: isWin,
                windowsHide: true,
            });
            let stderr = '';
            let stdout = '';
            child.stderr?.on('data', (chunk: Buffer) => {
                stderr += chunk.toString();
            });
            child.stdout?.on('data', (chunk: Buffer) => {
                stdout += chunk.toString();
            });
            child.on('error', (error) => resolve({ stdout, code: 127, stderr: error.message }));
            child.on('close', (code) => resolve({ stderr, stdout, code: code ?? 1 }));
        });
    }
}
