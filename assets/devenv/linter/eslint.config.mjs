import customConfig from './eslint-rules/custom/index.mjs';
import onlyOneConfig from './eslint-rules/only-one.config.mjs';
import { presets } from './eslint-rules/presets/index.js';

export default [
    { files: ['src/**/*.{ts,tsx}'], rules: presets.global.rules },
    ...onlyOneConfig,
    ...customConfig,
];
