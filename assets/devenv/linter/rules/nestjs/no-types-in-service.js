export const noTypesInServiceRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow top-level interface/type declarations inside NestJS service files' },
        schema: [],
        messages: {
            noTypesInService: 'Move domain interface/type declarations out of *.service.ts into dedicated types/ or dtos/ files.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.service.ts')) return {};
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
