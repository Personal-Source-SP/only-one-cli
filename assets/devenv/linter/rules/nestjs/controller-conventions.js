const HTTP_METHOD_ORDER = { Get: 1, Post: 2, Put: 3, Patch: 4, Delete: 5 };
const HTTP_DECORATORS = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete']);

function getDecoratorName(decorator) {
    const expr = decorator.expression;
    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
    if (expr?.type === 'Identifier') return expr.name;
    return '';
}

function getMemberBlock(member, sourceCode) {
    const comments = sourceCode.getCommentsBefore(member);
    const firstDecorator = member.decorators?.[0];
    let start = member.range[0];
    if (firstDecorator && firstDecorator.range[0] < start) start = firstDecorator.range[0];
    if (comments?.length > 0 && comments[0].range[0] < start) start = comments[0].range[0];
    const loc = sourceCode.getLocFromIndex(start);
    const lineStart = sourceCode.getIndexFromLoc({ line: loc.line, column: 0 });
    return { start: lineStart, end: member.range[1], text: sourceCode.text.slice(lineStart, member.range[1]) };
}

function extractPathString(arg) {
    if (!arg) return '';
    if (arg.type === 'Literal') return String(arg.value ?? '');
    if (arg.type === 'ObjectExpression') {
        const pathProp = arg.properties.find((p) => p.type === 'Property' && (p.key?.name === 'path' || p.key?.value === 'path'));
        if (pathProp?.value?.type === 'Literal') return String(pathProp.value.value ?? '');
    }
    return '';
}

function getEndpointInfo(member) {
    for (const d of member.decorators || []) {
        if (d.expression?.type === 'CallExpression') {
            const methodName = getDecoratorName(d);
            const rank = HTTP_METHOD_ORDER[methodName];
            if (rank) {
                const routePath = extractPathString(d.expression.arguments[0]);
                return { rank, isDynamic: routePath.includes(':') || routePath.includes('*') ? 1 : 0, methodName, routePath };
            }
        }
    }
    return null;
}

export const controllerConventionsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Order controller endpoints, require custom REST decorators, and forbid raw response envelopes' },
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: {
                    endpointOrdering: { type: 'boolean' },
                    requireRestApiDecorator: { type: 'boolean' },
                    requiredOptionKeys: { type: 'array', items: { type: 'string' } },
                    decoratorImportHint: { type: 'string' },
                    requireDtoResponse: { type: 'boolean' },
                    noManualEnvelope: { type: 'boolean' },
                    forbiddenKeys: { type: 'array', items: { type: 'string' } },
                    forbiddenPairs: {
                        type: 'array',
                        items: { type: 'array', items: { type: 'string' }, minItems: 2, maxItems: 2 },
                    },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            invalidEndpointOrder: 'Endpoint "{{name}}" (@{{httpMethod}} "{{routePath}}") violates ordering.',
            forbidNestCommonHttpDecorator: 'Import {{name}} from {{hint}} instead of @nestjs/common.',
            requireRestApiOptionsObject: 'Decorator @{{name}}(...) must pass an options object containing {{keys}}.',
            forbidObjectLiteralReturn: 'Return a Response DTO class or service result instead of a raw object literal.',
            forbidManualResponseWrapper: 'Do not manually wrap standard response envelopes in controllers; return DTO data directly.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        const opts = context.options?.[0] ?? {};
        const checkOrdering = opts.endpointOrdering !== false;
        const checkDecorator = opts.requireRestApiDecorator !== false;
        const requiredKeys = opts.requiredOptionKeys || ['summary', 'responseDto'];
        const hint = opts.decoratorImportHint || 'custom REST decorators';
        const checkDto = opts.requireDtoResponse !== false;
        const checkEnvelope = opts.noManualEnvelope !== false;
        const forbiddenKeys = opts.forbiddenKeys || ['statusCode', 'isSuccess'];
        const forbiddenPairs = opts.forbiddenPairs || [['data', 'message']];
        const sourceCode = context.sourceCode;

        return {
            ClassBody(node) {
                if (!checkOrdering) return;
                const endpoints = node.body.filter((m) => m.type === 'MethodDefinition').map((m) => ({ node: m, info: getEndpointInfo(m) })).filter((e) => e.info !== null);
                if (endpoints.length < 2) return;
                const violation = endpoints.find((curr, i) => i > 0 && (curr.info.rank < endpoints[i - 1].info.rank || (curr.info.rank === endpoints[i - 1].info.rank && curr.info.isDynamic < endpoints[i - 1].info.isDynamic)));
                if (!violation) return;
                context.report({
                    node: violation.node,
                    messageId: 'invalidEndpointOrder',
                    data: { name: violation.node.key?.name || 'endpoint', httpMethod: violation.info.methodName, routePath: violation.info.routePath },
                    fix(fixer) {
                        const firstBlock = getMemberBlock(endpoints[0].node, sourceCode);
                        const lastBlock = getMemberBlock(endpoints[endpoints.length - 1].node, sourceCode);
                        const sorted = endpoints.map((e, idx) => ({ ...e.info, idx, text: getMemberBlock(e.node, sourceCode).text })).sort((a, b) => a.rank - b.rank || a.isDynamic - b.isDynamic || a.idx - b.idx);
                        return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
                    },
                });
            },
            ImportDeclaration(node) {
                if (!checkDecorator || node.source?.value !== '@nestjs/common') return;
                for (const spec of node.specifiers) {
                    if (spec.type === 'ImportSpecifier' && HTTP_DECORATORS.has(spec.imported?.name)) {
                        context.report({ node: spec, messageId: 'forbidNestCommonHttpDecorator', data: { name: spec.imported.name, hint } });
                    }
                }
            },
            'MethodDefinition > Decorator'(node) {
                if (!checkDecorator) return;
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
            'MethodDefinition ReturnStatement'(node) {
                const arg = node.argument;
                if (!arg || arg.type !== 'ObjectExpression') return;
                if (checkDto) context.report({ node: arg, messageId: 'forbidObjectLiteralReturn' });
                if (checkEnvelope) {
                    const keys = new Set(arg.properties.map((p) => p.key?.name || p.key?.value).filter(Boolean));
                    const hasKey = forbiddenKeys.some((k) => keys.has(k));
                    const hasPair = forbiddenPairs.some(([a, b]) => keys.has(a) && keys.has(b));
                    if (hasKey || hasPair) context.report({ node, messageId: 'forbidManualResponseWrapper' });
                }
            },
        };
    },
};

export default controllerConventionsRule;
