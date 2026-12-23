import { globalIgnores, globalIgnoresMeta } from './global.js';
import { nestjsIgnores, nestjsIgnoresMeta } from './nestjs.js';
import { nextjsIgnores, nextjsIgnoresMeta } from './nextjs.js';
import { reactjsIgnores, reactjsIgnoresMeta } from './reactjs.js';

export const ignoreMeta = {
    global: globalIgnoresMeta,
    nestjs: nestjsIgnoresMeta,
    nextjs: nextjsIgnoresMeta,
    reactjs: reactjsIgnoresMeta,
};

export const ignores = {
    global: globalIgnores,
    nestjs: nestjsIgnores,
    nextjs: nextjsIgnores,
    reactjs: reactjsIgnores,
};

export { globalIgnores, nestjsIgnores, nextjsIgnores, reactjsIgnores };
export default ignores;
