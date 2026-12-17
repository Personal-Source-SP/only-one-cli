import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_SERVER_BARREL = '@utils/server';
const DEFAULT_ENTRY_POINTS = ['^@(utils\\/server|components\\/module\\/[^/]+|styles\\/[^/]+\\.css)$'];
const DEFAULT_SERVER_FILE =
    '^((proxy|instrumentation)\\.ts|utils\\/server\\/.+|app\\/(.*\\/)?(page|layout|route|default|template)\\.tsx?)$';

const toPosix = (value) => value.split(path.sep).join('/');

export const barrelImportsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Shared folders are imported by their alias, through their index' },
        schema: [
            {
                type: 'object',
                properties: {
                    serverBarrel: { type: 'string' },
                    entryPoints: { type: 'array', items: { type: 'string' } },
                    exceptions: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                file: { type: 'string' },
                                request: { type: 'string' },
                            },
                            required: ['file', 'request'],
                            additionalProperties: false,
                        },
                    },
                    serverFilePattern: { type: 'string' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            useAlias: 'Import from "@{{folder}}", not "{{request}}".',
            deepImport: 'Import from "@{{folder}}", do not import internal file ("{{request}}").',
            serverOnly: '"@utils/server" accesses server-only APIs and can only be imported in server files.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const serverBarrel = opts.serverBarrel ?? DEFAULT_SERVER_BARREL;
        const entryPoints = (opts.entryPoints ?? DEFAULT_ENTRY_POINTS).map((p) => new RegExp(p));
        const exceptions = (opts.exceptions ?? []).map((item) => ({
            file: new RegExp(item.file),
            request: new RegExp(item.request),
        }));
        const serverFileRegex = new RegExp(opts.serverFilePattern ?? DEFAULT_SERVER_FILE);

        const cwd = context.cwd || process.cwd();
        const src = path.join(cwd, 'src');
        const filename = context.filename || context.getFilename?.() || '';
        const file = toPosix(path.relative(src, filename));
        if (file.startsWith('..')) return {};

        const isShared = (folder) => folder !== 'app' && folder !== '..' && fs.existsSync(path.join(src, folder));
        let isClient = false;

        const check = (node, request) => {
            if (typeof request !== 'string') return;
            const report = (messageId, folder) => context.report({ node, messageId, data: { folder, request } });

            if (request === serverBarrel && (isClient || !serverFileRegex.test(file))) {
                report('serverOnly');
                return;
            }

            if (request.startsWith('.')) {
                const target = path.resolve(path.dirname(filename), request);
                const [folder] = toPosix(path.relative(src, target)).split('/');
                if (isShared(folder) && !file.startsWith(`${folder}/`)) report('useAlias', folder);
                return;
            }

            const [, slash, folder, rest] = request.match(/^@(\/?)([^/]+)(\/.*)?$/) ?? [];
            if (!folder || !isShared(folder)) return;

            if (slash) {
                report('useAlias', folder);
            } else if (
                rest &&
                !entryPoints.some((re) => re.test(request)) &&
                !exceptions.some((item) => item.file.test(file) && item.request.test(request))
            ) {
                report('deepImport', folder);
            }
        };
        const checkSource = (node) => check(node, node.source?.value);

        return {
            Program(node) {
                isClient = node.body[0]?.expression?.value === 'use client';
            },
            ImportDeclaration: checkSource,
            ExportNamedDeclaration: checkSource,
            ExportAllDeclaration: checkSource,
            ImportExpression: checkSource,
            TSImportType(node) {
                check(node, node.source?.value ?? node.argument?.literal?.value);
            },
        };
    },
};

export default barrelImportsRule;
