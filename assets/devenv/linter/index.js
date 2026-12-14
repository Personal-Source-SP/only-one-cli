import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
import { asyncSafetyRule } from './rules/global/async-safety.js';
import { directoryConventionsRule } from './rules/global/directory-conventions.js';
import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
import { noTrivialAssertionsRule } from './rules/global/no-trivial-assertions.js';
import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
import { controllerResponseRule } from './rules/nestjs/controller-response.js';
import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
import { reactHooksOrderRule } from './rules/nextjs/react-hooks-order.js';
import { typeConventionsRule } from './rules/nextjs/type-conventions.js';
import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
import { strictI18nRule } from './rules/i18n/strict-i18n.js';
import { presets } from './presets/index.js';

export const customRulesPlugin = {
    rules: {
        'architectural-boundaries': architecturalBoundariesRule,
        'async-safety': asyncSafetyRule,
        'directory-conventions': directoryConventionsRule,
        'interface-member-ordering': interfaceMemberOrderingRule,
        'max-params-interface': maxParamsInterfaceRule,
        'no-trivial-assertions': noTrivialAssertionsRule,
        'class-member-ordering': classMemberOrderingRule,
        'controller-response': controllerResponseRule,
        'controller-structure': controllerStructureRule,
        'no-db-coupling-in-dto': noDbCouplingInDtoRule,
        'no-db-in-controller': noDbInControllerRule,
        'no-entity-in-shared': noEntityInSharedRule,
        'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
        'no-http-in-service': noHttpInServiceRule,
        'no-types-in-service': noTypesInServiceRule,
        'no-raw-fetch-in-ui': noRawFetchInUiRule,
        'no-server-import-in-client': noServerImportInClientRule,
        'page-file-isolation': pageFileIsolationRule,
        'react-hooks-order': reactHooksOrderRule,
        'type-conventions': typeConventionsRule,
        'strict-design-tokens': strictDesignTokensRule,
        'strict-i18n': strictI18nRule,
    },
    configs: {
        presets,
    },
};

export { presets };
export default customRulesPlugin;
