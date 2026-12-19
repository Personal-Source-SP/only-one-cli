import { basename, relative } from 'node:path';

import { resolveStructureBlueprintPath, resolveStructureStructuralsDir, type StructurePathIdentity } from './paths.js';

export {
    buildStructureFilename,
    LEGACY_STRUCTURAL_BLUEPRINT_FILENAME,
    resolveLegacyBlueprintPath,
    resolveStructureBlueprintPath,
    resolveStructurePathIdentity,
    STRUCTURAL_FILENAME_SUFFIX,
    STRUCTURALS_DIR,
    StructurePathResolutionError,
} from './paths.js';

export const resolveStructureBlueprintRelative = (projectDir: string, blueprintPath: string): string => relative(projectDir, blueprintPath);

export const resolveStructureOutputDirLabel = (projectDir: string, output?: string): string =>
    relative(projectDir, resolveStructureStructuralsDir(projectDir, output));

export const resolveBlueprintBasename = (blueprintPath: string): string => basename(blueprintPath);

export type ResolveStructureBlueprintOptions = {
    output?: string;
    project?: string;
    organization?: string;
};

export const resolveStructureBlueprintFromIdentity = (projectDir: string, identity: StructurePathIdentity, output?: string): string =>
    resolveStructureBlueprintPath(projectDir, {
        output,
        project: identity.source,
        organization: identity.organization,
    });
