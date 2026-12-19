import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { preferIncludesRule } from '../../../../assets/devenv/linter/rules/clean-code/prefer-includes.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('clean-code/prefer-includes', () => {
    it('autofixes repeated === / !== comparisons on the same subject into .includes()', () => {
        tsRuleTester.run('prefer-includes', preferIncludesRule, {
            valid: [
                "if (['idle', 'completed'].includes(status)) return null;",
                "if (status === 'idle' || role === 'admin') return null;",
                "if (status === 'idle' || status === null) return null;",
                "if (getStatus() === 'idle' || getStatus() === 'completed') return null;",
                {
                    code: "if (status === 'idle' || status === 'completed') return null;",
                    options: [{ minCount: 3 }],
                },
            ],
            invalid: [
                {
                    code: "if (status === 'idle' || status === 'completed') return null;",
                    output: "if (['idle', 'completed'].includes(status)) return null;",
                    errors: [{ messageId: 'preferIncludes' }],
                },
                {
                    code: "if (status !== 'idle' && status !== 'completed' && status !== 'syncing') return null;",
                    output: "if (!['idle', 'completed', 'syncing'].includes(status)) return null;",
                    errors: [{ messageId: 'preferIncludes' }],
                },
                {
                    code: "const ok = item.state === 'a' || 'b' === item.state;",
                    output: "const ok = ['a', 'b'].includes(item.state);",
                    errors: [{ messageId: 'preferIncludes' }],
                },
            ],
        });
    });
});
