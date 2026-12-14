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
        const sourceCode = context.sourceCode;

        return {
            TSInterfaceDeclaration(node) {
                if (node.id?.name && ignoreSet.has(node.id.name)) return;
                const body = node.body.body;
                const props = body.filter((m) => m.type === 'TSPropertySignature');
                if (props.length < 2) return;

                let seenOptional = false;
                let violation = null;
                for (const member of props) {
                    if (member.optional) {
                        seenOptional = true;
                    } else if (seenOptional) {
                        violation = member;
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
                        const required = props.filter((p) => !p.optional);
                        const optional = props.filter((p) => p.optional);
                        const sorted = [...required, ...optional];
                        const fixes = [];
                        for (let i = 0; i < props.length; i++) {
                            if (props[i] !== sorted[i]) {
                                fixes.push(fixer.replaceText(props[i], sourceCode.getText(sorted[i])));
                            }
                        }
                        return fixes;
                    },
                });
            },
        };
    },
};
export default interfaceMemberOrderingRule;
