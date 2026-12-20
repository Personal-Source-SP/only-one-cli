const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.spec\.ts$/.test(filename) || filename.includes('/_tests/');

const CONDITION_FIELD = {
    ConditionalExpression: 'test',
    DoWhileStatement: 'test',
    ForStatement: 'test',
    IfStatement: 'test',
    WhileStatement: 'test',
};
const BOUNDARY = /(Statement|Declaration|Property)$|^(Function|Arrow|Program|ClassBody|MethodDefinition)/;
const STATEMENT_CONTAINERS = new Set(['BlockStatement', 'Program', 'SwitchCase']);

/**
 * Find the statement or expression that holds the `await` in its `test` position. Stop at a statement or function boundary.
 */
function findConditionOwner(awaitNode) {
    let child = awaitNode;
    let parent = awaitNode.parent;

    while (parent) {
        const field = CONDITION_FIELD[parent.type];

        if (field && parent[field] === child) return parent;

        if (BOUNDARY.test(parent.type)) return null;

        child = parent;
        parent = parent.parent;
    }

    return null;
}

function getCalleeName(call) {
    const { callee } = call;

    if (callee.type === 'Identifier') return callee.name;

    if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') return callee.property.name;

    return null;
}

/**
 * Rule `only-one/no-await-in-condition`:
 * Disallow `await` inside `if`, `while`, `for` and ternary conditions. Store the result in a variable, then test the variable.
 * The fixer only handles `if (await x())` and `if (!(await x()))` placed directly in a block, and only when the temporary name is free.
 */
export const noAwaitInConditionRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow await in conditions; store the result in a variable first' },
        fixable: 'code',
        schema: [],
        messages: {
            awaitInCondition: 'Store the `await` result in a variable and test the variable. Do not put `await` in a condition.',
        },
    },
    create(context) {
        const filename = getFilename(context);
        if (isTestFile(filename)) return {};

        const sourceCode = context.sourceCode;
        const reservedNames = new Set();

        const isNameTaken = (ifNode, name) => {
            let scope = sourceCode.getScope(ifNode);

            while (scope) {
                if (scope.set.has(name)) return true;

                scope = scope.upper;
            }

            return false;
        };

        const buildFix = (awaitNode, ifNode) => {
            const { test, parent: container } = ifNode;
            const isNegated = test.type === 'UnaryExpression' && test.operator === '!' && test.argument === awaitNode;

            if (test !== awaitNode && !isNegated) return null;

            if (!STATEMENT_CONTAINERS.has(container.type) || awaitNode.argument.type !== 'CallExpression') return null;

            const name = getCalleeName(awaitNode.argument);
            const reservedKey = `${container.range[0]}:${name}`;

            if (!name || reservedNames.has(reservedKey) || isNameTaken(ifNode, name)) return null;

            reservedNames.add(reservedKey);

            const indent = sourceCode.lines[ifNode.loc.start.line - 1].match(/^\s*/)[0];

            return (fixer) => [
                fixer.insertTextBefore(ifNode, `const ${name} = ${sourceCode.getText(awaitNode)};\n${indent}`),
                fixer.replaceText(test, isNegated ? `!${name}` : name),
            ];
        };

        return {
            AwaitExpression(node) {
                const owner = findConditionOwner(node);

                if (!owner) return;

                const fix = owner.type === 'IfStatement' ? buildFix(node, owner) : null;

                context.report({ node, messageId: 'awaitInCondition', ...(fix ? { fix } : {}) });
            },
        };
    },
};

export default noAwaitInConditionRule;
