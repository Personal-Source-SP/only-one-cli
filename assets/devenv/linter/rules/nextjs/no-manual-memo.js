const NAMES = new Set(['useMemo', 'useCallback']);

export const noManualMemoRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow manual useMemo and useCallback when React Compiler is enabled' },
        schema: [],
        messages: {
            banned: 'Do not use {{name}}. React Compiler handles memoization automatically.',
        },
    },
    create(context) {
        return {
            CallExpression(node) {
                const { callee } = node;
                const name =
                    callee.type === 'Identifier'
                        ? callee.name
                        : callee.type === 'MemberExpression'
                          ? callee.property.name
                          : undefined;
                if (NAMES.has(name)) context.report({ node, messageId: 'banned', data: { name } });
            },
        };
    },
};
export default noManualMemoRule;
