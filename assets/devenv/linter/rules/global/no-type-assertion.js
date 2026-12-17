const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.spec\.ts$/.test(filename) || filename.includes('/_tests/');

const isConstAssertion = (typeNode) => typeNode.type === 'TSTypeReference' && typeNode.typeName?.name === 'const';
const isUnknown = (typeNode) => typeNode.type === 'TSUnknownKeyword';

/**
 * Rule `only-one/no-type-assertion`:
 * Disallow `as Type` and `<Type>value`. `as const`, `as unknown` and the chain `as unknown as Type` stay allowed.
 * The fixer only handles two safe cases: `const x = y as T` becomes `const x: T = y`, and `{...} as T` becomes `{...} satisfies T`.
 * The type checker must confirm every fix. Revert a file with git when it fails.
 */
export const noTypeAssertionRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow as Type; declare the right type at the source' },
        fixable: 'code',
        schema: [],
        messages: {
            typeAssertion: 'Do not assert `as {{ type }}`. Declare the right type at the source, or use `satisfies`.',
        },
    },
    create(context) {
        const filename = getFilename(context);
        if (isTestFile(filename)) return {};

        const sourceCode = context.sourceCode;

        const isAllowed = (node) => {
            if (node.type === 'TSTypeAssertion') return false;

            if (isConstAssertion(node.typeAnnotation) || isUnknown(node.typeAnnotation)) return true;

            return node.expression.type === 'TSAsExpression' && isUnknown(node.expression.typeAnnotation);
        };

        const buildFix = (node) => {
            if (node.type !== 'TSAsExpression') return null;

            const { parent } = node;
            const isSimpleDeclarator = parent.type === 'VariableDeclarator' && parent.init === node && parent.id.type === 'Identifier' && !parent.id.typeAnnotation;

            if (isSimpleDeclarator) {
                return (fixer) => fixer.replaceText(parent, `${parent.id.name}: ${sourceCode.getText(node.typeAnnotation)} = ${sourceCode.getText(node.expression)}`);
            }

            if (node.expression.type === 'ObjectExpression') {
                return (fixer) => fixer.replaceText(sourceCode.getTokenBefore(node.typeAnnotation), 'satisfies');
            }

            return null;
        };

        const check = (node) => {
            if (isAllowed(node)) return;

            const fix = buildFix(node);

            context.report({
                node,
                messageId: 'typeAssertion',
                data: { type: sourceCode.getText(node.typeAnnotation) },
                ...(fix ? { fix } : {}),
            });
        };

        return { TSAsExpression: check, TSTypeAssertion: check };
    },
};

export default noTypeAssertionRule;
