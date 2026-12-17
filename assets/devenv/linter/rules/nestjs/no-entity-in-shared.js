const FORBIDDEN_SHARED_IMPORTS = /([/\\]modules[/\\]|app\.module)/;
const ALLOWED_SHARED_IMPORTS = /[/\\]modules[/\\](?:[^/\\]+[/\\])+constants(?:[/\\]|$)/;

export const noEntityInSharedRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow importing feature modules or InjectRepository inside shared/' },
        schema: [],
        messages: {
            noEntityInShared: 'Shared modules must not depend on feature modules, app.module, or InjectRepository.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.includes('/shared/')) return {};
        return {
            ImportDeclaration(node) {
                const source = node.source.value;
                if (FORBIDDEN_SHARED_IMPORTS.test(source) && !ALLOWED_SHARED_IMPORTS.test(source)) {
                    context.report({ node, messageId: 'noEntityInShared' });
                }
            },
            Decorator(node) {
                if (node.expression.type === 'CallExpression' && node.expression.callee.name === 'InjectRepository') {
                    context.report({ node, messageId: 'noEntityInShared' });
                }
            },
        };
    },
};
export default noEntityInSharedRule;
