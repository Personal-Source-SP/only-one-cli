import { cleanCodePreset, cleanCodePresetMeta } from './clean-code.js';
import { designSystemPreset, designSystemPresetMeta } from './design-system.js';
import { importsPreset, importsPresetMeta } from './imports.js';
import { jestPreset, jestPresetMeta } from './jest.js';
import { nestjsPreset, nestjsPresetMeta } from './nestjs.js';
import { nextjsPreset, nextjsPresetMeta } from './nextjs.js';
import { reactjsPreset, reactjsPresetMeta } from './reactjs.js';
import { typescriptPreset, typescriptPresetMeta } from './typescript.js';

export const presetMeta = {
    'clean-code': cleanCodePresetMeta,
    'design-system': designSystemPresetMeta,
    imports: importsPresetMeta,
    jest: jestPresetMeta,
    nestjs: nestjsPresetMeta,
    nextjs: nextjsPresetMeta,
    reactjs: reactjsPresetMeta,
    typescript: typescriptPresetMeta,
};

export const presets = {
    'clean-code': cleanCodePreset,
    'design-system': designSystemPreset,
    imports: importsPreset,
    jest: jestPreset,
    nestjs: nestjsPreset,
    nextjs: nextjsPreset,
    reactjs: reactjsPreset,
    typescript: typescriptPreset,
};

export {
    cleanCodePreset,
    designSystemPreset,
    importsPreset,
    jestPreset,
    nestjsPreset,
    nextjsPreset,
    reactjsPreset,
    typescriptPreset,
};
export default presets;
