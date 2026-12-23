import type { ProgramDeps } from '@/cli/deps.js';
import { applyHerdrSync, inspectHerdrSync, removeHerdrSync } from '@/core/herdr/sync.js';

export interface HerdrSetupOptions {
    yes?: boolean;
    json?: boolean;
    force?: boolean;
    dryRun?: boolean;
    herdr?: string | boolean;
}

const LAYOUT_HINT = 'Open the layout: herdr-app do layout.switch \'{"name":"only-one"}\'';

export async function runHerdrSetup(deps: ProgramDeps, options: HerdrSetupOptions): Promise<void> {
    const action = typeof options.herdr === 'string' ? options.herdr : 'install';
    if (!['install', 'remove'].includes(action)) {
        throw new Error(`Unknown --herdr action '${action}'. Use install or remove.`);
    }

    const proposal = await inspectHerdrSync();

    if (options.json && options.dryRun) {
        deps.stdout(JSON.stringify({ action, dryRun: true, mode: 'herdr', ...proposal }, null, 2));

        return;
    }

    if (!options.json) {
        deps.stdout(`Herdr ${action} in ${proposal.appHome} (tested with Herdr ${proposal.testedAppVersion})`);

        for (const item of proposal.items) {
            const step = action === 'remove' ? (item.installedVersion ? 'REMOVE' : 'SKIP') : item.action;
            deps.stdout(`  ${step.padEnd(8)} ${item.id}@${item.version} (${item.source})`);
        }
    }

    if (options.dryRun) return;

    if (!options.yes) {
        if (options.json || !deps.prompts) throw new Error('Review with --dry-run, then run again with --yes.');

        const approved = await deps.prompts.confirm({ default: false, message: `Apply this Herdr ${action}?` });
        if (!approved) {
            deps.stdout('Cancelled. Nothing changed.');

            return;
        }
    }

    const result = action === 'remove' ? await removeHerdrSync() : await applyHerdrSync({ force: options.force });

    if (options.json) {
        deps.stdout(JSON.stringify({ action, ok: true, mode: 'herdr', ...result }, null, 2));

        return;
    }

    deps.stdout(`Done: ${result.written.join(', ') || 'nothing to change'}`);

    if (result.backupDir) deps.stdout(`Previous files: ${result.backupDir}`);

    for (const warning of result.warnings) {
        deps.stdout(`Warning: ${warning}`);
    }

    if (action === 'install') deps.stdout(LAYOUT_HINT);
}
