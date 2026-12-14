function getDecoratorName(decorator) {
    const expr = decorator.expression;
    if (expr?.type === 'CallExpression' && expr.callee?.type === 'Identifier') return expr.callee.name;
    if (expr?.type === 'Identifier') return expr.name;
    return '';
}

function getDiCategory(param) {
    const names = (param.decorators || []).map(getDecoratorName).filter(Boolean);
    if (names.some((n) => n === 'InjectRepository')) return 3;
    if (names.some((n) => n.startsWith('Inject'))) return 2;
    return 1;
}

function getParamStart(param, sourceCode) {
    const comments = sourceCode.getCommentsBefore(param);
    const firstDecorator = param.decorators?.[0];
    let start = param.range[0];
    if (firstDecorator && firstDecorator.range[0] < start) start = firstDecorator.range[0];
    if (comments?.length > 0 && comments[0].range[0] < start) start = comments[0].range[0];
    return start;
}

export const constructorDiOrderingRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order constructor DI params: services -> @Inject -> @InjectRepository, shortest first' },
        fixable: 'code',
        schema: [],
        messages: {
            invalidConstructorDiOrder: 'Constructor param "{{paramName}}" violates DI order: service -> @Inject -> @InjectRepository.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.service.ts') && !filename.endsWith('.controller.ts')) return {};
        if (filename.endsWith('base.service.ts') || filename.endsWith('base.controller.ts')) return {};

        const sourceCode = context.sourceCode;
        return {
            'MethodDefinition[kind="constructor"]'(node) {
                const params = node.value?.params || [];
                if (params.length < 2) return;
                const items = params.map((p, idx) => {
                    const start = getParamStart(p, sourceCode);
                    const text = sourceCode.text.slice(start, p.range[1]).trim();
                    const paramName = p.parameter?.name || p.name || `param${idx}`;
                    return { node: p, idx, cat: getDiCategory(p), len: text.length, text, paramName };
                });
                const violation = items.find((curr, i) => i > 0 && (curr.cat < items[i - 1].cat || (curr.cat === items[i - 1].cat && curr.len < items[i - 1].len)));
                if (!violation) return;

                context.report({
                    node: violation.node,
                    messageId: 'invalidConstructorDiOrder',
                    data: { paramName: violation.paramName },
                    fix(fixer) {
                        const sorted = [...items].sort((a, b) => a.cat - b.cat || a.len - b.len || a.idx - b.idx);
                        const openParen = sourceCode.getTokenBefore(params[0], (t) => t.value === '(');
                        const closeParen = sourceCode.getTokenAfter(params[params.length - 1], (t) => t.value === ')');
                        const isMultiline = sourceCode.text.slice(openParen.range[1], closeParen.range[0]).includes('\n') || sorted.length > 2;
                        const replacement = isMultiline ? `\n        ${sorted.map((s) => s.text).join(',\n        ')}\n    ` : sorted.map((s) => s.text).join(', ');
                        return fixer.replaceTextRange([openParen.range[1], closeParen.range[0]], replacement);
                    },
                });
            },
        };
    },
};
export default constructorDiOrderingRule;
