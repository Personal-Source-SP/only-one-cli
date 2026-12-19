export const reactjsPresetMeta = {
    id: 'presets/reactjs',
    group: 'reactjs',
    version: '1.2.0',
    requiredPlugins: ['eslint-plugin-react', 'eslint-plugin-react-hooks', 'eslint-plugin-react-compiler'],
    description: 'React, React Hooks, React Compiler, arrow component definition, and JSX key hygiene rules (100% error)',
};

export const reactjsCoreRules = {
    'react/no-multi-comp': ['error', { ignoreStateless: false }],
    'react/function-component-definition': [
        'error',
        {
            namedComponents: 'arrow-function',
            unnamedComponents: 'arrow-function',
        },
    ],
    'react/jsx-key': 'error',
    'react/no-array-index-key': 'error',
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error',
    'react-compiler/react-compiler': 'error',
};

export const reactjsPreset = {
    meta: reactjsPresetMeta,
    groups: { reactjsCore: reactjsCoreRules },
    rules: { ...reactjsCoreRules },
};

export default reactjsPreset;
