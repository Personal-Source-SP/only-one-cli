function getDecoratorName(decorator) {
    const expr = decorator.expression;
    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
    if (expr?.type === 'Identifier') return expr.name;
    return '';
}

export const blueprintBaseClassesRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Strict Blueprint: require BaseController/BaseService/AbstractEntity inheritance and project custom access decorators',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    controllerBase: { type: 'string' },
                    serviceBase: { type: 'string' },
                    entityBase: { type: 'string' },
                    accessDecorators: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            mustExtendBaseClass: '{{layer}} "{{name}}" must extend {{expected}}.',
            requireAccessDecorator: 'Controller "{{name}}" must declare one of: {{decorators}}.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (/\.(spec|test)\.ts$/.test(filename)) return {};
        const opts = context.options?.[0] ?? {};
        const targets = [
            { match: filename.endsWith('.controller.ts'), layer: 'Controller', base: opts.controllerBase || 'BaseController', checkAccess: true },
            { match: filename.endsWith('.service.ts'), layer: 'Service', base: opts.serviceBase || 'BaseService', checkAccess: false },
            { match: filename.endsWith('.entity.ts'), layer: 'Entity', base: opts.entityBase || 'AbstractEntity', checkAccess: false },
        ];
        const target = targets.find((t) => t.match);
        if (!target) return {};
        const accessDecorators = opts.accessDecorators || ['Access', 'Auth', 'Public'];
        const accessSet = new Set(accessDecorators);

        return {
            ClassDeclaration(node) {
                if (node.superClass?.name !== target.base) {
                    context.report({
                        node,
                        messageId: 'mustExtendBaseClass',
                        data: { layer: target.layer, name: node.id?.name || target.layer, expected: target.base },
                    });
                }
                if (target.checkAccess) {
                    const hasAccess = (node.decorators || []).some((d) => accessSet.has(getDecoratorName(d)));
                    if (!hasAccess) {
                        context.report({
                            node,
                            messageId: 'requireAccessDecorator',
                            data: { name: node.id?.name || 'Controller', decorators: accessDecorators.join(', ') },
                        });
                    }
                }
            },
        };
    },
};

export default blueprintBaseClassesRule;
