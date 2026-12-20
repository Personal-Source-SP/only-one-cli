const isSimpleSubject = (node) => {
    if (!node) return false;
    if (node.type === 'Identifier') return node.name !== 'undefined' && node.name !== 'NaN';
    if (node.type === 'MemberExpression' && !node.optional && !node.computed) {
        return isSimpleSubject(node.object) && node.property?.type === 'Identifier';
    }

    return false;
};

const isSupportedLiteral = (node) => {
    if (!node || node.type !== 'Literal') return false;
    const t = typeof node.value;

    return t === 'string' || t === 'number' || t === 'boolean';
};

const flattenLogical = (node, operator, out = []) => {
    if (node?.type === 'LogicalExpression' && node.operator === operator) {
        flattenLogical(node.left, operator, out);
        flattenLogical(node.right, operator, out);
    } else {
        out.push(node);
    }

    return out;
};

const extractComparison = (node, expectedOp, sourceCode) => {
    if (node?.type !== 'BinaryExpression' || node.operator !== expectedOp) return null;

    if (isSimpleSubject(node.left) && isSupportedLiteral(node.right)) {
        return { subject: sourceCode.getText(node.left), value: sourceCode.getText(node.right) };
    }

    if (isSupportedLiteral(node.left) && isSimpleSubject(node.right)) {
        return { subject: sourceCode.getText(node.right), value: sourceCode.getText(node.left) };
    }

    return null;
};

export const preferIncludesRule = {
    meta: {
        type: 'suggestion',
        fixable: 'code',
        docs: {
            description: 'Prefer [...].includes(x) over repeated strict equality/inequality comparisons on the same subject',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    minCount: { type: 'integer', minimum: 2 },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            preferIncludes: 'Use {{replacement}} instead of repeated "{{op}}" comparisons on "{{subject}}".',
        },
    },
    create(context) {
        const minCount = context.options?.[0]?.minCount ?? 2;
        const sourceCode = context.sourceCode;

        return {
            LogicalExpression(node) {
                if (node.operator !== '||' && node.operator !== '&&') return;
                if (node.parent?.type === 'LogicalExpression' && node.parent.operator === node.operator) return;

                const expectedOp = node.operator === '||' ? '===' : '!==';
                const parts = flattenLogical(node, node.operator);
                if (parts.length < minCount) return;

                const extracted = parts.map((part) => extractComparison(part, expectedOp, sourceCode));
                if (extracted.some((item) => item === null)) return;

                const subject = extracted[0].subject;
                if (extracted.some((item) => item.subject !== subject)) return;

                const values = extracted.map((item) => item.value).join(', ');
                const prefix = expectedOp === '!==' ? '!' : '';
                const replacement = `${prefix}[${values}].includes(${subject})`;

                context.report({
                    node,
                    messageId: 'preferIncludes',
                    data: { replacement, op: expectedOp, subject },
                    fix: (fixer) => fixer.replaceText(node, replacement),
                });
            },
        };
    },
};

export default preferIncludesRule;
