const nameOf = (name) => (name.type === 'JSXIdentifier' ? name.name : undefined);

export const noWrapperPageRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow client page.tsx files that only wrap a component imported from ./components' },
        schema: [],
        messages: {
            wrapper: 'page.tsx only renders components imported from ./components. Move the main component directly into page.tsx.',
        },
    },
    create(context) {
        const filename = context.filename || context.getFilename?.() || '';
        if (!/[/\\]page\.tsx$/.test(filename)) return {};
        const fromComponents = new Set();
        const tags = new Set();
        let isClient = false;

        return {
            ExpressionStatement(node) {
                if (node.directive === 'use client') isClient = true;
            },
            ImportDeclaration(node) {
                if (!/^\.\/components(\/|$)/.test(node.source.value)) return;
                node.specifiers.forEach((item) => fromComponents.add(item.local.name));
            },
            JSXOpeningElement(node) {
                const name = nameOf(node.name);
                if (name) tags.add(name);
            },
            'Program:exit'(program) {
                if (!isClient || tags.size === 0) return;
                if ([...tags].every((tag) => fromComponents.has(tag))) {
                    context.report({ node: program, messageId: 'wrapper' });
                }
            },
        };
    },
};

export default noWrapperPageRule;
