import { PACKAGES } from '@assets/packages/index.js';
import type { PackageManifest } from '@assets/types.js';

import { isPackageInstalled } from '../combo/index.js';
import type { ItemOrigin, PlannedItem } from '../init/plan-types.js';

export interface PlanPackageOptions {
    projectDir: string;
    selectedPackageIds: string[];
    reason?: string;
    origin?: ItemOrigin;
    packageManifests?: PackageManifest[];
}

export async function planPackages(options: PlanPackageOptions): Promise<PlannedItem[]> {
    const { projectDir, selectedPackageIds, origin = 'selected', reason, packageManifests = PACKAGES } = options;
    const items: PlannedItem[] = [];

    for (const pkgId of selectedPackageIds) {
        const manifest = packageManifests.find((m) => m.id === pkgId);
        if (!manifest) continue;

        const installed =
            manifest.installer.kind === 'npm'
                ? await isPackageInstalled(manifest.installer.packageName, manifest.installer.scope ?? 'global', projectDir)
                : false;
        items.push({
            origin,
            reason,
            name: manifest.id,
            meta: { manifest },
            category: 'package',
            key: `package:${manifest.id}`,
            state: installed ? 'existing' : 'new',
        });
    }

    return items;
}
