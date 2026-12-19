import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

import { loadConfig } from '@/core/config/index.js';
import { ensureIndexOutputDir, resolveIndexOutputDir } from '@/core/prebuilt/index-output.js';

import { resolveStructureBlueprintPath, resolveStructureBlueprintRelative, resolveStructureOutputDirLabel } from './blueprint.js';
import { isExplicitBlueprintFileOutput } from './paths.js';

export type StructureScaffoldResult = {
    created: boolean;
    outputDir: string;
    blueprintPath: string;
    relativeOutputDir: string;
    relativeBlueprintPath: string;
    usesDefaultOrganization: boolean;
};

export const scaffoldStructureOutput = async (projectDir: string, output?: string): Promise<StructureScaffoldResult> => {
    const config = await loadConfig(projectDir);
    const outputDir =
        output && isExplicitBlueprintFileOutput(output)
            ? resolveIndexOutputDir(projectDir, dirname(output))
            : resolveIndexOutputDir(projectDir, output);
    const blueprintPath = resolveStructureBlueprintPath(projectDir, {
        output,
        project: config.project,
        organization: config.organization,
    });
    const existed = existsSync(outputDir);

    await ensureIndexOutputDir(outputDir);
    await mkdir(dirname(blueprintPath), { recursive: true });

    return {
        outputDir,
        blueprintPath,
        created: !existed,
        usesDefaultOrganization: !config.organization?.trim(),
        relativeOutputDir: resolveStructureOutputDirLabel(projectDir, output),
        relativeBlueprintPath: resolveStructureBlueprintRelative(projectDir, blueprintPath),
    };
};
