const DEFAULT_ELEMENTS = {
    button: 'Button',
    input: 'Input',
    select: 'Select',
    textarea: 'Textarea',
    table: 'Table',
};

const DEFAULT_IGNORE_PATHS = ['/components/ui/', '/src/components/ui/'];

export const noRawHtmlElementsRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Disallow raw HTML form and table elements when design system wrappers exist' },
        schema: [
            {
                type: 'object',
                properties: {
                    elements: { type: 'object', additionalProperties: { type: 'string' } },
                    ignorePaths: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            forbiddenRawElement: "Không dùng thẻ HTML thuần '<{{element}}>'. Hãy dùng wrapper '{{replacement}}'.",
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (/(\.spec|\.test)\.(tsx|jsx)$/.test(filename) || filename.includes('/_tests/')) return {};

        const options = context.options?.[0] ?? {};
        const ignorePaths = options.ignorePaths ?? DEFAULT_IGNORE_PATHS;
        if (ignorePaths.some((segment) => filename.includes(segment))) return {};

        const elements = options.elements ?? DEFAULT_ELEMENTS;

        return {
            JSXOpeningElement(node) {
                if (node.name?.type !== 'JSXIdentifier') return;
                const element = node.name.name;
                if (!Object.hasOwn(elements, element)) return;

                context.report({
                    node,
                    messageId: 'forbiddenRawElement',
                    data: { element, replacement: elements[element] },
                });
            },
        };
    },
};

export default noRawHtmlElementsRule;
