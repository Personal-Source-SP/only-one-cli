export const sampleCustomRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Describe what this rule enforces in one concise sentence.',
        },
        fixable: undefined,
        schema: [],
        messages: {
            violation: 'Describe why this pattern is disallowed and how to fix it.',
        },
    },
    create(context) {
        return {
            // Replace with target AST selector (e.g. CallExpression, ImportDeclaration)
            CallExpression(node) {
                const isViolated = false;

                if (isViolated) {
                    context.report({ node, messageId: 'violation' });
                }
            },
        };
    },
};

export default sampleCustomRule;
