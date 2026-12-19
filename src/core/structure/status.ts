import { existsSync, readFileSync } from 'node:fs';

import { resolveLegacyBlueprintPath } from './paths.js';

export const STRUCTURE_SECTION_HEADINGS = [
    'Tech Stack & Core Tooling',
    'Structural Skeleton (Directory Tree)',
    'Architectural Paradigms & Module Boundaries',
    'Structural Coding Conventions',
    'Cross-Cutting Concerns Infrastructure',
] as const;

export type StructureBlueprintStatus = {
    path: string;
    exists: boolean;
    legacyExists: boolean;
    missingSections: string[];
    legacyPath?: string;
};

export type ReadBlueprintStatusOptions = {
    output?: string;
    projectDir?: string;
};

export const readBlueprintStatus = (blueprintPath: string, options?: ReadBlueprintStatusOptions): StructureBlueprintStatus => {
    if (!existsSync(blueprintPath)) {
        const legacyPath = options?.projectDir ? resolveLegacyBlueprintPath(options.projectDir, options.output) : undefined;
        const legacyExists = Boolean(legacyPath && existsSync(legacyPath));
        return {
            legacyExists,
            exists: false,
            path: blueprintPath,
            missingSections: [...STRUCTURE_SECTION_HEADINGS],
            legacyPath: legacyExists ? legacyPath : undefined,
        };
    }

    const content = readFileSync(blueprintPath, 'utf-8');
    const missingSections = STRUCTURE_SECTION_HEADINGS.filter((heading) => !content.includes(heading));
    return {
        exists: true,
        missingSections,
        legacyExists: false,
        path: blueprintPath,
    };
};

export const extractGeneratedByVersion = (skillPath: string): string | null => {
    if (!existsSync(skillPath)) {
        return null;
    }

    const content = readFileSync(skillPath, 'utf-8');
    const match = content.match(/generatedBy:\s*"([^"]+)"/);
    return match?.[1] ?? null;
};
