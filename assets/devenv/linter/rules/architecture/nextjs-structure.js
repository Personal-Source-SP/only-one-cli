import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'app',
    'components',
    'config',
    'constants',
    'contexts',
    'enums',
    'hooks',
    'interfaces',
    'providers',
    'services',
    'stores',
    'styles',
    'types',
    'utils',
]);
const SUBDIR_ALLOWLIST = {
    utils: new Set(['api', 'auth', 'data', 'form', 'format', 'logger', 'navigation', 'notification', 'server', 'theme']),
    hooks: new Set(['api', 'common']),
    providers: new Set(['app', 'refine']),
    contexts: new Set(['main']),
};
const BARREL_DIRS = new Set(['enums', 'interfaces', 'constants', 'types', 'hooks', 'utils', 'services', 'stores']);

export const nextjsStructureRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Enforce Next.js Strict Blueprint 14-folder src/ layout (cii-tms-fe), forbid src/pages/, validate utils/hooks/providers/contexts subfolders, and require barrel index.ts',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    requireBarrelIndex: { type: 'boolean' },
                    extraSrcDirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbidPagesRouter: 'Pages Router (src/pages/) is forbidden. Use App Router (src/app/).',
            invalidSrcDir: 'Directory "src/{{dir}}" is outside the Next.js Strict Blueprint allowlist.',
            invalidCategorySubdir: 'Subfolder "src/{{parent}}/{{sub}}" is outside the allowed allowlist.',
            missingBarrelIndex: 'Directory "{{dirName}}" must contain an index.ts barrel file.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename || filename === '<input>') return {};
        const opts = context.options?.[0] ?? {};
        const reports = [];

        const srcIdx = filename.indexOf('/src/');
        if (srcIdx !== -1) {
            const segs = filename.slice(srcIdx + '/src/'.length).split('/');
            if (segs.length >= 2) {
                const topDir = segs[0];
                if (topDir === 'pages') {
                    reports.push({ messageId: 'forbidPagesRouter', data: {} });
                } else {
                    const allowed = new Set([...ALLOWED_SRC_DIRS, ...(opts.extraSrcDirs || [])]);
                    if (!allowed.has(topDir)) reports.push({ messageId: 'invalidSrcDir', data: { dir: topDir } });
                    const subAllow = SUBDIR_ALLOWLIST[topDir];
                    if (subAllow && segs.length >= 3 && !subAllow.has(segs[1])) {
                        reports.push({ messageId: 'invalidCategorySubdir', data: { parent: topDir, sub: segs[1] } });
                    }
                }
            }
        }
        if (opts.requireBarrelIndex !== false && path.basename(filename) !== 'index.ts' && !filename.includes('/src/app/')) {
            const dirPath = path.dirname(filename);
            const dirName = path.basename(dirPath);
            if (BARREL_DIRS.has(dirName) && !fs.existsSync(path.join(dirPath, 'index.ts'))) {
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
export default nextjsStructureRule;
