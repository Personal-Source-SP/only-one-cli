const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.spec\.ts$/.test(filename) || filename.includes('/_tests/');
const PAGE_HOOK = /(?:^|\/)src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;

const MIN_KEYS = 3;
const COMPLEX_VALUES = new Set(['ObjectExpression', 'ArrayExpression', 'FunctionExpression', 'ArrowFunctionExpression']);
const ORDER_SENSITIVE_KEYS = new Set(['order', 'orderBy']);
const ORDER_SENSITIVE_CALLS = new Set(['orderBy', 'addOrderBy']);

const getKeyName = (property) => (property.key.type === 'Identifier' ? property.key.name : String(property.key.value));

/**
 * Group 0: shorthand. Group 1: plain value. Group 2: object, array, function.
 */
function getGroup(property) {
    if (property.shorthand) return 0;

    if (property.method || COMPLEX_VALUES.has(property.value.type)) return 2;

    return 1;
}

function compareProperties(a, b) {
    const nameA = getKeyName(a);
    const nameB = getKeyName(b);

    if (nameA.length !== nameB.length) return nameA.length - nameB.length;

    if (nameA === nameB) return 0;

    return nameA < nameB ? -1 : 1;
}

/**
 * Rule `only-one/object-key-order`:
 * Object literal with 3 or more keys: shorthand first, then plain values, then object/array/function values.
 * Inside a group, shorter key name first; ties go A-Z.
 * Skip objects with a spread, computed key, getter or setter, `await` or `yield`, and objects that set a sort order (`order`, `orderBy`).
 * An object with a comment inside is reported but not fixed.
 */
export const objectKeyOrderRule = {
    meta: {
        type: 'layout',
        docs: { description: 'Order object literal keys by group, then by key name length' },
        fixable: 'code',
        schema: [],
        messages: {
            unorderedKeys: 'Key "{{ name }}" is out of order. Order: shorthand, plain value, object/array/function. Inside a group: shorter key name first, ties A-Z.',
        },
    },
    create(context) {
        const filename = getFilename(context);
        if (isTestFile(filename)) return {};

        const sourceCode = context.sourceCode;

        const isOrderSensitive = (node) => {
            const { parent } = node;

            if (parent.type === 'Property' && ORDER_SENSITIVE_KEYS.has(getKeyName(parent))) return true;

            return parent.type === 'CallExpression' && parent.callee.type === 'MemberExpression' && ORDER_SENSITIVE_CALLS.has(parent.callee.property.name);
        };

        const isSortable = (node) =>
            node.properties.length >= MIN_KEYS &&
            node.properties.every((property) => property.type === 'Property' && !property.computed && property.kind === 'init') &&
            !sourceCode.getTokens(node).some((token) => token.value === 'await' || token.value === 'yield');

        return {
            ObjectExpression(node) {
                const isPageHookReturn = PAGE_HOOK.test(filename) && node.parent?.type === 'ReturnStatement';
                if (isPageHookReturn || !isSortable(node) || isOrderSensitive(node)) return;

                const { properties } = node;
                const sorted = [...properties].sort((a, b) => getGroup(a) - getGroup(b) || compareProperties(a, b));
                const misplaced = properties.findIndex((property, index) => property !== sorted[index]);

                if (misplaced === -1) return;

                const hasComments = sourceCode.getCommentsInside(node).length > 0;

                context.report({
                    node: properties[misplaced],
                    messageId: 'unorderedKeys',
                    data: { name: getKeyName(properties[misplaced]) },
                    ...(hasComments ? {} : { fix: (fixer) => properties.map((property, index) => fixer.replaceText(property, sourceCode.getText(sorted[index]))) }),
                });
            },
        };
    },
};

export default objectKeyOrderRule;
