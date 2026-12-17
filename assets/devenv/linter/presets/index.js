export const presets = {
    global: {
        'custom/architectural-boundaries': 'error',
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'error',
        'custom/max-params-interface': 'error',
        'custom/directory-conventions': 'error',
        'custom/no-await-in-condition': 'error',
        'custom/no-blank-line-after-declaration': 'error',
        'custom/no-plain-comments': 'error',
        'custom/no-type-assertion': 'error',
        'custom/object-key-order': 'error',
        'custom/no-inline-object-type': 'error',
        'custom/no-type-alias': 'error',
    },
    nextjs: {
        'custom/page-file-isolation': 'error',
        'custom/declaration-order': 'error',
        'custom/type-conventions': 'error',
        'custom/no-raw-fetch-in-ui': 'error',
        'custom/no-server-import-in-client': 'error',
        'custom/app-colocation': 'error',
        'custom/app-parts': 'error',
        'custom/barrel-imports': 'error',
        'custom/jsx-spacing': 'error',
        'custom/no-wrapper-page': 'error',
        'custom/types-per-entity': 'error',
    },
    'react-compiler': {
        'custom/no-manual-memo': 'error',
    },
    nestjs: {
        'custom/no-db-in-controller': 'error',
        'custom/no-http-in-service': 'error',
        'custom/no-types-in-service': 'error',
        'custom/no-db-coupling-in-dto': 'error',
        'custom/no-hardcoded-exception-string': 'error',
        'custom/no-entity-in-shared': 'error',
        'custom/class-member-ordering': 'error',
        'custom/controller-response': 'error',
        'custom/controller-structure': 'error',
        'custom/dto-layout': 'error',
    },
    tests: {
        'custom/no-trivial-assertions': 'error',
        'custom/tests-folder-layout': 'error',
    },
    'typescript-core': {
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'error',
    },
    architecture: {
        'custom/architectural-boundaries': 'error',
    },
    'react-nextjs': {
        'custom/declaration-order': 'error',
        'custom/page-file-isolation': 'error',
    },
    'design-system': {
        'custom/strict-design-tokens': 'error',
    },
    i18n: {
        'custom/strict-i18n': 'error',
    },
};
export default presets;
