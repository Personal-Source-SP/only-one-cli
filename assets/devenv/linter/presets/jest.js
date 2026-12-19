export const jestPresetMeta = {
    id: 'presets/jest',
    group: 'jest',
    version: '1.0.0',
    requiredPlugins: ['eslint-plugin-jest'],
    description: 'Jest best practices and assertion safety rules (100% error)',
};

export const jestRules = {
    'jest/no-disabled-tests': 'error',
    'jest/no-focused-tests': 'error',
    'jest/no-identical-title': 'error',
    'jest/valid-expect': 'error',
    'jest/no-conditional-expect': 'error',
    'jest/expect-expect': 'error',
    'jest/prefer-to-be': 'error',
    'jest/prefer-to-have-length': 'error',
};

export const jestPreset = {
    meta: jestPresetMeta,
    groups: { jest: jestRules },
    rules: { ...jestRules },
};

export default jestPreset;
