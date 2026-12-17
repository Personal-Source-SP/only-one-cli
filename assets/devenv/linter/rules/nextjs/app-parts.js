const isFunction = (node) =>
    node?.type === 'ArrowFunctionExpression' || node?.type === 'FunctionExpression' || node?.type === 'FunctionDeclaration';

export const appPartsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce Next.js app route subfolder conventions: disallow columns/, re-export-only index.ts, value-only constants/' },
        schema: [],
        messages: {
            columns: 'Do not use a columns/ directory. Define columns inside page.tsx.',
            indexOnly: 'index.ts must only contain re-exports. Move logic into a dedicated file.',
            constantsOnly: 'constants/ must only contain values. Move functions into utils/.',
        },
    },
    create(context) {
        const file = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!/\/src\/app\//.test(file)) return {};
        const isIndex = /\/index\.tsx?$/.test(file);
        const inConstants = /\/constants\/[^/]+\.ts$/.test(file) && !isIndex;

        return {
            Program(program) {
                if (/\/columns\//.test(file)) context.report({ node: program, messageId: 'columns' });
                if (!isIndex) return;
                for (const statement of program.body) {
                    const reexport =
                        statement.type === 'ExportAllDeclaration' ||
                        (statement.type === 'ExportNamedDeclaration' && !statement.declaration);
                    if (!reexport) context.report({ node: statement, messageId: 'indexOnly' });
                }
            },
            ...(inConstants && {
                'Program > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
                'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration': (node) => {
                    if (node.declarations.some((item) => isFunction(item.init))) {
                        context.report({ node, messageId: 'constantsOnly' });
                    }
                },
                'Program > ExportNamedDeclaration > FunctionDeclaration': (node) => context.report({ node, messageId: 'constantsOnly' }),
            }),
        };
    },
};

export default appPartsRule;
