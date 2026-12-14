const FORBIDDEN_HTTP_IMPORTS = new Set([
    'Body', 'Query', 'Param', 'Headers', 'Req', 'Res',
    'ApiTags', 'ApiOperation', 'ApiResponse', 'ApiResponseDto', 'ResponseDto',
]);

export const noHttpInServiceRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow HTTP transport and Swagger decorators inside NestJS services' },
        schema: [],
        messages: {
            noHttpInService: 'Services must remain transport-agnostic. Remove HTTP/Swagger import "{{name}}".',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.service.ts')) return {};
        return {
            ImportDeclaration(node) {
                for (const spec of node.specifiers) {
                    if (spec.type === 'ImportSpecifier' && FORBIDDEN_HTTP_IMPORTS.has(spec.imported.name)) {
                        context.report({ node: spec, messageId: 'noHttpInService', data: { name: spec.imported.name } });
                    }
                }
            },
        };
    },
};
export default noHttpInServiceRule;
