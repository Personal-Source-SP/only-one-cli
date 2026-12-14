import path from 'node:path';

const DEFAULT_ALLOWED_SUBDIRS = ['errors', 'pagination', 'common'];
const DEFAULT_DOMAIN_CONFIG_PATTERN = '^[a-z0-9-]+-config$';

export const constantsStructureRule = {
    meta: {
        type: 'problem',
        docs: { description: 'Enforce categorized subfolders inside module constants/ directories' },
        schema: [
            {
                type: 'object',
                properties: {
                    allowedSubdirs: { type: 'array', items: { type: 'string' } },
                    domainConfigPattern: { type: 'string' },
                    moduleMarker: { type: 'string' },
                },
                additionalProperties: false,
            },
        ],
        messages: {
            requireConstantsSubfolder: 'Place constant files inside an allowed subfolder instead of constants/ root.',
            invalidConstantsSubfolder: 'Invalid constants/ subfolder "{{subDir}}".',
            requireErrorsSubfolder: 'Error definition file "{{fileName}}" must live in constants/errors/.',
            requirePaginationSubfolder: 'Pagination file "{{fileName}}" must live in constants/pagination/.',
        },
    },
    create(context) {
        const filename = (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
        if (!filename || filename === '<input>') return {};
        if (/(\.spec|\.test)\.ts$/.test(filename) || filename.includes('/_tests/')) return {};

        const opts = context.options?.[0] ?? {};
        const allowed = new Set(opts.allowedSubdirs || DEFAULT_ALLOWED_SUBDIRS);
        const configRegex = new RegExp(opts.domainConfigPattern || DEFAULT_DOMAIN_CONFIG_PATTERN);
        const marker = opts.moduleMarker || '/src/modules/';
        const markerIdx = filename.indexOf(marker);
        if (markerIdx === -1) return {};

        const match = filename.slice(markerIdx).match(/\/constants\/(.+)$/);
        if (!match || match[1] === 'index.ts') return {};

        const segments = match[1].split('/');
        const baseName = path.basename(filename);
        const report = (messageId, data = {}) => ({ Program(node) { context.report({ node, messageId, data }); } });

        if (segments.length === 1) {
            return report('requireConstantsSubfolder');
        }

        const subDir = segments[0];
        if (!allowed.has(subDir) && !configRegex.test(subDir)) {
            return report('invalidConstantsSubfolder', { subDir });
        }

        if (/(-error|\.error)\.ts$/.test(baseName) && subDir !== 'errors') {
            return report('requireErrorsSubfolder', { fileName: baseName });
        }

        if (/(pagination|paging)/i.test(baseName) && subDir !== 'pagination') {
            return report('requirePaginationSubfolder', { fileName: baseName });
        }
        return {};
    },
};
export default constantsStructureRule;
