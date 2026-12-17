import { architecturalBoundariesRule } from './rules/global/architectural-boundaries.js';
import { asyncSafetyRule } from './rules/global/async-safety.js';
import { directoryConventionsRule } from './rules/global/directory-conventions.js';
import { interfaceMemberOrderingRule } from './rules/global/interface-member-ordering.js';
import { maxParamsInterfaceRule } from './rules/global/max-params-interface.js';
import { noAwaitInConditionRule } from './rules/global/no-await-in-condition.js';
import { noBlankLineAfterDeclarationRule } from './rules/global/no-blank-line-after-declaration.js';
import { noInlineObjectTypeRule } from './rules/global/no-inline-object-type.js';
import { noPlainCommentsRule } from './rules/global/no-plain-comments.js';
import { noTypeAliasRule } from './rules/global/no-type-alias.js';
import { noTypeAssertionRule } from './rules/global/no-type-assertion.js';
import { objectKeyOrderRule } from './rules/global/object-key-order.js';
import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
import { controllerResponseRule } from './rules/nestjs/controller-response.js';
import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
import { appColocationRule } from './rules/nextjs/app-colocation.js';
import { appPartsRule } from './rules/nextjs/app-parts.js';
import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
import { declarationOrderRule } from './rules/nextjs/declaration-order.js';
import { jsxSpacingRule } from './rules/nextjs/jsx-spacing.js';
import { noManualMemoRule } from './rules/nextjs/no-manual-memo.js';
import { noRawFetchInUiRule } from './rules/nextjs/no-raw-fetch-in-ui.js';
import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
import { typeConventionsRule } from './rules/nextjs/type-conventions.js';
import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js';
import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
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
        'no-await-in-condition': noAwaitInConditionRule,
        'no-blank-line-after-declaration': noBlankLineAfterDeclarationRule,
        'no-inline-object-type': noInlineObjectTypeRule,
        'no-plain-comments': noPlainCommentsRule,
        'no-type-alias': noTypeAliasRule,
        'no-type-assertion': noTypeAssertionRule,
        'object-key-order': objectKeyOrderRule,
        'class-member-ordering': classMemberOrderingRule,
        'controller-response': controllerResponseRule,
        'controller-structure': controllerStructureRule,
        'dto-layout': dtoLayoutRule,
        'no-db-coupling-in-dto': noDbCouplingInDtoRule,
        'no-db-in-controller': noDbInControllerRule,
        'no-entity-in-shared': noEntityInSharedRule,
        'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
        'no-http-in-service': noHttpInServiceRule,
        'no-types-in-service': noTypesInServiceRule,
        'app-colocation': appColocationRule,
        'app-parts': appPartsRule,
        'barrel-imports': barrelImportsRule,
        'declaration-order': declarationOrderRule,
        'jsx-spacing': jsxSpacingRule,
        'no-manual-memo': noManualMemoRule,
        'no-raw-fetch-in-ui': noRawFetchInUiRule,
        'no-server-import-in-client': noServerImportInClientRule,
        'no-wrapper-page': noWrapperPageRule,
        'page-file-isolation': pageFileIsolationRule,
        'type-conventions': typeConventionsRule,
        'types-per-entity': typesPerEntityRule,
        'no-trivial-assertions': noTrivialAssertionsRule,
        'tests-folder-layout': testsFolderLayoutRule,
        'strict-design-tokens': strictDesignTokensRule,
        'strict-i18n': strictI18nRule,
    },
    configs: {
        presets,
    },
};

export { presets };
export default customRulesPlugin;
