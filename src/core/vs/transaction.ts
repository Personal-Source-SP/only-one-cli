import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';

import type { VsFileSystem, VsProcessRunner, VsProgressReporter } from './types.js';

export interface VsTransactionFile {
    backupPath: string;
    targetPath: string;
    existed?: boolean;
}

export interface VsTransactionExtension {
    command: string;
    extensionId: string;
}

interface VsTransactionJournal {
    completed: boolean;
    extensions: VsTransactionExtension[];
    files: VsTransactionFile[];
    id: string;
}

export class VsSyncTransaction {
    private journal: VsTransactionJournal;

    public constructor(
        private readonly fs: VsFileSystem,
        private readonly runner: VsProcessRunner,
        private readonly progress: VsProgressReporter,
        private readonly journalPath: string,
    ) {
        this.journal = { completed: false, extensions: [], files: [], id: String(Date.now()) };
    }

    public async recoverIfNeeded(): Promise<void> {
        try {
            await this.fs.stat(this.journalPath);
        } catch {
            return;
        }

        const content = await this.fs.readFile(this.journalPath);
        const journal = JSON.parse(content) as VsTransactionJournal;

        if (journal.completed) {
            await this.fs.rm(this.journalPath);

            return;
        }

        this.journal = journal;
        await this.rollback();
    }

    public async begin(): Promise<void> {
        await this.fs.mkdir(dirname(this.journalPath));
        await this.persist();
    }

    public async backupFile(targetPath: string): Promise<void> {
        const targetHash = createHash('sha256').update(targetPath).digest('hex');
        const backupPath = `${this.journalPath}.${targetHash}.bak`;
        let existed = true;

        try {
            await this.fs.copyFile(targetPath, backupPath);
        } catch (error) {
            if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
                existed = false;
            } else {
                throw error;
            }
        }

        this.journal.files.push({ backupPath, existed, targetPath });
        await this.persist();
    }

    public async atomicWrite(targetPath: string, content: string): Promise<void> {
        await this.fs.mkdir(dirname(targetPath));
        const tmpPath = `${targetPath}.only-one.tmp`;
        await this.fs.writeFile(tmpPath, content);
        await this.fs.rename(tmpPath, targetPath);
    }

    public async recordInstalledExtension(command: string, extensionId: string): Promise<void> {
        this.journal.extensions.push({ command, extensionId });
        await this.persist();
    }

    public async commit(): Promise<void> {
        this.journal.completed = true;
        await this.persist();
        await this.fs.rm(this.journalPath);

        for (const file of this.journal.files) {
            if (file.existed !== false) await this.fs.rm(file.backupPath);
        }

        try {
            await this.fs.removeEmptyDir(dirname(this.journalPath));
        } catch {
            // Keep the journal directory when another only-one artifact still uses it.
        }
    }

    public async rollback(): Promise<void> {
        let rollbackError: Error | undefined;

        for (const file of [...this.journal.files].reverse()) {
            this.progress.rollback(file.targetPath);

            try {
                if (file.existed === false) {
                    await this.fs.rm(file.targetPath);
                } else {
                    await this.fs.mkdir(dirname(file.targetPath));
                    await this.fs.copyFile(file.backupPath, file.targetPath);
                }
            } catch (error) {
                rollbackError ??= error instanceof Error ? error : new Error(String(error));
            }
        }

        for (const extension of [...this.journal.extensions].reverse()) {
            this.progress.rollback(extension.extensionId);

            try {
                const result = await this.runner.run(extension.command, ['--uninstall-extension', extension.extensionId]);
                const output = `${result.stderr}\n${result.stdout}`.toLowerCase();
                const isAlreadyNotInstalled = output.includes('not installed') || output.includes('is not installed');

                if (result.code !== 0 && !isAlreadyNotInstalled) {
                    rollbackError ??= new Error(result.stderr || `Failed to uninstall ${extension.extensionId}`);
                }
            } catch (error) {
                rollbackError ??= error instanceof Error ? error : new Error(String(error));
            }
        }

        if (rollbackError) throw rollbackError;

        await this.fs.rm(this.journalPath);

        for (const file of this.journal.files) {
            if (file.existed !== false) await this.fs.rm(file.backupPath);
        }
    }

    private async persist(): Promise<void> {
        await this.fs.writeFile(this.journalPath, `${JSON.stringify(this.journal, null, 2)}\n`);
    }
}

export const resolveVsJournalPath = (cwd: string): string => join(cwd, '.only-one', 'vs-sync-journal.json');
