const FORBIDDEN_DB_SPECIFIERS = new Set(['EntityManager', 'EntityRepository', 'InjectRepository', 'Repository']);
const FORBIDDEN_DB_SOURCES = /(@mikro-orm\/|typeorm|[/\\]entities(?:[/\\]|$))/;

export const noDbInControllerRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow direct ORM or database imports in NestJS controllers' },
        schema: [],
        messages: {
            noDbInController: 'Controllers must not import ORM/database modules directly. Delegate to a Service.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        return {
            ImportDeclaration(node) {
                if (FORBIDDEN_DB_SOURCES.test(node.source.value)) {
                    context.report({ node, messageId: 'noDbInController' });
                    return;
                }
                for (const spec of node.specifiers) {
                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_DB_SPECIFIERS.has(spec.imported.name)) {
                        context.report({ node: spec, messageId: 'noDbInController' });
                    }
                }
            },
        };
    },
};
export default noDbInControllerRule;
