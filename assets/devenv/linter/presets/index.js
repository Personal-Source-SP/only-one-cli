import { globalPreset, globalPresetMeta } from './global.js';
import { nestjsPreset, nestjsPresetMeta } from './nestjs.js';
import { nextjsPreset, nextjsPresetMeta } from './nextjs.js';

export const presetMeta = {
    global: globalPresetMeta,
    nestjs: nestjsPresetMeta,
    nextjs: nextjsPresetMeta,
};

export const presets = {
    global: globalPreset,
    nestjs: nestjsPreset,
    nextjs: nextjsPreset,
};

export { globalPreset, nestjsPreset, nextjsPreset };
export default presets;
