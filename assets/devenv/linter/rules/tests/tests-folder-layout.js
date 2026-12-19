const DEFAULT_LOGIC_FOLDERS = ['helpers', 'services', 'drivers', 'processors'];
const DEFAULT_TEST_CATEGORIES = ['components', 'hooks', 'utils', 'services', 'stores', 'pages', 'e2e'];

export const testsFolderLayoutRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Only allow _tests folders under configured logic directories' },
        schema: [
            {
                type: 'object',
                properties: {
                    allowedFolders: { type: 'array', items: { type: 'string' } },
                    testDirName: { type: 'string' },
                    allowedTestCategories: { type: 'array', items: { type: 'string' } },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            testsOutsideLogicFolder: 'Directory "{{testDir}}" is only allowed under: {{allowed}}.',
            flatFrontendTestFile: 'Do not place test files directly under tests/. Move into a category subfolder: {{categories}}.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const allowedFolders = opts.allowedFolders ?? DEFAULT_LOGIC_FOLDERS;
        const testDir = opts.testDirName ?? '_tests';
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        const categories = opts.allowedTestCategories ?? DEFAULT_TEST_CATEGORIES;
        if (/(?:^|\/)(?:tests|__tests__)\/[^/]+\.(?:test|spec)\.[tj]sx?$/.test(filename)) {
            return {
                Program(node) {
                    context.report({
                        node,
                        messageId: 'flatFrontendTestFile',
                        data: { categories: categories.join(', ') },
                    });
                },
            };
        }
        const parts = filename.split('/');
        const testsIndex = parts.indexOf(testDir);
        if (testsIndex === -1) return {};

        const srcIndex = parts.lastIndexOf('src');
        const ancestors = parts.slice(srcIndex + 1, testsIndex);
        if (ancestors.some((part) => allowedFolders.includes(part))) return {};

        return {
            Program(node) {
                context.report({
                    node,
                    messageId: 'testsOutsideLogicFolder',
                    data: { testDir, allowed: allowedFolders.join(', ') },
                });
            },
        };
    },
};
export default testsFolderLayoutRule;
