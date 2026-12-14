const FORBIDDEN_DTO_IMPORTS = /(@mikro-orm\/|typeorm|[/\\](?:entities|repositories|services)(?:[/\\]|$))/;

export const noDbCouplingInDtoRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow importing ORM, entities, repositories, or services inside DTOs' },
        schema: [],
        messages: {
            noDbCouplingInDto: 'DTOs must stay decoupled from entities, repositories, services, and ORM packages.',
        },
    },
    create(context) {
        const filename = context.filename.replace(/\\/g, '/');
        if (!filename.endsWith('.dto.ts') && !filename.includes('/dtos/')) return {};
        return {
            ImportDeclaration(node) {
                if (FORBIDDEN_DTO_IMPORTS.test(node.source.value)) {
                    context.report({ node, messageId: 'noDbCouplingInDto' });
                }
            },
        };
    },
};
export default noDbCouplingInDtoRule;
