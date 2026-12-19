import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { preferIncludesRule } from '../../../../assets/devenv/linter/rules/clean-code/prefer-includes.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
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
                    options: [{ minCount: 3 }],
                    code: "if (status === 'idle' || status === 'completed') return null;",
                },
            ],
            invalid: [
                {
                    errors: [{ messageId: 'preferIncludes' }],
                    output: "if (['idle', 'completed'].includes(status)) return null;",
                    code: "if (status === 'idle' || status === 'completed') return null;",
                },
                {
                    errors: [{ messageId: 'preferIncludes' }],
                    output: "if (!['idle', 'completed', 'syncing'].includes(status)) return null;",
                    code: "if (status !== 'idle' && status !== 'completed' && status !== 'syncing') return null;",
                },
                {
                    errors: [{ messageId: 'preferIncludes' }],
                    output: "const ok = ['a', 'b'].includes(item.state);",
                    code: "const ok = item.state === 'a' || 'b' === item.state;",
                },
            ],
        });
    });
});
