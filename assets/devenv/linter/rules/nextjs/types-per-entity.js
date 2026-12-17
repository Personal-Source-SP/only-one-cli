import path from 'node:path';

const pascal = (kebab) =>
    kebab
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');

export const typesPerEntityRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Require <entity>.type.ts files to export only types matching the entity name' },
        schema: [],
        messages: {
            foreign: '"{{name}}" does not belong to "{{entity}}". Move it to its own entity type file.',
        },
    },
    create(context) {
        const filename = context.filename || context.getFilename?.() || '';
        const match = /[/\\]src[/\\]app[/\\].*[/\\]types[/\\]([^/\\]+)\.type\.ts$/.exec(filename);
        if (!match) return {};
        const entity = pascal(match[1]);
        const base = path.basename(filename);

        const check = (declaration) => {
            const name = declaration?.id?.name;
            if (name && !name.replace(/^I(?=[A-Z])/, '').startsWith(entity)) {
                context.report({
                    node: declaration,
                    messageId: 'foreign',
                    data: { name, entity: base },
                });
            }
        };

        return { ExportNamedDeclaration: (node) => check(node.declaration) };
    },
};

export default typesPerEntityRule;
