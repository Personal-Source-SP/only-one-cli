const FORBIDDEN_PROFILE_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:repositories|services)(?:[/\\]|$))/;
const FORBIDDEN_PROFILE_SPECIFIERS = new Set(['Repository', 'EntityManager', 'EntityRepository', 'InjectRepository']);

export const profileConventionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce AutoMapper profile conventions: extend AutomapperProfile and disallow ORM/repository imports' },
        schema: [],
        messages: {
            mustExtendAutomapperProfile: 'Class "{{name}}" in *.profile.ts must extend AutomapperProfile.',
            noDbInProfile: 'AutoMapper profiles must not import ORM, repositories, or services directly.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.profile.ts')) return {};
        return {
            ImportDeclaration(node) {
                const source = node.source?.value || '';
                if (FORBIDDEN_PROFILE_IMPORTS.test(source)) {
                    context.report({ node, messageId: 'noDbInProfile' });
                    return;
                }
                for (const spec of node.specifiers) {
                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_PROFILE_SPECIFIERS.has(spec.imported?.name)) {
                        context.report({ node: spec, messageId: 'noDbInProfile' });
                    }
                }
            },
            ClassDeclaration(node) {
                if (node.superClass?.name !== 'AutomapperProfile') {
                    context.report({ node, messageId: 'mustExtendAutomapperProfile', data: { name: node.id?.name || 'Profile' } });
                }
            },
        };
    },
};

export default profileConventionsRule;
