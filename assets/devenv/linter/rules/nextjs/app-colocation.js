import fs from 'node:fs';
import path from 'node:path';

const NEXT_FILES = new Set(
    'page layout loading error global-error not-found forbidden unauthorized template default route icon apple-icon opengraph-image sitemap robots manifest'.split(
        ' ',
    ),
);
const EXTENSIONS = ['.ts', '.tsx'];

const nameOf = (file) => path.basename(file).replace(/\.(d\.)?tsx?$/, '');
const has = (dir, names) => names.some((name) => EXTENSIONS.some((ext) => fs.existsSync(path.join(dir, name + ext))));

export const appColocationRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Next route folders hold route files; everything else sits in a folder with index.ts',
        },
        schema: [],
        messages: {
            looseFile: 'Move this file into a sub-folder (components/, hooks/, types/...) of the route.',
            missingIndex: 'This folder needs an index.ts that exports it.',
            deepImport: 'Import from the folder ("{{folder}}"), not from a file inside it.',
        },
    },
    create(context) {
        const cwd = context.cwd || process.cwd();
        const appDir = path.join(cwd, 'src', 'app') + path.sep;
        const file = context.filename || context.getFilename?.() || '';
        if (!file.startsWith(appDir)) return {};

        const dir = path.dirname(file);
        const name = nameOf(file);

        const checkImport = (node) => {
            const request = node.source?.value;
            if (!request) return;

            let base;
            if (request.startsWith('.')) base = path.resolve(dir, request);
            else if (request.startsWith('@/')) base = path.join(cwd, 'src', request.slice(2));
            else return;

            const target = EXTENSIONS.map((ext) => base + ext).find((item) => fs.existsSync(item));
            if (!target || !target.startsWith(appDir) || path.dirname(target) === dir) return;
            if (nameOf(target) === 'index' || NEXT_FILES.has(nameOf(target))) return;

            context.report({
                node: node.source,
                messageId: 'deepImport',
                data: { folder: path.posix.dirname(request) },
            });
        };

        return {
            Program(node) {
                if (name === 'index' || NEXT_FILES.has(name)) return;
                if (has(dir, ['page', 'layout', 'route'])) {
                    context.report({ node, messageId: 'looseFile' });
                } else if (!has(dir, ['index'])) {
                    context.report({ node, messageId: 'missingIndex' });
                }
            },
            ImportDeclaration: checkImport,
            ExportNamedDeclaration: checkImport,
            ExportAllDeclaration: checkImport,
        };
    },
};

export default appColocationRule;
