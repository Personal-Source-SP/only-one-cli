const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.(spec|test)\.[jt]sx?$/.test(filename) || filename.includes('/_tests/');
const PAGE_HOOK = /(?:^|\/)src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;
const COMPONENT_NAME = /^[A-Z]/;
const CONTROL_TYPES = new Set([
    'IfStatement',
    'ForStatement',
    'ForInStatement',
    'ForOfStatement',
    'WhileStatement',
    'DoWhileStatement',
    'SwitchStatement',
    'TryStatement',
]);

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

function isMultilineBlockLike(stmt) {
    if (!stmt?.loc || stmt.loc.end.line <= stmt.loc.start.line) return false;
    return (
        CONTROL_TYPES.has(stmt.type) ||
        stmt.type === 'BlockStatement' ||
        stmt.type === 'FunctionDeclaration' ||
        stmt.type === 'ClassDeclaration'
    );
}

function isMultilineVariableDeclaration(stmt) {
    if (stmt?.type !== 'VariableDeclaration' || !stmt?.loc) return false;
    return stmt.loc.end.line > stmt.loc.start.line;
}

function isDelegatedToDeclarationOrder(blockNode, filename) {
    const fn = blockNode.parent;
    if (!fn) return false;
    const isTopLevelFn = (n) => {
        const p = n.parent;
        if (!p) return false;
        if (p.type === 'Program' || p.type === 'ExportNamedDeclaration' || p.type === 'ExportDefaultDeclaration') return true;
        if (p.type === 'VariableDeclarator') {
            const decl = p.parent;
            const grand = decl?.parent;
            return grand?.type === 'Program' || grand?.type === 'ExportNamedDeclaration';
        }
        return false;
    };
    if (!isTopLevelFn(fn)) return false;
    const fnName = fn.id?.name ?? (fn.parent?.type === 'VariableDeclarator' ? fn.parent.id?.name : '');
    if (PAGE_HOOK.test(filename) && /^use[A-Z]/.test(fnName || '')) return true;
    if (filename.endsWith('.tsx') && COMPONENT_NAME.test(fnName || '')) return true;
    return false;
}

export const statementSpacingRule = {
    meta: {
        type: 'layout',
        docs: {
            description: 'Unified SSOT statement spacing: require blank lines around control/return blocks, multiline declarations, and declaration-to-logic transitions while forbidding blank lines after immediate-use declarations and logger-before-throw',
        },
        fixable: 'whitespace',
        schema: [],
        messages: {
            blankLineAfterDeclaration: 'Remove the blank line between the declaration of "{{ name }}" and the following if/return/method statement.',
            blankLineAfterLogBeforeThrow: 'Remove the blank line between the logger call and the following throw statement.',
            missingBlankLine: 'Add a blank line to separate this statement block.',
        },
    },
    create(context) {
        const filename = getFilename(context);
        if (isTestFile(filename)) return {};
        const sourceCode = context.sourceCode;
        const text = sourceCode.text;

        const isUsedBy = (declaration, next) =>
            sourceCode
                .getDeclaredVariables(declaration)
                .some((variable) => variable.references.some((ref) => ref.identifier.range[0] >= next.range[0] && ref.identifier.range[1] <= next.range[1]));

        return {
            BlockStatement(node) {
                if (isDelegatedToDeclarationOrder(node, filename)) return;

                node.body.forEach((statement, index) => {
                    const next = node.body[index + 1];
                    if (!next) return;

                    const gap = text.slice(statement.range[1], next.range[0]);
                    const newlineCount = (gap.match(/\n/g) ?? []).length;
                    const hasBlankLine = gap.trim() === '' && newlineCount >= 2;
                    const targetRangeNode = next.type === 'IfStatement' ? next.test : next;
                    const immediateDeclUse = statement.type === 'VariableDeclaration' && isTargetFollowUp(next) && isUsedBy(statement, targetRangeNode);
                    const logBeforeThrow = isLoggerCallStatement(statement) && next.type === 'ThrowStatement';

                    const collapseFix = (fixer) =>
                        fixer.replaceTextRange([statement.range[1], next.range[0]], `\n${gap.slice(gap.lastIndexOf('\n') + 1)}`);

                    if (immediateDeclUse) {
                        if (hasBlankLine) {
                            context.report({
                                node: next,
                                messageId: 'blankLineAfterDeclaration',
                                data: { name: sourceCode.getDeclaredVariables(statement).map((v) => v.name).join(', ') },
                                fix: collapseFix,
                            });
                        }
                        return;
                    }

                    if (logBeforeThrow) {
                        if (hasBlankLine) {
                            context.report({ node: next, messageId: 'blankLineAfterLogBeforeThrow', fix: collapseFix });
                        }
                        return;
                    }

                    const needsBlankLine =
                        next.type === 'ReturnStatement' ||
                        CONTROL_TYPES.has(next.type) ||
                        CONTROL_TYPES.has(statement.type) ||
                        isMultilineBlockLike(statement) ||
                        isMultilineVariableDeclaration(statement) ||
                        isMultilineVariableDeclaration(next) ||
                        (statement.type === 'VariableDeclaration' && next.type !== 'VariableDeclaration');

                    if (needsBlankLine && newlineCount < 2 && gap.trim() === '') {
                        const tokenBefore = sourceCode.getTokenBefore(next, { includeComments: true });
                        context.report({
                            node: next,
                            messageId: 'missingBlankLine',
                            fix: (fixer) => fixer.insertTextAfter(tokenBefore ?? statement, '\n'),
                        });
                    }
                });
            },
        };
    },
};
export default statementSpacingRule;
