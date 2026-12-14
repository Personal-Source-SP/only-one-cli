const HTTP_METHOD_ORDER = { Get: 1, Post: 2, Put: 3, Patch: 4, Delete: 5 };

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

export const controllerEndpointOrderingRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order controller endpoints: GET -> POST -> PUT -> PATCH -> DELETE, static before dynamic' },
        fixable: 'code',
        schema: [],
        messages: {
            invalidEndpointOrder: 'Endpoint "{{name}}" (@{{httpMethod}} "{{routePath}}") violates ordering.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.controller.ts')) return {};
        const sourceCode = context.sourceCode;
        return {
            ClassBody(node) {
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
        };
    },
};
export default controllerEndpointOrderingRule;
