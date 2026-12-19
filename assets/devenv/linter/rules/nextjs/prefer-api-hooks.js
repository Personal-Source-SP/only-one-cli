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

const API_HOOK_CALLS = new Set([
    'useCustomTable',
    'useCustomList',
    'useCustomData',
    'useCustomDrawerForm',
    'useCustomModalForm',
    'useCustomDelete',
    'useCustomMutationData',
    'handleCustomMutationData',
]);

const ENDPOINT_KEYS = new Set(['resource', 'url']);

const getPropKey = (prop) => {
    if (prop.type !== 'Property' || prop.computed) return null;
    if (prop.key?.type === 'Identifier') return prop.key.name;
    if (prop.key?.type === 'Literal') return String(prop.key.value);

    return null;
};

const isHardcodedEndpointValue = (valueNode) => {
    if (valueNode?.type === 'Literal' && typeof valueNode.value === 'string') {
        return valueNode.value.trim().length > 0;
    }

    if (valueNode?.type === 'TemplateLiteral') {
        const firstRaw = valueNode.quasis?.[0]?.value?.raw ?? '';

        return firstRaw.startsWith('/');
    }

    return false;
};

const getCalleeName = (callee) => {
    if (callee?.type === 'Identifier') return callee.name;
    if (callee?.type === 'MemberExpression' && callee.property?.type === 'Identifier') {
        return callee.property.name;
    }

    return null;
};

export const preferApiHooksRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Prefer shared @hooks/api wrappers, enforce API_ENDPOINT/RESOURCE constants, forbid fake drawer/modal casts, delete via useCustomMutationData, and direct process.env reads',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    allowDirs: { type: 'array', items: { type: 'string' } },
                    allowEnvFiles: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            preferWrapperHook: 'Do not import "{{raw}}" directly from "{{source}}". Use "{{replacement}}" from "@hooks" instead.',
            noFakeFormResponse:
                'Do not cast or fake "{{target}}". Call useCustomDrawerForm / useCustomModalForm directly instead.',
            preferCustomDelete: 'Use "useCustomDelete" from "@hooks" instead of "useCustomMutationData" with method "delete".',
            hardcodedEndpoint: 'Do not hardcode "{{key}}" in "{{hook}}". Use API_ENDPOINT or RESOURCE from "@constants".',
            directProcessEnv: 'Do not read "process.env" directly. Import typed config from "@config" (src/config/env.ts).',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const opts = context.options?.[0] ?? {};
        const allowDirs = opts.allowDirs ?? ['/hooks/api/'];
        const allowEnvFiles = opts.allowEnvFiles ?? ['/config/env.ts', '/next.config.'];
        const isHookWrapperFile = allowDirs.some((dir) => filename.includes(dir));
        const isEnvFile = allowEnvFiles.some((seg) => filename.includes(seg));

        const checkAssertion = (node) => {
            if (isHookWrapperFile) return;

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
                if (isHookWrapperFile || node.importKind === 'type') return;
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
            MemberExpression(node) {
                if (isEnvFile) return;
                if (
                    node.object?.type === 'Identifier' &&
                    node.object.name === 'process' &&
                    !node.computed &&
                    node.property?.type === 'Identifier' &&
                    node.property.name === 'env'
                ) {
                    context.report({ node, messageId: 'directProcessEnv' });
                }
            },
            TSAsExpression: checkAssertion,
            CallExpression(node) {
                if (isHookWrapperFile) return;
                const calleeName = getCalleeName(node.callee);
                if (!calleeName || !API_HOOK_CALLS.has(calleeName)) return;

                const arg = node.arguments[0];
                if (arg?.type !== 'ObjectExpression') return;

                for (const prop of arg.properties) {
                    const key = getPropKey(prop);
                    if (!key) continue;

                    if (
                        calleeName === 'handleCustomMutationData' &&
                        key === 'method' &&
                        prop.value?.type === 'Literal' &&
                        prop.value.value === 'delete'
                    ) {
                        context.report({ node, messageId: 'preferCustomDelete' });
                    }

                    if (ENDPOINT_KEYS.has(key) && isHardcodedEndpointValue(prop.value)) {
                        context.report({
                            node: prop.value,
                            messageId: 'hardcodedEndpoint',
                            data: { key, hook: calleeName },
                        });
                    }
                }
            },
        };
    },
};

export default preferApiHooksRule;
