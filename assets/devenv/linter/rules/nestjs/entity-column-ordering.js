const RELATION_DECORATORS = new Set(['OneToOne', 'OneToMany', 'ManyToOne', 'ManyToMany']);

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

export const entityColumnOrderingRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order Entity columns: non-null -> nullable -> relation' },
        fixable: 'code',
        schema: [],
        messages: {
            invalidEntityColumnOrder: 'Entity property "{{name}}" violates order: non-null -> nullable -> relation.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.entity.ts')) return {};
        const sourceCode = context.sourceCode;
        return {
            ClassBody(node) {
                const props = node.body.filter((m) => m.type === 'PropertyDefinition' && !m.static);
                if (props.length < 2) return;
                const violation = props.find((p, i) => i > 0 && getEntityPropCategory(p) < getEntityPropCategory(props[i - 1]));
                if (!violation) return;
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
            },
        };
    },
};
export default entityColumnOrderingRule;
