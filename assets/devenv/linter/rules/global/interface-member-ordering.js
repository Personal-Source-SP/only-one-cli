const HANDLER_NAME = /^on[A-Z]/;

function isHandlerOrMethod(member) {
    if (member.type === 'TSMethodSignature') return true;
    const name = member.key?.name || '';
    if (HANDLER_NAME.test(name)) return true;
    const typeNode = member.typeAnnotation?.typeAnnotation;
    return typeNode?.type === 'TSFunctionType';
}

function getMemberLength(member, sourceCode) {
    return sourceCode
        .getText(member)
        .split('\n')
        .map((line) => line.trim())
        .join(' ').length;
}

export const interfaceMemberOrderingRule = {
    meta: {
        type: 'layout',
        docs: {
            description: 'Enforce deterministic ordering of TypeScript interface members',
            category: 'TypeScript',
        },
        fixable: 'code',
        schema: [
            {
                type: 'object',
                properties: {
                    ignoreInterfaces: { type: 'array', items: { type: 'string' } },
                    groupHandlers: { type: 'boolean' },
                    sortByLength: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            invalidMemberOrder: 'Required property "{{name}}" must precede optional properties.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const ignoreSet = new Set(opts.ignoreInterfaces || []);
        const groupHandlers = Boolean(opts.groupHandlers);
        const sortByLength = opts.sortByLength !== false;
        const sourceCode = context.sourceCode;
        const getRank = (member) => {
            if (!groupHandlers) return member.optional ? 1 : 0;
            const base = isHandlerOrMethod(member) ? 2 : 0;
            return base + (member.optional ? 1 : 0);
        };

        const checkMembers = (body) => {
            const props = body.filter((m) => m.type === 'TSPropertySignature' || (groupHandlers && m.type === 'TSMethodSignature'));
            if (props.length < 2) return;

            const metrics = props.map((p, idx) => ({ p, idx, rank: getRank(p), len: sortByLength ? getMemberLength(p, sourceCode) : 0 }));
            let violation = null;
            for (let i = 1; i < metrics.length; i++) {
                const prev = metrics[i - 1];
                const curr = metrics[i];
                if (curr.rank < prev.rank || (curr.rank === prev.rank && curr.len < prev.len)) {
                    violation = curr.p;
                    break;
                }
            }
            if (!violation) return;

            const name = violation.key?.name || 'property';
            context.report({
                node: violation,
                messageId: 'invalidMemberOrder',
                data: { name },
                fix(fixer) {
                    if (!sourceCode || !props.every((p) => Array.isArray(p.range))) return null;
                    const sorted = [...metrics].sort((a, b) => a.rank - b.rank || a.len - b.len || a.idx - b.idx).map((x) => x.p);
                    const fixes = [];
                    for (let i = 0; i < props.length; i++) {
                        if (props[i] !== sorted[i]) {
                            fixes.push(fixer.replaceText(props[i], sourceCode.getText(sorted[i])));
                        }
                    }
                    return fixes;
                },
            });
        };

        return {
            TSInterfaceDeclaration(node) {
                if (node.id?.name && ignoreSet.has(node.id.name)) return;
                checkMembers(node.body.body);
            },
            TSTypeLiteral(node) {
                checkMembers(node.members);
            },
        };
    },
};
export default interfaceMemberOrderingRule;
