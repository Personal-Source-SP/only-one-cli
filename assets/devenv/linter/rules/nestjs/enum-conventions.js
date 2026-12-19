export const enumConventionsRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Enforce explicit string literal enum members and enum-only exports in *.enum.ts files',
            category: 'NestJS',
        },
        schema: [],
        messages: {
            nonStringEnumMember: 'Enum member "{{name}}" in *.enum.ts must have an explicit string literal value.',
            nonEnumExport: 'Only enum declarations are allowed in *.enum.ts files.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!/\.enum\.ts$/.test(filename)) return {};

        return {
            Program(node) {
                for (const stmt of node.body) {
                    if (stmt.type === 'ExportNamedDeclaration' && stmt.declaration && stmt.declaration.type !== 'TSEnumDeclaration') {
                        context.report({ node: stmt, messageId: 'nonEnumExport' });
                    }
                }
            },
            TSEnumMember(node) {
                const isStringLiteral = node.initializer?.type === 'Literal' && typeof node.initializer.value === 'string';
                if (!isStringLiteral) {
                    const name = node.id?.name || String(node.id?.value || 'member');
                    context.report({ node, messageId: 'nonStringEnumMember', data: { name } });
                }
            },
        };
    },
};

export default enumConventionsRule;
