const DEFAULT_DTO_LAYERS = ['requests', 'responses'];

export const dtoLayoutRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Require DTO files under requests/ or responses/ and optional constructor on response DTOs' },
        schema: [
            {
                type: 'object',
                properties: {
                    layers: { type: 'array', items: { type: 'string' } },
                    requireResponseConstructor: { type: 'boolean' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            dtoOutsideLayout: 'Place DTO files inside `dtos/requests/` or `dtos/responses/`.',
            responseNeedsConstructor: 'Response DTO "{{name}}" must declare `constructor(data?: Partial<{{name}}>)`.',
            constructorMustBeOptional: 'Constructor of "{{name}}" may accept at most one optional parameter.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const layers = opts.layers ?? DEFAULT_DTO_LAYERS;
        const requireCtor = opts.requireResponseConstructor !== false;
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const marker = filename.lastIndexOf('/dtos/');
        if (marker === -1) return {};

        const rest = filename.slice(marker + '/dtos/'.length).split('/');
        const fileName = rest[rest.length - 1];
        if (rest.includes('_tests') || fileName === 'index.ts' || /\.(spec|test)\.ts$/.test(fileName)) return {};

        if (rest.length < 2 || !layers.includes(rest[0])) {
            return {
                Program(node) {
                    context.report({ node, messageId: 'dtoOutsideLayout' });
                },
            };
        }
        if (rest[0] !== 'responses' || !requireCtor) return {};

        return {
            ClassDeclaration(node) {
                const name = node.id?.name ?? 'Dto';
                const ctor = node.body.body.find((m) => m.type === 'MethodDefinition' && m.kind === 'constructor');
                if (!ctor) {
                    context.report({ node: node.id ?? node, messageId: 'responseNeedsConstructor', data: { name } });
                    return;
                }
                const params = ctor.value.params;
                const isOptional = (p) => p.optional === true || p.type === 'AssignmentPattern';
                if (params.length > 1 || (params.length === 1 && !isOptional(params[0]))) {
                    context.report({ node: ctor, messageId: 'constructorMustBeOptional', data: { name } });
                }
            },
        };
    },
};
export default dtoLayoutRule;
