export const presets = {
    global: {
        'custom/architectural-boundaries': 'error',
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'warn',
        'custom/no-trivial-assertions': 'warn',
        'custom/no-direct-return-await': 'warn',
    },
    nextjs: {
        'custom/page-file-isolation': 'error',
        'custom/react-hooks-order': 'warn',
        'custom/props-must-be-type-alias': 'warn',
        'custom/no-raw-fetch-in-ui': 'error',
        'custom/no-nested-inline-object-type': 'warn',
        'custom/no-domain-types-in-tsx': 'warn',
        'custom/no-server-import-in-client': 'error',
    },
    nestjs: {
        'custom/no-db-in-controller': 'error',
        'custom/no-http-in-service': 'error',
        'custom/no-types-in-service': 'warn',
        'custom/no-db-coupling-in-dto': 'error',
        'custom/no-hardcoded-exception-string': 'warn',
        'custom/no-entity-in-shared': 'error',
    },
    'typescript-core': {
        'custom/async-safety': 'error',
        'custom/interface-member-ordering': 'warn',
    },
    architecture: {
        'custom/architectural-boundaries': 'error',
    },
    'react-nextjs': {
        'custom/react-hooks-order': 'warn',
        'custom/page-file-isolation': 'error',
    },
    'design-system': {
        'custom/strict-design-tokens': 'warn',
    },
    i18n: {
        'custom/strict-i18n': 'warn',
    },
};
export default presets;
