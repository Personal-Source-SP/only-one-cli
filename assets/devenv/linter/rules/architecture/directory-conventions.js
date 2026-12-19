import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_ALLOWED_SUBDIRS = ['errors', 'pagination', 'common'];
const DEFAULT_DOMAIN_CONFIG_PATTERN = '^[a-z0-9-]+-config$';
const DEFAULT_INCLUDE_DIRS = [
    'enums', 'enum', 'interfaces', 'dto', 'dtos', 'requests', 'responses',
    'constants', 'constant', 'entities', 'helpers', 'types',
];
const DEFAULT_EXCLUDE_DIRS = [
    'controllers', 'services', 'gateways', 'listeners', 'processors',
    'guards', 'interceptors', 'filters', 'pipes', 'profiles',
    'migrations', 'database', '_tests', 'drivers',
];

export const directoryConventionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce module constants/ structure and barrel index.ts files' },
        schema: [
            {
                type: 'object',
                properties: {
                    constantsStructure: { type: 'boolean' },
                    requireBarrelIndex: { type: 'boolean' },
                    allowedSubdirs: { type: 'array', items: { type: 'string' } },
                    domainConfigPattern: { type: 'string' },
                    moduleMarker: { type: 'string' },
                    includeDirs: { type: 'array', items: { type: 'string' } },
                    excludeDirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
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
        const checkConstants = opts.constantsStructure !== false;
        const checkBarrel = opts.requireBarrelIndex !== false;
        const reports = [];

        if (checkConstants && !/(\.spec|\.test)\.ts$/.test(filename) && !filename.includes('/_tests/')) {
            const allowed = new Set(opts.allowedSubdirs || DEFAULT_ALLOWED_SUBDIRS);
            const configRegex = new RegExp(opts.domainConfigPattern || DEFAULT_DOMAIN_CONFIG_PATTERN);
            const marker = opts.moduleMarker || '/src/modules/';
            const markerIdx = filename.indexOf(marker);
            if (markerIdx !== -1) {
                const match = filename.slice(markerIdx).match(/\/constants\/(.+)$/);
                if (match && match[1] !== 'index.ts') {
                    const segments = match[1].split('/');
                    const baseName = path.basename(filename);
                    if (segments.length === 1) {
                        reports.push({ messageId: 'requireConstantsSubfolder', data: {} });
                    } else {
                        const subDir = segments[0];
                        if (!allowed.has(subDir) && !configRegex.test(subDir)) {
                            reports.push({ messageId: 'invalidConstantsSubfolder', data: { subDir } });
                        } else if (/(-error|\.error)\.ts$/.test(baseName) && subDir !== 'errors') {
                            reports.push({ messageId: 'requireErrorsSubfolder', data: { fileName: baseName } });
                        } else if (/(pagination|paging)/i.test(baseName) && subDir !== 'pagination') {
                            reports.push({ messageId: 'requirePaginationSubfolder', data: { fileName: baseName } });
                        }
                    }
                }
            }
        }

        if (checkBarrel && path.basename(filename) !== 'index.ts') {
            const includeDirs = new Set(opts.includeDirs || DEFAULT_INCLUDE_DIRS);
            const excludeDirs = new Set(opts.excludeDirs || DEFAULT_EXCLUDE_DIRS);
            const dirPath = path.dirname(filename);
            const dirName = path.basename(dirPath);
            const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';
            if (!excludeDirs.has(dirName) && (includeDirs.has(dirName) || isConstantsSubdir)) {
                if (!fs.existsSync(path.join(dirPath, 'index.ts'))) {
                    reports.push({ messageId: 'missingBarrelIndex', data: { dirName } });
                }
            }
        }

        if (reports.length === 0) return {};
        return {
            Program(node) {
                for (const item of reports) {
                    context.report({ node, messageId: item.messageId, data: item.data });
                }
            },
        };
    },
};
export default directoryConventionsRule;
