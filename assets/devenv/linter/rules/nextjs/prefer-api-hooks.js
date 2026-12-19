const REFINE_HOOK_REPLACEMENTS = {
    '@refinedev/antd': {
        useDrawerForm: 'useCustomDrawerForm',
        useModalForm: 'useCustomModalForm',
        useTable: 'useCustomTable',
    },
    '@refinedev/core': {
        useList: 'useCustomList',
        useCustom: 'useCustomData',
        useCustomMutation: 'useCustomMutationData or useCustomDelete',
    },
};

const FORM_RESPONSE_TYPES = new Set(['UseCustomDrawerFormResponse', 'UseCustomModalFormResponse']);

const isDeleteMethodProp = (prop) => {
    if (prop.type !== 'Property' || prop.computed) return false;
    const key = prop.key?.type === 'Identifier' ? prop.key.name : prop.key?.value;
    if (key !== 'method') return false;

    return prop.value?.type === 'Literal' && prop.value.value === 'delete';
};

export const preferApiHooksRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Prefer shared @hooks/api wrappers over raw Refine hooks, fake drawer/modal form casts, or delete via useCustomMutationData',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    allowDirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            preferWrapperHook: 'Do not import "{{raw}}" directly from "{{source}}". Use "{{replacement}}" from "@hooks" instead.',
            noFakeFormResponse:
                'Do not cast or fake "{{target}}". Call useCustomDrawerForm / useCustomModalForm directly instead.',
            preferCustomDelete: 'Use "useCustomDelete" from "@hooks" instead of "useCustomMutationData" with method "delete".',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const allowDirs = context.options?.[0]?.allowDirs ?? ['/hooks/api/'];
        if (allowDirs.some((dir) => filename.includes(dir))) {
            return {};
        }

        const checkAssertion = (node) => {
            const typeName =
                node.typeAnnotation?.type === 'TSTypeReference' && node.typeAnnotation.typeName?.type === 'Identifier'
                    ? node.typeAnnotation.typeName.name
                    : null;
            if (!typeName || !FORM_RESPONSE_TYPES.has(typeName)) return;

            const inner = node.expression?.type === 'TSAsExpression' ? node.expression.expression : node.expression;
            if (inner?.type === 'ObjectExpression') {
                context.report({
                    node,
                    messageId: 'noFakeFormResponse',
                    data: { target: typeName },
                });
            }
        };

        return {
            ImportDeclaration(node) {
                if (node.importKind === 'type') return;
                const map = REFINE_HOOK_REPLACEMENTS[node.source?.value];
                if (!map) return;

                for (const specifier of node.specifiers) {
                    if (specifier.type !== 'ImportSpecifier' || specifier.importKind === 'type') continue;
                    const name = specifier.imported?.type === 'Identifier' ? specifier.imported.name : specifier.imported?.value;
                    const replacement = name ? map[name] : undefined;
                    if (!replacement) continue;

                    context.report({
                        node: specifier,
                        messageId: 'preferWrapperHook',
                        data: { raw: name, source: node.source.value, replacement },
                    });
                }
            },
            TSAsExpression: checkAssertion,
            CallExpression(node) {
                const isMutationCall =
                    node.callee?.type === 'MemberExpression' &&
                    node.callee.property?.type === 'Identifier' &&
                    node.callee.property.name === 'handleCustomMutationData';
                if (!isMutationCall) return;

                const arg = node.arguments[0];
                if (arg?.type === 'ObjectExpression' && arg.properties.some(isDeleteMethodProp)) {
                    context.report({ node, messageId: 'preferCustomDelete' });
                }
            },
        };
    },
};

export default preferApiHooksRule;
