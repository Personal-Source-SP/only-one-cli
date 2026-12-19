import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { userStoryStructureRule } from '../../../../assets/devenv/linter/rules/tests/user-story-structure.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        parser: tsParser,
    },
});

describe('tests/user-story-structure', () => {
    it('validates story prefix and required scenario groups', () => {
        tsRuleTester.run('user-story-structure', userStoryStructureRule, {
            valid: [
                {
                    code: `describe('US-01: Auth login', () => {
                        it('returns token on valid credentials', () => {});
                        it('throws error on invalid password', () => {});
                    });`,
                },
                {
                    code: `describe('Legacy suite', () => {
                        it('works', () => {});
                    });`,
                    options: [{ enforceStoryPrefix: false, enforceScenarios: false }],
                },
            ],
            invalid: [
                {
                    code: `describe('auth', () => {
                        it('returns token on valid credentials', () => {});
                        it('throws error on invalid password', () => {});
                    });`,
                    errors: [{ messageId: 'missingStoryPrefix' }],
                },
                {
                    code: `describe('US-02: Checkout', () => {
                        it('creates order on valid cart', () => {});
                    });`,
                    errors: [{ messageId: 'missingScenarioGroup' }],
                },
            ],
        });
    });
});
