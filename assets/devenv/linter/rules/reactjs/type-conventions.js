const COMPONENT_NAME = /^[A-Z][A-Za-z0-9]*[a-z][A-Za-z0-9]*$/;
const WRAPPERS = new Set(['memo', 'forwardRef']);

function unwrapComponent(node) {
    if (node?.type !== 'CallExpression') return node;
    const callee = node.callee.property ?? node.callee;
    return WRAPPERS.has(callee.name) ? unwrapComponent(node.arguments[0]) : node;
}
const isFn = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node?.type);

export const typeConventionsRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Enforce Next.js TypeScript conventions for *Props, types/, and .tsx files' },
        schema: [
            {
                type: 'object',
                properties: {
                    propsMustBeInterface: { type: 'boolean' },
                    checkPropsConvention: { type: 'boolean' },
                    noDomainTypesInTsx: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            useInterface: 'Declare "{{name}}" as an interface (interface {{name}} { ... }) instead of a type alias.',
            typeName: 'Rename "{{name}}" to "I{{name}}": props interface must start with I.',
            destructure: 'Destructure props of {{component}} in its parameter list.',
            propsType: 'Type props of {{component}} as {{expected}}.',
            noDomainTypesInTsx: 'Move domain type "{{name}}" out of .tsx file into a dedicated types/ module.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const opts = context.options?.[0] ?? {};
        const checkPropsInterface = opts.propsMustBeInterface !== false;
        const checkPropsConvention = opts.checkPropsConvention !== false;
        const isTsx = filename.endsWith('.tsx');
        const checkDomainInTsx = opts.noDomainTypesInTsx !== false && isTsx;

        const checkDomainType = (node) => {
            if (checkDomainInTsx && node.id && !node.id.name.endsWith('Props')) {
                context.report({ node, messageId: 'noDomainTypesInTsx', data: { name: node.id.name } });
            }
        };
        const checkPropsName = (node) => {
            const name = node.id?.name;
            if (checkPropsConvention && name && name.endsWith('Props') && !/^I[A-Z]/.test(name)) {
                context.report({ node: node.id, messageId: 'typeName', data: { name } });
            }
        };
        const checkComponent = (id, value) => {
            const fn = unwrapComponent(value);
            if (!checkPropsConvention || !isTsx || !id || !COMPONENT_NAME.test(id.name) || !isFn(fn)) return;
            const props = fn.params[0];
            if (!props) return;
            const expected = `I${id.name}Props`;
            if (props.type !== 'ObjectPattern') {
                context.report({ node: props, messageId: 'destructure', data: { component: id.name } });
            } else if (props.typeAnnotation?.typeAnnotation?.typeName?.name !== expected) {
                context.report({ node: props, messageId: 'propsType', data: { component: id.name, expected } });
            }
        };
        const isTopLevel = (node) => node.parent?.type === 'Program' || node.parent?.type?.startsWith('Export');

        return {
            TSInterfaceDeclaration: checkPropsName,
            TSTypeAliasDeclaration(node) {
                checkPropsName(node);
                if (checkPropsInterface && isTsx && node.id && node.id.name.endsWith('Props')) {
                    context.report({ node, messageId: 'useInterface', data: { name: node.id.name } });
                }
            },
            VariableDeclaration(node) {
                if (isTopLevel(node)) node.declarations.forEach((item) => checkComponent(item.id, item.init));
            },
            FunctionDeclaration(node) {
                if (isTopLevel(node)) checkComponent(node.id, node);
            },
            'Program > TSInterfaceDeclaration, Program > ExportNamedDeclaration > TSInterfaceDeclaration': checkDomainType,
            'Program > TSTypeAliasDeclaration, Program > ExportNamedDeclaration > TSTypeAliasDeclaration': checkDomainType,
        };
    },
};
export default typeConventionsRule;
