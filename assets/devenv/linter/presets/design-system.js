export const designSystemPresetMeta = {
    id: 'presets/design-system',
    group: 'design-system',
    version: '1.1.0',
    requiredPlugins: ['eslint-plugin-tailwindcss'],
    description: 'TailwindCSS class hygiene and Antd deep-import guards (100% error)',
};

export const tailwindRules = {
    'tailwindcss/classnames-order': 'error',
    'tailwindcss/no-contradicting-classname': 'error',
    'tailwindcss/no-custom-classname': 'error',
    'tailwindcss/no-arbitrary-value': 'error',
};

export const antdRules = {
    'no-restricted-imports': [
        'error',
        {
            patterns: [
                {
                    group: ['antd/lib/*', 'antd/es/*'],
                    message: "Không import sâu nội bộ Antd ('antd/lib/*', 'antd/es/*'). Hãy import trực tiếp từ 'antd'.",
                },
            ],
        },
    ],
};

export const designSystemScopedConfigs = [
    {
        files: ['**/*.{tsx,jsx}'],
        rules: antdRules,
    },
];

export const designSystemPreset = {
    meta: designSystemPresetMeta,
    groups: { tailwind: tailwindRules },
    rules: { ...tailwindRules },
    scopedConfigs: designSystemScopedConfigs,
};

export default designSystemPreset;
