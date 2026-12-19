export const reactjsPresetMeta = {
    id: 'presets/reactjs',
    group: 'reactjs',
    version: '1.0.0',
    requiredPlugins: [
        'eslint-plugin-react',
        'eslint-plugin-react-hooks',
        'eslint-plugin-react-compiler',
        'eslint-plugin-perfectionist',
    ],
    description: 'React, React Hooks, React Compiler, and JSX prop sorting rules (100% error)',
};

export const reactjsCoreRules = {
    'react/no-multi-comp': ['error', { ignoreStateless: false }],
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error',
    'react-compiler/react-compiler': 'error',
};

export const perfectionistRules = {
    'perfectionist/sort-jsx-props': [
        'error',
        {
            type: 'line-length',
            order: 'asc',
            customGroups: [{ groupName: 'handler', elementNamePattern: '^on[A-Z]' }],
            groups: ['unknown', 'handler'],
        },
    ],
};

export const reactjsPreset = {
    meta: reactjsPresetMeta,
    groups: { reactjsCore: reactjsCoreRules, perfectionist: perfectionistRules },
    rules: { ...reactjsCoreRules, ...perfectionistRules },
};

export default reactjsPreset;
