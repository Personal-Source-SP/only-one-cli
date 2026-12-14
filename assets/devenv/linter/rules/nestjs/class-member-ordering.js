const RELATION_DECORATORS = new Set(['OneToOne', 'OneToMany', 'ManyToOne', 'ManyToMany']);
const METHOD_GROUPS = {
    1: 'public sync',
    2: 'public async',
    3: 'private sync',
    4: 'private async',
};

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

function hasNullableTrue(decorator) {
    return (decorator.expression?.arguments || []).some(
        (arg) =>
            arg.type === 'ObjectExpression' &&
            arg.properties.some((p) => p.type === 'Property' && (p.key?.name === 'nullable' || p.key?.value === 'nullable') && p.value?.type === 'Literal' && p.value.value === true),
    );
}

function getEntityPropCategory(prop) {
    const decorators = prop.decorators || [];
    if (decorators.some((d) => RELATION_DECORATORS.has(getDecoratorName(d)))) return 3;
    if (decorators.some(hasNullableTrue)) return 2;
    return 1;
}

function getMethodCategory(node) {
    const isPrivate = node.accessibility === 'private' || node.accessibility === 'protected';
    const isAsync = Boolean(node.value?.async);
    if (!isPrivate && !isAsync) return 1;
    if (!isPrivate && isAsync) return 2;
    if (isPrivate && !isAsync) return 3;
    return 4;
}

export const classMemberOrderingRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order NestJS constructor DI params, Entity columns, and Service methods' },
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: {
                    constructorDiOrdering: { type: 'boolean' },
                    entityColumnOrdering: { type: 'boolean' },
                    serviceMethodOrdering: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            invalidConstructorDiOrder: 'Constructor param "{{paramName}}" violates DI order: service -> @Inject -> @InjectRepository.',
            invalidEntityColumnOrder: 'Entity property "{{name}}" violates order: non-null -> nullable -> relation.',
            invalidMethodOrder: 'Method "{{methodName}}" ({{currGroup}}) must appear before {{prevGroup}}.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const opts = context.options?.[0] ?? {};
        const isService = filename.endsWith('.service.ts');
        const isController = filename.endsWith('.controller.ts');
        const isEntity = filename.endsWith('.entity.ts');
        const checkDi = opts.constructorDiOrdering !== false && (isService || isController) && !filename.endsWith('base.service.ts') && !filename.endsWith('base.controller.ts');
        const checkEntity = opts.entityColumnOrdering !== false && isEntity;
        const checkService = opts.serviceMethodOrdering !== false && isService;
        if (!checkDi && !checkEntity && !checkService) return {};
        const sourceCode = context.sourceCode;

        return {
            'MethodDefinition[kind="constructor"]'(node) {
                if (!checkDi) return;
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
            ClassBody(node) {
                if (checkEntity) {
                    const props = node.body.filter((m) => m.type === 'PropertyDefinition' && !m.static);
                    if (props.length >= 2) {
                        const violation = props.find((p, i) => i > 0 && getEntityPropCategory(p) < getEntityPropCategory(props[i - 1]));
                        if (violation) {
                            context.report({
                                node: violation,
                                messageId: 'invalidEntityColumnOrder',
                                data: { name: violation.key?.name || 'property' },
                                fix(fixer) {
                                    const firstBlock = getMemberBlock(props[0], sourceCode);
                                    const lastBlock = getMemberBlock(props[props.length - 1], sourceCode);
                                    const sorted = props.map((p, idx) => ({ cat: getEntityPropCategory(p), idx, text: getMemberBlock(p, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
                                    return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
                                },
                            });
                        }
                    }
                }
                if (checkService) {
                    const methods = node.body.filter((m) => m.type === 'MethodDefinition' && m.kind !== 'constructor');
                    if (methods.length >= 2) {
                        const idx = methods.findIndex((m, i) => i > 0 && getMethodCategory(m) < getMethodCategory(methods[i - 1]));
                        if (idx !== -1) {
                            const violation = methods[idx];
                            context.report({
                                node: violation,
                                messageId: 'invalidMethodOrder',
                                data: { methodName: violation.key?.name || 'method', currGroup: METHOD_GROUPS[getMethodCategory(violation)], prevGroup: METHOD_GROUPS[getMethodCategory(methods[idx - 1])] },
                                fix(fixer) {
                                    const firstBlock = getMemberBlock(methods[0], sourceCode);
                                    const lastBlock = getMemberBlock(methods[methods.length - 1], sourceCode);
                                    const sorted = methods.map((m, i) => ({ cat: getMethodCategory(m), idx: i, text: getMemberBlock(m, sourceCode).text })).sort((a, b) => a.cat - b.cat || a.idx - b.idx);
                                    return fixer.replaceTextRange([firstBlock.start, lastBlock.end], sorted.map((s) => s.text).join('\n\n'));
                                },
                            });
                        }
                    }
                }
            },
        };
    },
};
export default classMemberOrderingRule;
