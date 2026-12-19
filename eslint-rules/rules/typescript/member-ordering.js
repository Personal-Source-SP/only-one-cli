const HANDLER_NAME = /^on[A-Z]/;
const PAGE_HOOK = /(?:^|\/)src\/app\/.*\/hooks\/use[^/]*\.tsx?$/;
const NESTJS_CLASS_ORDER_FILE = /(?:^|\/).*\.(?:service|controller|entity)\.ts$/;
const COMPLEX_FN_TYPES = new Set(['TSFunctionType', 'ArrowFunctionExpression', 'FunctionExpression']);
const ORDER_SENSITIVE_KEYS = new Set(['order', 'orderBy']);
const ORDER_SENSITIVE_CALLS = new Set(['orderBy', 'addOrderBy']);

const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');

function getKeyName(node) {
    if (node.type === 'JSXAttribute') return node.name?.name || '';
    if (!node.key) return '';
    if (node.key.type === 'Identifier') return node.key.name;
    if (node.key.type === 'Literal') return String(node.key.value);

    return '';
}

function getNormalizedLength(node, sourceCode) {
    return sourceCode
        .getText(node)
        .split('\n')
        .map((line) => line.trim())
        .join(' ').length;
}

function isOptionalMember(node) {
    if (node.optional) return true;
    if (Array.isArray(node.decorators)) {
        return node.decorators.some((d) => {
            const name = d.expression?.callee?.name || d.expression?.name || '';

            return name.endsWith('Optional');
        });
    }

    return false;
}

function isFunctionMember(node) {
    if (node.type === 'TSMethodSignature' || node.method === true) return true;
    if (node.typeAnnotation?.typeAnnotation && COMPLEX_FN_TYPES.has(node.typeAnnotation.typeAnnotation.type)) return true;
    if (node.value && COMPLEX_FN_TYPES.has(node.value.type)) return true;

    return false;
}

function getRank(node) {
    const name = getKeyName(node);
    const optional = isOptionalMember(node) ? 1 : 0;

    if (HANDLER_NAME.test(name)) return 4 + optional;
    if (isFunctionMember(node)) return 2 + optional;

    return optional;
}

function isOrderSensitiveObject(node) {
    const { parent } = node;
    if (parent?.type === 'Property' && ORDER_SENSITIVE_KEYS.has(getKeyName(parent))) return true;

    return (
        parent?.type === 'CallExpression' &&
        parent.callee?.type === 'MemberExpression' &&
        ORDER_SENSITIVE_CALLS.has(parent.callee.property?.name)
    );
}

export const memberOrderingRule = {
    meta: {
        type: 'layout',
        docs: {
            description:
                'Unified SSOT ordering for interfaces, types, classes/DTOs, object literals, and JSX props (data -> function, required -> optional -> handler, shortest -> longest)',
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
            invalidMemberOrder:
                'Member "{{name}}" is out of order. Order: variable -> function, required -> optional -> handler, shortest -> longest.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const ignoreSet = new Set(opts.ignoreInterfaces || []);
        const sortByLength = opts.sortByLength !== false;
        const filename = getFilename(context);
        const sourceCode = context.sourceCode;

        const checkList = (items, allowFix = true) => {
            if (!items || items.length < 2) return;

            const metrics = items.map((node, idx) => ({
                node,
                idx,
                rank: getRank(node),
                len: sortByLength ? getNormalizedLength(node, sourceCode) : 0,
            }));
            const sorted = [...metrics].sort((a, b) => a.rank - b.rank || a.len - b.len || a.idx - b.idx);
            const misplacedIdx = metrics.findIndex((m, idx) => m.node !== sorted[idx].node);

            if (misplacedIdx === -1) return;

            const violation = metrics[misplacedIdx].node;
            context.report({
                node: violation,
                messageId: 'invalidMemberOrder',
                data: { name: getKeyName(violation) || 'member' },
                ...(allowFix && sourceCode && items.every((p) => Array.isArray(p.range))
                    ? {
                          fix: (fixer) =>
                              items.flatMap((item, idx) => {
                                  if (item === sorted[idx].node) return [];
                                  const targetText = sourceCode.getText(item);
                                  const srcText = sourceCode.getText(sorted[idx].node);
                                  const targetSep = targetText.match(/[;,]\s*$/)?.[0] ?? '';
                                  const srcCore = srcText.replace(/[;,]\s*$/, '');

                                  return [fixer.replaceText(item, `${srcCore}${targetSep}`)];
                              }),
                      }
                    : {}),
            });
        };

        return {
            TSInterfaceDeclaration(node) {
                if (node.id?.name && ignoreSet.has(node.id.name)) return;
                checkList(node.body.body.filter((m) => m.type === 'TSPropertySignature' || m.type === 'TSMethodSignature'));
            },
            TSTypeLiteral(node) {
                checkList(node.members.filter((m) => m.type === 'TSPropertySignature' || m.type === 'TSMethodSignature'));
            },
            ClassBody(node) {
                if (NESTJS_CLASS_ORDER_FILE.test(filename)) return;
                checkList(node.body.filter((m) => m.type === 'PropertyDefinition'));
            },
            ObjectExpression(node) {
                if (PAGE_HOOK.test(filename) && node.parent?.type === 'ReturnStatement') return;
                if (isOrderSensitiveObject(node)) return;
                const sortable =
                    node.properties.length >= 2 &&
                    node.properties.every((p) => p.type === 'Property' && !p.computed && p.kind === 'init') &&
                    !sourceCode.getTokens(node).some((t) => t.value === 'await' || t.value === 'yield');
                if (!sortable) return;
                checkList(node.properties, sourceCode.getCommentsInside(node).length === 0);
            },
            JSXOpeningElement(node) {
                if (node.attributes.some((a) => a.type === 'JSXSpreadAttribute')) return;
                checkList(node.attributes.filter((a) => a.type === 'JSXAttribute'));
            },
        };
    },
};

export default memberOrderingRule;
