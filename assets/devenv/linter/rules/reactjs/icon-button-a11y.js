const DEFAULT_BUTTON_COMPONENTS = ['Button'];
const ACCESSIBLE_ATTRS = new Set(['aria-label', 'aria-labelledby', 'title']);
const ICON_NAME_PATTERN = /(Icon|Outlined|Filled|TwoTone)$|^svg$/;

const hasNonEmptyAttrValue = (attr) => {
    if (!attr.value) return false;
    if (attr.value.type === 'Literal') return typeof attr.value.value === 'string' && attr.value.value.trim().length > 0;
    if (attr.value.type === 'JSXExpressionContainer') {
        const expr = attr.value.expression;
        if (expr.type === 'Literal') return typeof expr.value === 'string' && expr.value.trim().length > 0;
        return expr.type !== 'JSXEmptyExpression' && expr.type !== 'Identifier' ? true : expr.name !== 'undefined';
    }
    return false;
};

const hasAccessibleAttr = (attrs) =>
    attrs.some((attr) => attr.type === 'JSXSpreadAttribute' || (ACCESSIBLE_ATTRS.has(attr.name?.name) && hasNonEmptyAttrValue(attr)));

const hasIconProp = (attrs) => attrs.some((attr) => attr.type === 'JSXAttribute' && attr.name?.name === 'icon');

const hasVisibleText = (children) =>
    children.some((child) => {
        if (child.type === 'JSXText') return child.value.trim().length > 0;
        if (child.type === 'JSXExpressionContainer') return child.expression.type !== 'JSXEmptyExpression';
        return false;
    });

const hasOnlyIconChild = (children) => {
    const elements = children.filter((child) => child.type === 'JSXElement');
    if (elements.length === 0) return false;
    return elements.every((el) => {
        const name = el.openingElement.name?.type === 'JSXIdentifier' ? el.openingElement.name.name : '';
        return ICON_NAME_PATTERN.test(name);
    });
};

export const iconButtonA11yRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Require aria-label, aria-labelledby, or title on icon-only buttons' },
        schema: [
            {
                type: 'object',
                properties: {
                    buttonComponents: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            missingIconButtonLabel: 'Icon-only button must include an accessible label (aria-label, aria-labelledby, or title).',
        },
    },
    create(context) {
        const buttonComponents = new Set(context.options?.[0]?.buttonComponents ?? DEFAULT_BUTTON_COMPONENTS);

        return {
            JSXElement(node) {
                const name = node.openingElement.name?.type === 'JSXIdentifier' ? node.openingElement.name.name : '';
                const isNativeButton = name === 'button';
                const isCustomButton = buttonComponents.has(name);
                if (!isNativeButton && !isCustomButton) return;

                const attrs = node.openingElement.attributes;
                if (hasAccessibleAttr(attrs) || hasVisibleText(node.children)) return;

                const isIconOnly = isNativeButton ? hasOnlyIconChild(node.children) : hasIconProp(attrs) || hasOnlyIconChild(node.children);
                if (isIconOnly) {
                    context.report({ node: node.openingElement, messageId: 'missingIconButtonLabel' });
                }
            },
        };
    },
};

export default iconButtonA11yRule;
