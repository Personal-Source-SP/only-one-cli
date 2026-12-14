import path from 'node:path';

const toPosix = (value) => value.replace(/\\/g, '/');

const getScopeRoot = (relFromSrc) => {
    const parts = relFromSrc.split('/');
    if (parts[0] === 'modules' && parts.length >= 2) {
        return `modules/${parts[1]}`;
    }
    return parts.length === 1 ? '__root__' : parts[0];
};

const buildRelativeImport = (fromFileRel, targetRel) => {
    const rel = toPosix(path.posix.relative(path.posix.dirname(fromFileRel), targetRel));
    return rel.startsWith('.') ? rel : `./${rel}`;
};

export const architecturalBoundariesRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Enforce architectural boundaries between layers and modules',
            category: 'Architecture',
        },
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: {
                    allowTypeImports: { type: 'boolean' },
                    enforceAliasBoundary: { type: 'boolean' },
                    aliasPrefix: { type: 'string' },
                    srcDir: { type: 'string' },
                    boundaries: {
                        type: 'array',
                        items: {
                            type: 'object',
                            properties: {
                                layer: { type: 'string' },
                                cannotImportFrom: { type: 'array', items: { type: 'string' } },
                            },
                            required: ['layer', 'cannotImportFrom'],
                            additionalProperties: false,
                        },
                    },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbiddenCrossImport: 'Forbidden cross-layer import from "{{source}}" into "{{target}}".',
            requireAliasForExternal: 'Use alias "{{expected}}" for cross-module imports.',
            requireRelativeForInternal: 'Use relative path "{{expected}}" for intra-module imports.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const allowTypeImports = opts.allowTypeImports === true;
        const enforceAliasBoundary = opts.enforceAliasBoundary === true;
        const aliasPrefix = opts.aliasPrefix || '@/';
        const srcRoot = path.resolve(process.cwd(), opts.srcDir || 'src');
        const rawFilename = context.filename || context.getFilename?.() || '';
        const filename = toPosix(rawFilename);
        const boundaries =
            Array.isArray(opts.boundaries) && opts.boundaries.length > 0
                ? opts.boundaries
                : [{ layer: '/domain/', cannotImportFrom: ['/infra/', '/controllers/'] }];

        const checkAliasBoundary = (sourceNode) => {
            if (!enforceAliasBoundary || !sourceNode || typeof sourceNode.value !== 'string') return;
            const absFile = path.resolve(rawFilename);
            const fileRel = toPosix(path.relative(srcRoot, absFile));
            if (!fileRel || fileRel.startsWith('..')) return;
            const fileScope = getScopeRoot(fileRel);
            const spec = sourceNode.value;

            if (spec.startsWith('.')) {
                const targetRel = toPosix(path.relative(srcRoot, path.resolve(path.dirname(absFile), spec)));
                if (!targetRel || targetRel.startsWith('..')) return;
                if (getScopeRoot(targetRel) !== fileScope) {
                    const expected = `${aliasPrefix}${targetRel}`;
                    context.report({
                        node: sourceNode,
                        messageId: 'requireAliasForExternal',
                        data: { expected },
                        fix: (fixer) => fixer.replaceText(sourceNode, `'${expected}'`),
                    });
                }
            } else if (spec.startsWith(aliasPrefix)) {
                const targetRel = spec.slice(aliasPrefix.length);
                if (fileScope !== '__root__' && getScopeRoot(targetRel) === fileScope) {
                    const expected = buildRelativeImport(fileRel, targetRel);
                    context.report({
                        node: sourceNode,
                        messageId: 'requireRelativeForInternal',
                        data: { expected },
                        fix: (fixer) => fixer.replaceText(sourceNode, `'${expected}'`),
                    });
                }
            }
        };

        return {
            ImportDeclaration(node) {
                if (allowTypeImports && node.importKind === 'type') return;
                const source = node.source?.value;
                if (typeof source === 'string') {
                    for (const rule of boundaries) {
                        if (filename.includes(rule.layer) && rule.cannotImportFrom.some((bad) => source.includes(bad))) {
                            context.report({
                                node,
                                messageId: 'forbiddenCrossImport',
                                data: { source, target: filename },
                            });
                            return;
                        }
                    }
                }
                checkAliasBoundary(node.source);
            },
            ExportNamedDeclaration(node) {
                checkAliasBoundary(node.source);
            },
            ExportAllDeclaration(node) {
                checkAliasBoundary(node.source);
            },
        };
    },
};
export default architecturalBoundariesRule;
