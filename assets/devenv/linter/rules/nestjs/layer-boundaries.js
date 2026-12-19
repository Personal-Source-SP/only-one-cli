const FORBIDDEN_DB_SPECIFIERS = new Set(['EntityManager', 'EntityRepository', 'InjectRepository', 'Repository']);
const FORBIDDEN_CONTROLLER_DB = /(@mikro-orm\/|typeorm|[/\\]entities(?:[/\\]|$))/;
const FORBIDDEN_HTTP_IMPORTS = new Set([
    'Body', 'Query', 'Param', 'Headers', 'Req', 'Res',
    'ApiTags', 'ApiOperation', 'ApiResponse', 'ApiResponseDto', 'ResponseDto',
]);
const FORBIDDEN_DTO_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:entities|repositories|services)(?:[/\\]|$))/;
const FORBIDDEN_SHARED_IMPORTS = /([/\\]modules[/\\]|app\.module)/;
const ALLOWED_SHARED_IMPORTS = /[/\\]modules[/\\](?:[^/\\]+[/\\])+constants(?:[/\\]|$)/;

export const layerBoundariesRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce NestJS layer import and decorator boundaries across controllers, services, DTOs, and shared/' },
        schema: [],
        messages: {
            noDbInController: 'Controllers must not import ORM/database modules directly. Delegate to a Service.',
            noHttpInService: 'Services must remain transport-agnostic. Remove HTTP/Swagger import "{{name}}".',
            noDbCouplingInDto: 'DTOs must stay decoupled from entities, repositories, services, and ORM packages.',
            noEntityInShared: 'Shared modules must not depend on feature modules, app.module, or InjectRepository.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const isController = filename.endsWith('.controller.ts');
        const isService = filename.endsWith('.service.ts');
        const isDto = filename.endsWith('.dto.ts') || filename.includes('/dtos/');
        const isShared = filename.includes('/shared/');
        if (!isController && !isService && !isDto && !isShared) return {};

        return {
            ImportDeclaration(node) {
                const source = node.source?.value || '';
                if (isController) {
                    if (FORBIDDEN_CONTROLLER_DB.test(source)) {
                        context.report({ node, messageId: 'noDbInController' });
                    }
                    for (const spec of node.specifiers) {
                        if (spec.type === 'ImportSpecifier' && FORBIDDEN_DB_SPECIFIERS.has(spec.imported.name)) {
                            context.report({ node: spec, messageId: 'noDbInController' });
                        }
                    }
                }
                if (isService) {
                    for (const spec of node.specifiers) {
                        if (spec.type === 'ImportSpecifier' && FORBIDDEN_HTTP_IMPORTS.has(spec.imported.name)) {
                            context.report({ node: spec, messageId: 'noHttpInService', data: { name: spec.imported.name } });
                        }
                    }
                }
                if (isDto && FORBIDDEN_DTO_IMPORTS.test(source)) {
                    context.report({ node, messageId: 'noDbCouplingInDto' });
                }
                if (isShared && FORBIDDEN_SHARED_IMPORTS.test(source) && !ALLOWED_SHARED_IMPORTS.test(source)) {
                    context.report({ node, messageId: 'noEntityInShared' });
                }
            },
            Decorator(node) {
                if (isShared && node.expression.type === 'CallExpression' && node.expression.callee.name === 'InjectRepository') {
                    context.report({ node, messageId: 'noEntityInShared' });
                }
            },
        };
    },
};

export default layerBoundariesRule;
