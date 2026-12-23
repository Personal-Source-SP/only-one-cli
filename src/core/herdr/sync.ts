import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { promisify } from 'node:util';

import { readInstalledLockfile, recordInstalledAssetsBatch, removeInstalledAsset } from '@/core/assets/lockfile.js';
import { resolvePackageRoot } from '@/core/runtime/package-root.js';

import type {
    HerdrAction,
    HerdrCommandRunner,
    HerdrGitSource,
    HerdrManifest,
    HerdrManifestItem,
    HerdrProposal,
    HerdrSyncOptions,
    HerdrSyncResult,
} from './types.js';

const execFileAsync = promisify(execFile);

const runCommand: HerdrCommandRunner = async (command, args) => {
    const { stdout } = await execFileAsync(command, args, { timeout: 120000 });
    return stdout;
};

const assetsRoot = (): string => join(resolvePackageRoot(import.meta.url), 'assets', 'agents', 'herdr');

const resolveHomeDir = (options: HerdrSyncOptions): string => options.homeDir ?? homedir();

const resolveAppHome = (options: HerdrSyncOptions): string =>
    options.appHome ?? process.env.HERDR_APP_HOME ?? join(resolveHomeDir(options), '.config', 'herdr-app');

export async function loadHerdrManifest(): Promise<HerdrManifest> {
    const manifest: HerdrManifest = JSON.parse(await readFile(join(assetsRoot(), 'manifest.json'), 'utf-8'));
    return manifest;
}

async function listFiles(path: string): Promise<string[]> {
    const entries = await readdir(path, { recursive: true, withFileTypes: true });
    return entries.filter((entry) => entry.isFile()).map((entry) => relative(path, join(entry.parentPath, entry.name)));
}

async function sameFile(source: string, target: string): Promise<boolean> {
    if (!existsSync(target)) return false;

    const [left, right] = await Promise.all([readFile(source), readFile(target)]);
    return left.equals(right);
}

/** Herdr adds its own type files to a mod folder, so only the shipped files count. */
async function sameContent(source: string, target: string): Promise<boolean> {
    if (source.endsWith('.json')) return sameFile(source, target);

    const files = await listFiles(source);
    const results = await Promise.all(files.map((file) => sameFile(join(source, file), join(target, file))));
    return results.every(Boolean);
}

async function decideAction(item: HerdrManifestItem, target: string, installedVersion?: string): Promise<HerdrAction> {
    if (!existsSync(target)) return 'ADD';

    if (!installedVersion) return item.git ? 'EXTERNAL' : 'CONFLICT';

    if (installedVersion !== item.version) return 'UPDATE';

    if (item.git) return 'KEEP';

    const unchanged = await sameContent(join(assetsRoot(), item.id), target);
    return unchanged ? 'KEEP' : 'CONFLICT';
}

export async function inspectHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrProposal> {
    const manifest = await loadHerdrManifest();
    const appHome = resolveAppHome(options);
    const lockfile = await readInstalledLockfile(resolveHomeDir(options), true);
    const installed = lockfile.installed.herdr ?? {};
    const items: HerdrProposal['items'] = [];

    for (const item of manifest.items) {
        const target = join(appHome, item.id);
        const installedVersion = installed[item.id]?.version;
        items.push({
            target,
            id: item.id,
            installedVersion,
            version: item.version,
            source: item.git ? `${item.git.url}@${item.git.commit}` : 'only-one',
            action: await decideAction(item, target, installedVersion),
        });
    }

    return { items, appHome, version: manifest.version, appInstalled: existsSync(appHome), testedAppVersion: manifest.testedAppVersion };
}

/** A commit hash pins the exact content, so a changed branch or tag cannot alter the install. */
async function fetchGitSource(source: HerdrGitSource, stagingDir: string, run: HerdrCommandRunner): Promise<string> {
    const checkout = await mkdtemp(join(stagingDir, 'git-'));
    await run('git', ['init', '--quiet', checkout]);
    await run('git', ['-C', checkout, 'fetch', '--quiet', '--depth', '1', source.url, source.commit]);
    await run('git', ['-C', checkout, 'checkout', '--quiet', 'FETCH_HEAD']);

    const head = (await run('git', ['-C', checkout, 'rev-parse', 'HEAD'])).trim();
    if (head !== source.commit) throw new Error(`Unexpected commit for ${source.url}: ${head}`);

    const folder = join(checkout, source.path);

    for (const notice of source.notices) {
        await cp(join(checkout, notice), join(folder, notice));
    }

    return folder;
}

/** Stops Herdr from docking the mod into the user's own layout, and keeps the user's settings. */
async function adaptGitMod(folder: string, target: string): Promise<void> {
    const file = join(folder, 'mod.json');
    const manifest: Record<string, unknown> = JSON.parse(await readFile(file, 'utf-8'));
    manifest.place = 'none';

    if (existsSync(join(target, 'mod.json'))) {
        const current: Record<string, unknown> = JSON.parse(await readFile(join(target, 'mod.json'), 'utf-8'));
        if (current.settings !== undefined) manifest.settings = current.settings;
    }

    await writeFile(file, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
}

async function moveToBackup(target: string, backup: string): Promise<void> {
    await mkdir(dirname(backup), { recursive: true });
    await rename(target, backup);
}

function createBackupDir(appHome: string): string {
    return join(appHome, 'only-one-backups', new Date().toISOString().replace(/[:.]/g, '-'));
}

async function runHerdrCheck(target: string, homeDir: string, run: HerdrCommandRunner): Promise<boolean> {
    for (const binary of ['herdr-app', join(homeDir, '.local', 'bin', 'herdr-app')]) {
        try {
            await run(binary, ['check', target]);

            return true;
        } catch (error) {
            const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT';
            if (!missing) throw error;
        }
    }

    return false;
}

export async function applyHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrSyncResult> {
    const run = options.run ?? runCommand;
    const homeDir = resolveHomeDir(options);
    const manifest = await loadHerdrManifest();
    const proposal = await inspectHerdrSync(options);
    if (!proposal.appInstalled) {
        throw new Error(`Herdr Desktop config not found at ${proposal.appHome}. Install Herdr Desktop and open it once.`);
    }

    const conflicts = proposal.items.filter((item) => item.action === 'CONFLICT');
    if (conflicts.length > 0 && !options.force) {
        throw new Error(
            `These Herdr files were changed outside only-one: ${conflicts.map((item) => item.id).join(', ')}. Use --force to back them up and replace them.`,
        );
    }

    const pending = proposal.items.filter((item) => !['KEEP', 'EXTERNAL'].includes(item.action));
    const skipped = proposal.items.filter((item) => !pending.includes(item)).map((item) => item.id);

    if (pending.length === 0) return { skipped, written: [], warnings: [] };

    const warnings: string[] = [];
    const undo: Array<() => Promise<void>> = [];
    const backupDir = createBackupDir(proposal.appHome);
    const stagingDir = await mkdtemp(join(tmpdir(), 'only-one-herdr-'));

    try {
        const sources = new Map<string, string>();

        // Fetch everything first, so a network failure leaves Herdr untouched.
        for (const item of pending) {
            const git = manifest.items.find((entry) => entry.id === item.id)?.git;
            const source = git ? await fetchGitSource(git, stagingDir, run) : join(assetsRoot(), item.id);

            if (git) await adaptGitMod(source, item.target);

            sources.set(item.id, source);
        }

        for (const item of pending) {
            const backup = join(backupDir, item.id);
            const hadTarget = existsSync(item.target);
            if (hadTarget) await moveToBackup(item.target, backup);

            undo.unshift(async () => {
                await rm(item.target, { force: true, recursive: true });

                if (hadTarget) await rename(backup, item.target);
            });
            await mkdir(dirname(item.target), { recursive: true });
            await cp(sources.get(item.id) ?? '', item.target, { recursive: true });
        }

        for (const item of pending) {
            if (!manifest.items.find((entry) => entry.id === item.id)?.check) continue;

            const checked = await runHerdrCheck(item.target, homeDir, run);
            if (!checked) warnings.push(`herdr-app command not found, so ${item.id} was not checked.`);
        }

        await recordInstalledAssetsBatch(
            homeDir,
            pending.map((item) => ({ id: item.id, type: 'herdr' as const, version: item.version, files: [item.target] })),
            true,
        );
    } catch (error) {
        for (const step of undo) {
            // A failed rollback step must not hide the first error (CLI-002).
            await step().catch(() => undefined);
        }

        throw error;
    } finally {
        await rm(stagingDir, { force: true, recursive: true });
    }

    return { skipped, warnings, written: pending.map((item) => item.id), backupDir: existsSync(backupDir) ? backupDir : undefined };
}

/** Moves only the items this CLI recorded into a backup folder. */
export async function removeHerdrSync(options: HerdrSyncOptions = {}): Promise<HerdrSyncResult> {
    const homeDir = resolveHomeDir(options);
    const proposal = await inspectHerdrSync(options);
    const backupDir = createBackupDir(proposal.appHome);
    const owned = proposal.items.filter((item) => item.installedVersion);

    for (const item of owned) {
        if (existsSync(item.target)) await moveToBackup(item.target, join(backupDir, item.id));

        await removeInstalledAsset(homeDir, 'herdr', item.id, true);
    }

    return {
        warnings: [],
        written: owned.map((item) => item.id),
        backupDir: existsSync(backupDir) ? backupDir : undefined,
        skipped: proposal.items.filter((item) => !item.installedVersion).map((item) => item.id),
    };
}
