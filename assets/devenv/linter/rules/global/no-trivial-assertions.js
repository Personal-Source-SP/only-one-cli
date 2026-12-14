const TRIVIAL_MATCHERS = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy']);

export const noTrivialAssertionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow vacuous assertions like toBeDefined, toBeTruthy, or toBe(true)' },
        schema: [],
        messages: {
            trivialAssertion: 'Avoid trivial assertion "{{matcher}}". Assert a specific concrete value instead.',
        },
    },
    create(context) {
        return {
            CallExpression(node) {
                if (node.callee.type !== 'MemberExpression' || node.callee.property.type !== 'Identifier') return;
                const name = node.callee.property.name;
                if (TRIVIAL_MATCHERS.has(name)) {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: name } });
                    return;
                }
                if (name === 'toBe' && node.arguments.length === 1 && node.arguments[0].type === 'Literal' && node.arguments[0].value === true) {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'toBe(true)' } });
                    return;
                }
                if (
                    name === 'toBeNull' &&
                    node.callee.object.type === 'MemberExpression' &&
                    node.callee.object.property.type === 'Identifier' &&
                    node.callee.object.property.name === 'not'
                ) {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'not.toBeNull()' } });
                }
            },
        };
    },
};
export default noTrivialAssertionsRule;
