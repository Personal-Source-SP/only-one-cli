import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

import { userStoryStructureRule } from '../../../../assets/devenv/linter/rules/tests/user-story-structure.js';

const tsRuleTester = new RuleTester({
    languageOptions: {
        parser: tsParser,
        ecmaVersion: 2022,
        sourceType: 'module',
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
                    options: [{ enforceScenarios: false, enforceStoryPrefix: false }],
                    code: `describe('Legacy suite', () => {
                        it('works', () => {});
                    });`,
                },
            ],
            invalid: [
                {
                    errors: [{ messageId: 'missingStoryPrefix' }],
                    code: `describe('auth', () => {
                        it('returns token on valid credentials', () => {});
                        it('throws error on invalid password', () => {});
                    });`,
                },
                {
                    errors: [{ messageId: 'missingScenarioGroup' }],
                    code: `describe('US-02: Checkout', () => {
                        it('creates order on valid cart', () => {});
                    });`,
                },
            ],
        });
    });
});
