const HTTP_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete']);

export const controllerRestApiDecoratorRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Require custom REST decorators with configured metadata keys in controllers' },
        schema: [
            {
                type: 'object',
                properties: {
                    requiredOptionKeys: { type: 'array', items: { type: 'string' } },
                    decoratorImportHint: { type: 'string' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbidNestCommonHttpDecorator: 'Import {{name}} from {{hint}} instead of @nestjs/common.',
            requireRestApiOptionsObject: 'Decorator @{{name}}(...) must pass an options object containing {{keys}}.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        const opts = context.options?.[0] ?? {};
        const requiredKeys = opts.requiredOptionKeys || ['summary', 'responseDto'];
        const hint = opts.decoratorImportHint || 'custom REST decorators';

        return {
            ImportDeclaration(node) {
                if (node.source?.value !== '@nestjs/common') return;
                for (const spec of node.specifiers) {
                    if (spec.type === 'ImportSpecifier' && HTTP_DECORATORS.has(spec.imported?.name)) {
                        context.report({ node: spec, messageId: 'forbidNestCommonHttpDecorator', data: { name: spec.imported.name, hint } });
                    }
                }
            },
            'MethodDefinition > Decorator'(node) {
                const expr = node.expression;
                if (expr?.type !== 'CallExpression' || expr.callee?.type !== 'Identifier') return;
                const name = expr.callee.name;
                if (!HTTP_DECORATORS.has(name)) return;
                const arg = expr.arguments[0];
                const keys = arg?.type === 'ObjectExpression' ? new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean)) : new Set();
                if (!arg || arg.type !== 'ObjectExpression' || requiredKeys.some((k) => !keys.has(k))) {
                    context.report({ node, messageId: 'requireRestApiOptionsObject', data: { name, keys: requiredKeys.join(', ') } });
                }
            },
        };
    },
};
export default controllerRestApiDecoratorRule;
