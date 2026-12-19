export const noRawUiPrimitivesRule = {
    meta: {
        type: 'problem',
        docs: {
            description:
                'Disallow runtime value imports from UI libraries (default: antd) outside custom wrapper folders; allow type-only imports',
        },
        schema: [
            {
                type: 'object',
                properties: {
                    source: { type: 'string' },
                    wrapperDir: { type: 'string' },
                    blockAll: { type: 'boolean' },
                    primitives: { type: 'object', additionalProperties: { type: 'string' } },
                    allowDirs: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbiddenPrimitive: "Không import trực tiếp '{{name}}' từ '{{source}}'. Hãy dùng wrapper '{{replacement}}'.",
            unwrappedPrimitive:
                "Không import trực tiếp component '{{name}}' từ '{{source}}'. Hãy dùng wrapper trong '{{wrapperDir}}' (hoặc tạo 'Custom{{name}}' nếu chưa có).",
        },
    },
    create(context) {
        const options = context.options[0] ?? {};
        const source = options.source ?? 'antd';
        const wrapperDir = options.wrapperDir ?? 'custom-antd';
        const blockAll = options.blockAll !== false;
        const primitives = options.primitives ?? {};
        const allowDirs = options.allowDirs ?? ['/custom-antd/'];
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');

        if (allowDirs.some((dir) => filename.includes(dir))) {
            return {};
        }

        return {
            ImportDeclaration(node) {
                if (node.source?.value !== source) return;
                if (node.importKind === 'type') return;

                for (const specifier of node.specifiers) {
                    if (specifier.type === 'ImportSpecifier' && specifier.importKind === 'type') continue;
                    if (specifier.type !== 'ImportSpecifier') {
                        if (blockAll) {
                            context.report({
                                node: specifier,
                                messageId: 'unwrappedPrimitive',
                                data: { name: specifier.local?.name ?? source, source, wrapperDir },
                            });
                        }

                        continue;
                    }

                    const name = specifier.imported?.type === 'Identifier' ? specifier.imported.name : specifier.imported?.value;
                    if (!name) continue;

                    const replacement = primitives[name];
                    if (replacement) {
                        context.report({
                            node: specifier,
                            messageId: 'forbiddenPrimitive',
                            data: { name, source, replacement },
                        });
                    } else if (blockAll) {
                        context.report({
                            node: specifier,
                            messageId: 'unwrappedPrimitive',
                            data: { name, source, wrapperDir },
                        });
                    }
                }
            },
        };
    },
};

export default noRawUiPrimitivesRule;
