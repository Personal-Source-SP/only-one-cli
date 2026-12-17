const isBlankText = (node) => node.type === 'JSXText' && node.value.trim() === '';
const isComment = (node) => node.type === 'JSXExpressionContainer' && node.expression.type === 'JSXEmptyExpression';
const isText = (node) =>
    node.type === 'JSXText' || (node.type === 'JSXExpressionContainer' && String(node.expression.value).trim() === '');
const isMultiline = (node) => node.loc.end.line > node.loc.start.line;

export const jsxSpacingRule = {
    meta: {
        type: 'layout',
        fixable: 'whitespace',
        docs: { description: 'Require a blank line between adjacent multiline JSX blocks' },
        schema: [],
        messages: { blank: 'Add a blank line between adjacent multiline JSX blocks.' },
    },
    create(context) {
        const check = ({ children }) => {
            const blocks = children.filter((child) => !isBlankText(child));
            if (blocks.some(isText)) return;
            blocks.slice(1).forEach((current, index) => {
                const previous = blocks[index];
                if (isComment(previous)) return;
                const target = isComment(current) ? (blocks[index + 2] ?? current) : current;
                if (!isMultiline(previous) && !isMultiline(target)) return;
                if (current.loc.start.line - previous.loc.end.line !== 1) return;
                context.report({
                    node: current,
                    messageId: 'blank',
                    fix: (fixer) => fixer.insertTextAfter(previous, '\n'),
                });
            });
        };

        return { JSXElement: check, JSXFragment: check };
    },
};

export default jsxSpacingRule;
