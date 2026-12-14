const METHOD_GROUPS = {
    1: 'public sync',
    2: 'public async',
    3: 'private sync',
    4: 'private async',
};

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

function getMethodCategory(node) {
    const isPrivate = node.accessibility === 'private' || node.accessibility === 'protected';
    const isAsync = Boolean(node.value?.async);
    if (!isPrivate && !isAsync) return 1;
    if (!isPrivate && isAsync) return 2;
    if (isPrivate && !isAsync) return 3;
    return 4;
}

export const serviceMethodOrderingRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order Service methods: public sync -> public async -> private sync -> private async' },
        fixable: 'code',
        schema: [],
        messages: {
            invalidMethodOrder: 'Method "{{methodName}}" ({{currGroup}}) must appear before {{prevGroup}}.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename.endsWith('.service.ts')) return {};
        const sourceCode = context.sourceCode;
        return {
            ClassBody(node) {
                const methods = node.body.filter((m) => m.type === 'MethodDefinition' && m.kind !== 'constructor');
                if (methods.length < 2) return;
                const idx = methods.findIndex((m, i) => i > 0 && getMethodCategory(m) < getMethodCategory(methods[i - 1]));
                if (idx === -1) return;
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
            },
        };
    },
};
export default serviceMethodOrderingRule;
