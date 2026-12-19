const TRIVIAL_MATCHERS = new Set(['toBeDefined', 'toBeTruthy', 'toBeFalsy', 'toBeUndefined']);

export const noTrivialAssertionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow trivial test assertions like toBeDefined/toBeTruthy/toBe(true)' },
        schema: [],
        messages: {
            trivialAssertion: 'Avoid trivial assertion "{{matcher}}". Assert concrete domain values instead.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!/\.(test|spec)\.[jt]sx?$/.test(filename)) return {};

        return {
            CallExpression(node) {
                if (node.callee?.type !== 'MemberExpression' || node.callee.property?.type !== 'Identifier') return;
                const matcher = node.callee.property.name;
                if (TRIVIAL_MATCHERS.has(matcher)) {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher } });
                    return;
                }
                if (matcher === 'toBe' && node.arguments.length === 1 && node.arguments[0].type === 'Literal' && typeof node.arguments[0].value === 'boolean') {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: `toBe(${String(node.arguments[0].value)})` } });
                    return;
                }
                if (matcher === 'toBeNull' && node.callee.object?.type === 'MemberExpression' && node.callee.object.property?.name === 'not') {
                    context.report({ node, messageId: 'trivialAssertion', data: { matcher: 'not.toBeNull' } });
                }
            },
        };
    },
};

export default noTrivialAssertionsRule;
