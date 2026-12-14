const SERVER_ONLY_PATTERN = /^(?:node:)?(?:fs|path|child_process|crypto|net|tls)(?:\/|$)|^(?:server-only|prisma|@mikro-orm|typeorm|pg|mysql2|ioredis)(?:\/|$)|[/\\]server[/\\]/;

export const noServerImportInClientRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow importing Node/server-only modules inside "use client" files' },
        schema: [],
        messages: {
            noServerImportInClient: 'Cannot import server-only module "{{source}}" inside a "use client" file.',
        },
    },
    create(context) {
        let isClientFile = false;
        return {
            Program(node) {
                const first = node.body[0];
                if (
                    first &&
                    first.type === 'ExpressionStatement' &&
                    first.expression.type === 'Literal' &&
                    first.expression.value === 'use client'
                ) {
                    isClientFile = true;
                }
            },
            ImportDeclaration(node) {
                if (isClientFile && SERVER_ONLY_PATTERN.test(node.source.value)) {
                    context.report({ node, messageId: 'noServerImportInClient', data: { source: node.source.value } });
                }
            },
        };
    },
};
export default noServerImportInClientRule;
