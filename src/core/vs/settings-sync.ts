import { dirname } from 'node:path';

import { findVsEditor } from './editors.js';
import { mergeSettings, parseJsoncObject, stringifySettings } from './json.js';
import { loadVsLibraryManifest } from './library.js';
import { PercentProgressReporter } from './progress.js';
import { nodeVsFileSystem, NodeVsProcessRunner } from './runtime.js';
import { resolveVsJournalPath, VsSyncTransaction } from './transaction.js';
import type { VsPlatform, type VsEditorId, type VsFileSystem, type VsProcessRunner } from './types.js';

export interface ExistingVsSettingCheck {
    key: string;
    exists: boolean;
    editorName: string;
    editorId: VsEditorId;
    newValue?: unknown;
    currentValue?: unknown;
}

export interface VsSettingsSyncRequest {
    cwd: string;
    homeDir: string;
    platform: VsPlatform;
    editorIds: VsEditorId[];
    force?: boolean;
    fs?: VsFileSystem;
    libraryDir?: string;
    settingKeys?: string[];
    runner?: VsProcessRunner;
    settingKeysPerEditor?: Record<VsEditorId, string[]>;
    write: (line: string) => void;
}

export interface VsSettingsSyncResponse {
    changed: number;
    results: Array<{
        editorName: string;
        newKeys: Record<string, unknown>;
        changedKeys: Record<string, { new: unknown; old: unknown }>;
    }>;
}

export const flattenSettings = (obj: Record<string, unknown>, prefix = ''): Record<string, unknown> => {
    const result: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(obj)) {
        const fullKey = prefix ? `${prefix}.${key}` : key;

        if (value && typeof value === 'object' && !Array.isArray(value)) {
            Object.assign(result, flattenSettings(value as Record<string, unknown>, fullKey));
        } else {
            result[fullKey] = value;
        }
    }

    return result;
};

export const filterSettingsByKeyList = (settingsObj: Record<string, unknown>, allowedKeys: string[]): Record<string, unknown> => {
    const allowedSet = new Set(allowedKeys);
    const result: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(settingsObj)) {
        if (allowedSet.has(key)) {
            result[key] = value;
        }
    }

    return result;
};

export const checkExistingVsSettings = async (options: {
    homeDir: string;
    platform: VsPlatform;
    editorIds: VsEditorId[];
    fs?: VsFileSystem;
    libraryDir?: string;
}): Promise<ExistingVsSettingCheck[]> => {
    const fs = options.fs ?? nodeVsFileSystem;
    const manifest = await loadVsLibraryManifest(fs, options.libraryDir);
    const manifestKeys = Object.keys(manifest.settings);
    const checks: ExistingVsSettingCheck[] = [];

    for (const editorId of options.editorIds) {
        const editor = findVsEditor(editorId);
        if (!editor) continue;

        const targetPath = editor.resolveSettingsPath(options.homeDir, options.platform);
        let target: Record<string, unknown> = {};

        try {
            target = parseJsoncObject(await fs.readFile(targetPath));
        } catch {
            target = {};
        }

        for (const key of manifestKeys) {
            const exists = key in target;
            checks.push({
                key,
                exists,
                editorId,
                editorName: editor.name,
                currentValue: target[key],
                newValue: manifest.settings[key],
            });
        }
    }

    return checks;
};

const readExistingSettings = async (fs: VsFileSystem, targetPath: string, editorName: string): Promise<Record<string, unknown>> => {
    let rawContent: string;

    try {
        rawContent = await fs.readFile(targetPath);
    } catch (error) {
        if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
            return {};
        }

        throw error;
    }

    if (!rawContent.trim()) {
        return {};
    }

    try {
        return parseJsoncObject(rawContent);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        throw new Error(`Failed to parse existing ${editorName} settings.json (${targetPath}): ${message}`);
    }
};

export const syncVsSettings = async (request: VsSettingsSyncRequest): Promise<VsSettingsSyncResponse> => {
    const fs = request.fs ?? nodeVsFileSystem;
    const runner = request.runner ?? new NodeVsProcessRunner();
    const progress = new PercentProgressReporter(request.write);
    const transaction = new VsSyncTransaction(fs, runner, progress, resolveVsJournalPath(request.cwd));
    await transaction.recoverIfNeeded();
    const manifest = await loadVsLibraryManifest(fs, request.libraryDir);
    const editors = request.editorIds.map((id) => findVsEditor(id));
    if (editors.some((editor) => !editor)) throw new Error('Unsupported editor selected');

    progress.start(request.editorIds.length + 2, 'validate settings sync');
    await transaction.begin();
    const handleSignal = async (): Promise<void> => {
        await transaction.rollback();
        process.exit(130);
    };
    process.once('SIGINT', handleSignal);
    process.once('SIGTERM', handleSignal);
    progress.step('backup ready');

    const results: VsSettingsSyncResponse['results'] = [];

    try {
        for (const editor of editors) {
            if (!editor) continue;

            const targetPath = editor.resolveSettingsPath(request.homeDir, request.platform);
            const allowedKeys = request.settingKeysPerEditor?.[editor.id] ?? request.settingKeys;
            const settingsToMerge = allowedKeys ? filterSettingsByKeyList(manifest.settings, allowedKeys) : manifest.settings;
            if (Object.keys(settingsToMerge).length === 0) {
                results.push({
                    newKeys: {},
                    changedKeys: {},
                    editorName: editor.name,
                });
                progress.step(`${editor.name} settings unchanged`);
                continue;
            }

            await fs.mkdir(dirname(targetPath));
            const target = await readExistingSettings(fs, targetPath, editor.name);

            await transaction.backupFile(targetPath);

            const nextSettings = mergeSettings(target, settingsToMerge);

            const oldFlat = flattenSettings(target);
            const newFlat = flattenSettings(nextSettings);
            const newKeys: Record<string, unknown> = {};
            const changedKeys: Record<string, { new: unknown; old: unknown }> = {};

            for (const [key, newValue] of Object.entries(newFlat)) {
                if (!(key in oldFlat)) {
                    newKeys[key] = newValue;
                } else {
                    const oldValue = oldFlat[key];
                    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
                        changedKeys[key] = { old: oldValue, new: newValue };
                    }
                }
            }

            results.push({
                newKeys,
                changedKeys,
                editorName: editor.name,
            });

            await transaction.atomicWrite(targetPath, stringifySettings(nextSettings));
            progress.step(`${editor.name} settings synced`);
        }

        process.off('SIGINT', handleSignal);
        process.off('SIGTERM', handleSignal);
        await transaction.commit();
        progress.step('settings committed');

        return { results, changed: editors.length };
    } catch (error) {
        process.off('SIGINT', handleSignal);
        process.off('SIGTERM', handleSignal);
        await transaction.rollback();

        throw error;
    }
};
