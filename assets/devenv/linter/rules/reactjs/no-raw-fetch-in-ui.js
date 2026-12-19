export const noRawFetchInUiRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow raw fetch() or axios calls directly inside UI .tsx components' },
        schema: [],
        messages: {
            noRawFetchInUi: 'Do not call raw fetch/axios inside UI components. Use a dedicated data hook or service.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.tsx') || /[/\\](hooks|services)[/\\]/.test(filename)) return {};
        return {
            ImportDeclaration(node) {
                if (node.source.value === 'axios') {
                    context.report({ node, messageId: 'noRawFetchInUi' });
                }
            },
            CallExpression(node) {
                if (node.callee.type === 'Identifier' && node.callee.name === 'fetch') {
                    context.report({ node, messageId: 'noRawFetchInUi' });
                } else if (
                    node.callee.type === 'MemberExpression' &&
                    node.callee.object.type === 'Identifier' &&
                    node.callee.object.name === 'axios'
                ) {
                    context.report({ node, messageId: 'noRawFetchInUi' });
                }
            },
        };
    },
};
export default noRawFetchInUiRule;
