export const presets = {
    global: {
        'custom/architectural-boundaries': 'error',
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'error',
        'custom/no-trivial-assertions': 'error',
        'custom/max-params-interface': 'error',
        'custom/directory-conventions': 'error',
    },
    nextjs: {
        'custom/page-file-isolation': 'error',
        'custom/react-hooks-order': 'error',
        'custom/type-conventions': 'error',
        'custom/no-raw-fetch-in-ui': 'error',
        'custom/no-server-import-in-client': 'error',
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
    },
    'typescript-core': {
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'error',
    },
    architecture: {
        'custom/architectural-boundaries': 'error',
    },
    'react-nextjs': {
        'custom/react-hooks-order': 'error',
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
