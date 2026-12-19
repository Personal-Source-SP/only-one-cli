export const noDefaultExportInComponentsRule = {
    meta: {
        type: 'problem',
        docs: {
            description: 'Disallow default exports inside src/components; use named exports instead',
        },
        schema: [],
        messages: {
            noDefaultExportInComponents: 'Use named exports in src/components (export const X). App routes may use default exports.',
        },
    },
    create(context) {
        const filename = (context.filename ?? '').replace(/\\/g, '/');

        if (!/(^|\/)src\/components\//.test(filename)) return {};

        return {
            ExportDefaultDeclaration(node) {
                context.report({ node, messageId: 'noDefaultExportInComponents' });
            },
        };
    },
};

export default noDefaultExportInComponentsRule;
