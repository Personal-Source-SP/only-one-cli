import type { PackageManifest } from '@assets/types.js';

import type { ProgramDeps } from '@/cli/deps.js';
import { isPackageInstalled } from '@/core/combo/index.js';
import { searchableMultiSelect } from '@/prompts/searchable-multi-select.js';

export interface SelectPackagesResult {
    overwriteList: string[];
    selectedPackageIds: string[];
}

export const selectPackagesStep = async (
    deps: ProgramDeps,
    projectDir: string,
    namesArg: string | undefined,
    availablePackages: PackageManifest[],
): Promise<SelectPackagesResult> => {
    const packageStatuses = await Promise.all(
        availablePackages.map(async (pkg) => {
            if (pkg.installer.kind !== 'npm') return { pkg, installed: false };

            const scope = pkg.installer.scope ?? 'global';
            const installed = await isPackageInstalled(pkg.installer.packageName, scope, projectDir);
            return { pkg, installed };
        }),
    );

    let selectedPackageIds: string[] = [];

    if (namesArg) {
        const inputNames = namesArg
            .split(',')
            .map((n) => n.trim())
            .filter(Boolean);

        for (const name of inputNames) {
            const found = availablePackages.find(
                (pkg) => pkg.id === name || (pkg.installer.kind === 'npm' && pkg.installer.packageName === name),
            );
            if (!found) {
                throw new Error(`Package '${name}' not found in assets/packages.`);
            }

            selectedPackageIds.push(found.id);
        }
    } else {
        const choices = packageStatuses.map(({ pkg, installed }) => ({
            value: pkg.id,
            checked: !installed,
            name: pkg.description ? `${pkg.id} — ${pkg.description}` : pkg.id,
        }));

        const checkbox = deps.prompts?.checkbox ?? searchableMultiSelect;
        selectedPackageIds = await checkbox({
            choices,
            message: 'Select packages to install:',
        });
    }

    const installedSelected = packageStatuses.filter((s) => selectedPackageIds.includes(s.pkg.id) && s.installed);
    let overwriteList: string[] = [];

    if (installedSelected.length > 0 && deps.prompts?.checkbox) {
        overwriteList = await deps.prompts.checkbox({
            choices: installedSelected.map((s) => ({
                name: s.pkg.id,
                checked: false,
                value: s.pkg.id,
            })),
            message: 'The following packages are already installed. Select which ones you want to overwrite/reinstall:',
        });
    } else if (installedSelected.length > 0) {
        const confirmFn = deps.prompts?.confirm;
        if (confirmFn) {
            for (const s of installedSelected) {
                const proceed = await confirmFn({
                    default: false,
                    message: `Package '${s.pkg.id}' is already installed. Reinstall/overwrite?`,
                });
                if (proceed) {
                    overwriteList.push(s.pkg.id);
                }
            }
        } else {
            overwriteList = installedSelected.map((s) => s.pkg.id);
        }
    }

    return {
        overwriteList,
        selectedPackageIds,
    };
};
