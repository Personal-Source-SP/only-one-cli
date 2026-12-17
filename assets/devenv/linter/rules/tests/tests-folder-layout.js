const DEFAULT_LOGIC_FOLDERS = ['helpers', 'services', 'drivers', 'processors'];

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
                },
                additionalProperties: false,
            },
        ],
        messages: {
            testsOutsideLogicFolder: 'Directory "{{testDir}}" is only allowed under: {{allowed}}.',
        },
    },
    create(context) {
        const opts = context.options?.[0] ?? {};
        const allowedFolders = opts.allowedFolders ?? DEFAULT_LOGIC_FOLDERS;
        const testDir = opts.testDirName ?? '_tests';
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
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
