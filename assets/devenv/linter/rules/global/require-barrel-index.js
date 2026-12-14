import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_INCLUDE_DIRS = [
    'enums', 'enum', 'interfaces', 'dto', 'dtos', 'requests', 'responses',
    'constants', 'constant', 'entities', 'helpers', 'types',
];
const DEFAULT_EXCLUDE_DIRS = [
    'controllers', 'services', 'gateways', 'listeners', 'processors',
    'guards', 'interceptors', 'filters', 'pipes', 'profiles',
    'migrations', 'database', '_tests', 'drivers',
];

export const requireBarrelIndexRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Require index.ts barrel files in definition directories' },
        schema: [
            {
                type: 'object',
                properties: {
                    includeDirs: { type: 'array', items: { type: 'string' } },
                    excludeDirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
        },
    },
    create(context) {
        const filename = context.filename || context.getFilename?.() || '';
        if (!filename || filename === '<input>' || path.basename(filename) === 'index.ts') return {};

        const opts = context.options?.[0] ?? {};
        const includeDirs = new Set(opts.includeDirs || DEFAULT_INCLUDE_DIRS);
        const excludeDirs = new Set(opts.excludeDirs || DEFAULT_EXCLUDE_DIRS);
        const dirPath = path.dirname(filename);
        const dirName = path.basename(dirPath);
        const isConstantsSubdir = path.basename(path.dirname(dirPath)) === 'constants';

        if (excludeDirs.has(dirName) || (!includeDirs.has(dirName) && !isConstantsSubdir)) return {};
        if (fs.existsSync(path.join(dirPath, 'index.ts'))) return {};

        return {
            Program(node) {
                context.report({ node, messageId: 'missingBarrelIndex', data: { dirName } });
            },
        };
    },
};
export default requireBarrelIndexRule;
