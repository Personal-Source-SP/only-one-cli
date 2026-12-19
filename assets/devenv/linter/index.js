import { architecturalBoundariesRule } from './rules/architecture/architectural-boundaries.js';
import { directoryConventionsRule } from './rules/architecture/directory-conventions.js';
import { asyncSafetyRule } from './rules/clean-code/async-safety.js';
import { noAwaitInConditionRule } from './rules/clean-code/no-await-in-condition.js';
import { noPlainCommentsRule } from './rules/clean-code/no-plain-comments.js';
import { statementSpacingRule } from './rules/clean-code/statement-spacing.js';
import { memberOrderingRule } from './rules/typescript/member-ordering.js';
import { noInlineObjectTypeRule } from './rules/typescript/no-inline-object-type.js';
import { noTypeAliasRule } from './rules/typescript/no-type-alias.js';
import { noTypeAssertionRule } from './rules/typescript/no-type-assertion.js';
import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
import { controllerResponseRule } from './rules/nestjs/controller-response.js';
import { controllerStructureRule } from './rules/nestjs/controller-structure.js';
import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
import { enumConventionsRule } from './rules/nestjs/enum-conventions.js';
import { noDbCouplingInDtoRule } from './rules/nestjs/no-db-coupling-in-dto.js';
import { noDbInControllerRule } from './rules/nestjs/no-db-in-controller.js';
import { noEntityInSharedRule } from './rules/nestjs/no-entity-in-shared.js';
import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
import { noHttpInServiceRule } from './rules/nestjs/no-http-in-service.js';
import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
import { appColocationRule } from './rules/nextjs/app-colocation.js';
import { appPartsRule } from './rules/nextjs/app-parts.js';
import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
import { declarationOrderRule } from './rules/reactjs/declaration-order.js';
import { iconButtonA11yRule } from './rules/reactjs/icon-button-a11y.js';
import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
import { noDefaultExportInComponentsRule } from './rules/nextjs/no-default-export-in-components.js';
import { noServerImportInClientRule } from './rules/nextjs/no-server-import-in-client.js';
import { noUnnecessaryUseClientRule } from './rules/nextjs/no-unnecessary-use-client.js';
import { noWrapperPageRule } from './rules/nextjs/no-wrapper-page.js';
import { pageFileIsolationRule } from './rules/nextjs/page-file-isolation.js';
import { typeConventionsRule } from './rules/reactjs/type-conventions.js';
import { typesPerEntityRule } from './rules/nextjs/types-per-entity.js';
import { noTrivialAssertionsRule } from './rules/tests/no-trivial-assertions.js';
import { testsFolderLayoutRule } from './rules/tests/tests-folder-layout.js';
import { userStoryStructureRule } from './rules/tests/user-story-structure.js';
import { noRawHtmlElementsRule } from './rules/design-system/no-raw-html-elements.js';
import { noRawUiPrimitivesRule } from './rules/design-system/no-raw-ui-primitives.js';
import { strictDesignTokensRule } from './rules/design-system/strict-design-tokens.js';
import { strictI18nRule } from './rules/i18n/strict-i18n.js';
import { presetMeta, presets } from './presets/index.js';

export const customRulesPlugin = {
    rules: {
        'architectural-boundaries': architecturalBoundariesRule,
        'async-safety': asyncSafetyRule,
        'directory-conventions': directoryConventionsRule,
        'member-ordering': memberOrderingRule,
        'no-await-in-condition': noAwaitInConditionRule,
        'no-inline-object-type': noInlineObjectTypeRule,
        'no-plain-comments': noPlainCommentsRule,
        'no-type-alias': noTypeAliasRule,
        'no-type-assertion': noTypeAssertionRule,
        'statement-spacing': statementSpacingRule,
        'class-member-ordering': classMemberOrderingRule,
        'controller-response': controllerResponseRule,
        'controller-structure': controllerStructureRule,
        'dto-layout': dtoLayoutRule,
        'enum-conventions': enumConventionsRule,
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
        'icon-button-a11y': iconButtonA11yRule,
        'jsx-spacing': jsxSpacingRule,
        'no-manual-memo': noManualMemoRule,
        'no-raw-fetch-in-ui': noRawFetchInUiRule,
        'no-default-export-in-components': noDefaultExportInComponentsRule,
        'no-server-import-in-client': noServerImportInClientRule,
        'no-unnecessary-use-client': noUnnecessaryUseClientRule,
        'no-wrapper-page': noWrapperPageRule,
        'page-file-isolation': pageFileIsolationRule,
        'type-conventions': typeConventionsRule,
        'types-per-entity': typesPerEntityRule,
        'no-trivial-assertions': noTrivialAssertionsRule,
        'tests-folder-layout': testsFolderLayoutRule,
        'user-story-structure': userStoryStructureRule,
        'no-raw-html-elements': noRawHtmlElementsRule,
        'no-raw-ui-primitives': noRawUiPrimitivesRule,
        'strict-design-tokens': strictDesignTokensRule,
        'strict-i18n': strictI18nRule,
    },
    configs: {
        presets,
    },
};

export { presetMeta, presets };
export default customRulesPlugin;
