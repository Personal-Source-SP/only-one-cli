import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'common',
    'constant',
    'database',
    'decorators',
    'exceptions',
    'filters',
    'guards',
    'interceptors',
    'interfaces',
    'migrations',
    'modules',
    'shared',
    'types',
]);
const DEFAULT_MODULE_SUBDIRS = ['constants', 'controllers', 'dtos', 'entities', 'enums', 'helpers', 'interfaces', 'services'];
const DEFAULT_CONSTANTS_SUBDIRS = ['errors', 'pagination', 'common'];
const BARREL_DIRS = new Set(['enums', 'interfaces', 'dtos', 'requests', 'responses', 'constants', 'entities', 'helpers', 'types']);

export const nestjsStructureRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Enforce NestJS Strict Blueprint src/ layout, 8 module subfolders, root *.profile.ts, constants/ structure, and barrel index.ts',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    requireBarrelIndex: { type: 'boolean' },
                    extraModuleDirs: { type: 'array', items: { type: 'string' } },
                    allowedConstantsSubdirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            invalidSrcDir: 'Directory "src/{{dir}}" is outside the NestJS Strict Blueprint allowlist.',
            invalidModuleSubdir: 'Module subfolder "{{subDir}}" is outside the allowed blueprint (place *.profile.ts at module root).',
            requireConstantsSubfolder: 'Place constant files inside an allowed subfolder instead of constants/ root.',
            invalidConstantsSubfolder: 'Invalid constants/ subfolder "{{subDir}}".',
            requireErrorsSubfolder: 'Error definition file "{{fileName}}" must live in constants/errors/.',
            requirePaginationSubfolder: 'Pagination file "{{fileName}}" must live in constants/pagination/.',
            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename || filename === '<input>') return {};
        const opts = context.options?.[0] ?? {};
        const reports = [];

        const srcMatch = filename.match(/\/src\/([^/]+)\//);
        if (srcMatch && !ALLOWED_SRC_DIRS.has(srcMatch[1])) {
            reports.push({ messageId: 'invalidSrcDir', data: { dir: srcMatch[1] } });
        }

        const modIdx = filename.indexOf('/src/modules/');
        if (modIdx !== -1) {
            const rel = filename.slice(modIdx + '/src/modules/'.length).split('/');
            if (rel.length >= 3) {
                const allowedMod = new Set([...DEFAULT_MODULE_SUBDIRS, ...(opts.extraModuleDirs || [])]);
                if (!allowedMod.has(rel[1])) {
                    reports.push({ messageId: 'invalidModuleSubdir', data: { subDir: rel[1] } });
                }
            }
            if (!/(\.spec|\.test)\.ts$/.test(filename) && !filename.includes('/_tests/')) {
                const constMatch = filename.slice(modIdx).match(/\/constants\/(.+)$/);
                if (constMatch && constMatch[1] !== 'index.ts') {
                    const segs = constMatch[1].split('/');
                    const baseName = path.basename(filename);
                    const allowedConst = new Set(opts.allowedConstantsSubdirs || DEFAULT_CONSTANTS_SUBDIRS);
                    if (segs.length === 1) reports.push({ messageId: 'requireConstantsSubfolder', data: {} });
                    else if (!allowedConst.has(segs[0]))
                        reports.push({ messageId: 'invalidConstantsSubfolder', data: { subDir: segs[0] } });
                    else if (/(-error|\.error)\.ts$/.test(baseName) && segs[0] !== 'errors')
                        reports.push({ messageId: 'requireErrorsSubfolder', data: { fileName: baseName } });
                    else if (/(pagination|paging)/i.test(baseName) && segs[0] !== 'pagination')
                        reports.push({ messageId: 'requirePaginationSubfolder', data: { fileName: baseName } });
                }
            }
        }

        if (opts.requireBarrelIndex !== false && path.basename(filename) !== 'index.ts') {
            const dirPath = path.dirname(filename);
            const dirName = path.basename(dirPath);
            const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';
            if ((BARREL_DIRS.has(dirName) || isConstantsSubdir) && !fs.existsSync(path.join(dirPath, 'index.ts'))) {
                reports.push({ messageId: 'missingBarrelIndex', data: { dirName } });
            }
        }
        if (reports.length === 0) return {};

        return {
            Program(node) {
                for (const item of reports) context.report({ node, ...item });
            },
        };
    },
};
export default nestjsStructureRule;
