const getFilename = (context) => (context.filename || context.getFilename?.() || '').replace(/\\/g, '/');
const isTestFile = (filename) => /\.spec\.ts$/.test(filename) || filename.includes('/_tests/');

const DISABLE_DIRECTIVE =
    /^\s*(eslint-disable(?:-next-line|-line)?\b|@ts-(?:ignore|nocheck|expect-error)\b|prettier-ignore\b|biome-ignore\b|oxlint-ignore\b)/;
const ALLOWED_COMMENT = /^\s*(eslint-(?!disable)|istanbul|c8 |TODO\b|\/)/;

/**
 * Rule `only-one/no-plain-comments`:
 * Disallow rule-disable directives (`eslint-disable*`, `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error`, `prettier-ignore`, etc.)
 * and plain comments. JSDoc, `TODO`, `istanbul`/`c8`, and triple-slash directives stay allowed.
 * Plain comments are autofixed by removal; disable directives are reported without autofix.
 */
export const noPlainCommentsRule = {
    meta: {
        type: 'suggestion',
        docs: { description: 'Disallow rule-disable directives and plain comments; use clear names or a JSDoc reason' },
        fixable: 'code',
        schema: [],
        messages: {
            disableDirective: 'Do not use comments to disable lint, TypeScript, or formatter rules. Fix the underlying violation instead.',
            plainComment: 'Do not use plain comments. Use a clear name, or write the reason as JSDoc.',
        },
    },
    create(context) {
        const filename = getFilename(context);
        if (isTestFile(filename)) return {};

        const sourceCode = context.sourceCode;
        const text = sourceCode.text;

        const isAllowed = (comment) => {
            if (comment.type === 'Shebang') return true;
            if (comment.type === 'Block' && comment.value.startsWith('*')) return true;

            return ALLOWED_COMMENT.test(comment.value);
        };

        const isOnlyContentOfBraces = (comment) => {
            const before = sourceCode.getTokenBefore(comment);
            const after = sourceCode.getTokenAfter(comment);

            return before?.value === '{' && after?.value === '}';
        };

        const getRemovalRange = (comment) => {
            const lineStart = text.lastIndexOf('\n', comment.range[0] - 1) + 1;
            const lineEndIndex = text.indexOf('\n', comment.range[1]);
            const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex + 1;
            const isAloneOnLines = text.slice(lineStart, comment.range[0]).trim() === '' && text.slice(comment.range[1], lineEnd).trim() === '';

            if (isAloneOnLines) return [lineStart, lineEnd];

            let start = comment.range[0];

            while (/[ \t]/.test(text[start - 1])) start -= 1;

            return [start, comment.range[1]];
        };

        return {
            Program() {
                for (const comment of sourceCode.getAllComments()) {
                    if (DISABLE_DIRECTIVE.test(comment.value)) {
                        context.report({
                            loc: comment.loc,
                            messageId: 'disableDirective',
                        });
                        continue;
                    }

                    if (isAllowed(comment)) continue;

                    const canFix = !isOnlyContentOfBraces(comment);

                    context.report({
                        loc: comment.loc,
                        messageId: 'plainComment',
                        ...(canFix ? { fix: (fixer) => fixer.removeRange(getRemovalRange(comment)) } : {}),
                    });
                }
            },
        };
    },
};

export default noPlainCommentsRule;
