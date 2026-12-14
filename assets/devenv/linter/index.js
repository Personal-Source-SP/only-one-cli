import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
import { asyncSafetyRule } from './rules/global/async-safety.js';
import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
import { noDirectReturnAwaitRule } from './rules/global/no-direct-return-await.js';
import { noTrivialAssertionsRule } from './rules/global/no-trivial-assertions.js';
import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
import { noDomainTypesInTsxRule } from './rules/nextjs/no-domain-types-in-tsx.js';
import { noNestedInlineObjectTypeRule } from './rules/nextjs/no-nested-inline-object-type.js';
import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
import { propsMustBeTypeAliasRule } from './rules/nextjs/props-must-be-type-alias.js';
import { reactHooksOrderRule } from './rules/nextjs/react-hooks-order.js';
import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
import { strictI18nRule } from './rules/i18n/strict-i18n.js';
import { presets } from './presets/index.js';

export const customRulesPlugin = {
    rules: {
        'architectural-boundaries': architecturalBoundariesRule,
        'async-safety': asyncSafetyRule,
        'interface-member-ordering': interfaceMemberOrderingRule,
        'no-direct-return-await': noDirectReturnAwaitRule,
        'no-trivial-assertions': noTrivialAssertionsRule,
        'no-db-coupling-in-dto': noDbCouplingInDtoRule,
        'no-db-in-controller': noDbInControllerRule,
        'no-entity-in-shared': noEntityInSharedRule,
        'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
        'no-http-in-service': noHttpInServiceRule,
        'no-types-in-service': noTypesInServiceRule,
        'no-domain-types-in-tsx': noDomainTypesInTsxRule,
        'no-nested-inline-object-type': noNestedInlineObjectTypeRule,
        'no-raw-fetch-in-ui': noRawFetchInUiRule,
        'no-server-import-in-client': noServerImportInClientRule,
        'page-file-isolation': pageFileIsolationRule,
        'props-must-be-type-alias': propsMustBeTypeAliasRule,
        'react-hooks-order': reactHooksOrderRule,
        'strict-design-tokens': strictDesignTokensRule,
        'strict-i18n': strictI18nRule,
    },
    configs: {
        presets,
    },
};

export { presets };
export default customRulesPlugin;
