const DEFAULT_SUFFIXES = ['service', 'controller', 'helper', 'processor', 'strategy'];

export const noTypesInServiceRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service/controller/helper files' },
        schema: [
            {
                type: 'object',
                properties: {
                    suffixes: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            noTypesInService: 'Move domain interface/type declarations out of implementation files into dedicated interfaces/, types/, or dtos/ files.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const isTestFile = /(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/');
        if (isTestFile) return {};

        const suffixes = context.options?.[0]?.suffixes || DEFAULT_SUFFIXES;
        const pattern = new RegExp(`\\.(${suffixes.join('|')})\\.ts$`);
        if (!pattern.test(filename)) return {};

        return {
            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration'(node) {
                context.report({ node, messageId: 'noTypesInService' });
            },
            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration'(node) {
                context.report({ node, messageId: 'noTypesInService' });
            },
        };
    },
};
export default noTypesInServiceRule;
