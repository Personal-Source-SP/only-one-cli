const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.(spec|test)\.[jt]sx?$/.test(filename) || filename.includes('/_tests/');

function containsCallOrMethod(node) {
    if (!node || typeof node !== 'object') return false;
    if (node.type === 'CallExpression') return true;
    if (node.type === 'AwaitExpression') return containsCallOrMethod(node.argument);
    if (node.type === 'ExpressionStatement') return containsCallOrMethod(node.expression);
    if (node.type === 'AssignmentExpression') return containsCallOrMethod(node.right);
    return false;
}

function isTargetFollowUp(next) {
    if (next.type === 'IfStatement' || next.type === 'ReturnStatement') return true;
    return next.type === 'ExpressionStatement' && containsCallOrMethod(next);
}

function isLoggerCallStatement(stmt) {
    if (stmt?.type !== 'ExpressionStatement') return false;
    const expr = stmt.expression?.type === 'AwaitExpression' ? stmt.expression.argument : stmt.expression;
    if (expr?.type !== 'CallExpression' || expr.callee?.type !== 'MemberExpression') return false;
    const obj = expr.callee.object;
    const objName = obj?.type === 'Identifier' ? obj.name : obj?.type === 'MemberExpression' ? obj.property?.name : '';
    return typeof objName === 'string' && /logger/i.test(objName);
}

export const noBlankLineAfterDeclarationRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Disallow blank line after declaration before if/return/method usage and between logger calls and throw' },
        fixable: 'whitespace',
        schema: [],
        messages: {
            blankLineAfterDeclaration: 'Remove the blank line between the declaration of "{{ name }}" and the following if/return/method statement.',
            blankLineAfterLogBeforeThrow: 'Remove the blank line between the logger call and the following throw statement.',
        },
    },
    create(context) {
        if (isTestFile(getFilename(context))) return {};
        const sourceCode = context.sourceCode;
        const text = sourceCode.text;

        const isUsedBy = (declaration, next) =>
            sourceCode
                .getDeclaredVariables(declaration)
                .some((variable) => variable.references.some((ref) => ref.identifier.range[0] >= next.range[0] && ref.identifier.range[1] <= next.range[1]));

        return {
            BlockStatement(node) {
                node.body.forEach((statement, index) => {
                    const next = node.body[index + 1];
                    if (!next) return;

                    const gap = text.slice(statement.range[1], next.range[0]);
                    if (gap.trim() !== '' || (gap.match(/\n/g) ?? []).length < 2) return;

                    const collapseFix = (fixer) =>
                        fixer.replaceTextRange([statement.range[1], next.range[0]], `\n${gap.slice(gap.lastIndexOf('\n') + 1)}`);

                    if (statement.type === 'VariableDeclaration' && isTargetFollowUp(next) && isUsedBy(statement, next)) {
                        context.report({
                            node: next,
                            messageId: 'blankLineAfterDeclaration',
                            data: { name: sourceCode.getDeclaredVariables(statement).map((v) => v.name).join(', ') },
                            fix: collapseFix,
                        });
                        return;
                    }

                    if (isLoggerCallStatement(statement) && next.type === 'ThrowStatement') {
                        context.report({
                            node: next,
                            messageId: 'blankLineAfterLogBeforeThrow',
                            fix: collapseFix,
                        });
                    }
                });
            },
        };
    },
};
export default noBlankLineAfterDeclarationRule;
