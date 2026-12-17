const DEFAULT_SUFFIXES = ['service', 'controller', 'helper', 'processor', 'strategy'];
const FUNCTION_NODES = new Set(['ArrowFunctionExpression', 'FunctionExpression']);

export const noTypesInServiceRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow top-level interface, type, variable, or enum declarations in NestJS implementation files' },
        schema: [
            {
                type: 'object',
                properties: {
                    suffixes: { type: 'array', items: { type: 'string' } },
                    disallowTopLevelDeclarations: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            noTypesInService: 'Move domain interface/type declarations out of implementation files into dedicated interfaces/, types/, or dtos/ files.',
            noTopLevelDeclaration: 'Move top-level declaration "{{name}}" out of implementation files into constants/ or enums/.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const isTestFile = /(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/');
        if (isTestFile) return {};

        const opts = context.options?.[0] ?? {};
        const suffixes = opts.suffixes || DEFAULT_SUFFIXES;
        const checkTopLevel = opts.disallowTopLevelDeclarations !== false;
        const pattern = new RegExp(`\\.(${suffixes.join('|')})\\.ts$`);
        if (!pattern.test(filename)) return {};
        const isHelper = filename.endsWith('.helper.ts');
        const isFunctionOnly = (node) => node.declarations.every((d) => FUNCTION_NODES.has(d.init?.type));

        return {
            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration'(node) {
                context.report({ node, messageId: 'noTypesInService' });
            },
            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration'(node) {
                context.report({ node, messageId: 'noTypesInService' });
            },
            ...(checkTopLevel && {
                'Program > VariableDeclaration, Program > ExportNamedDeclaration > VariableDeclaration'(node) {
                    if (isHelper && isFunctionOnly(node)) return;
                    const name = node.declarations.map((d) => d.id.name ?? 'pattern').join(', ');
                    context.report({ node, messageId: 'noTopLevelDeclaration', data: { name } });
                },
                'Program > TSEnumDeclaration, Program > ExportNamedDeclaration > TSEnumDeclaration'(node) {
                    context.report({ node, messageId: 'noTopLevelDeclaration', data: { name: node.id.name } });
                },
            }),
        };
    },
};
export default noTypesInServiceRule;
