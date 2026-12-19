import { architecturalBoundariesRule } from './rules/architecture/architectural-boundaries.js';
import { nestjsStructureRule } from './rules/architecture/nestjs-structure.js';
import { nextjsStructureRule } from './rules/architecture/nextjs-structure.js';
import { asyncSafetyRule } from './rules/clean-code/async-safety.js';
import { noAwaitInConditionRule } from './rules/clean-code/no-await-in-condition.js';
import { noPlainCommentsRule } from './rules/clean-code/no-plain-comments.js';
import { preferIncludesRule } from './rules/clean-code/prefer-includes.js';
import { statementSpacingRule } from './rules/clean-code/statement-spacing.js';
import { memberOrderingRule } from './rules/typescript/member-ordering.js';
import { noInlineObjectTypeRule } from './rules/typescript/no-inline-object-type.js';
import { noTypeAliasRule } from './rules/typescript/no-type-alias.js';
import { noTypeAssertionRule } from './rules/typescript/no-type-assertion.js';
import { classMemberOrderingRule } from './rules/nestjs/class-member-ordering.js';
import { blueprintBaseClassesRule } from './rules/nestjs/blueprint-base-classes.js';
import { controllerConventionsRule } from './rules/nestjs/controller-conventions.js';
import { dtoLayoutRule } from './rules/nestjs/dto-layout.js';
import { enumConventionsRule } from './rules/nestjs/enum-conventions.js';
import { layerBoundariesRule } from './rules/nestjs/layer-boundaries.js';
import { noHardcodedExceptionStringRule } from './rules/nestjs/no-hardcoded-exception-string.js';
import { noTypesInServiceRule } from './rules/nestjs/no-types-in-service.js';
import { profileConventionsRule } from './rules/nestjs/profile-conventions.js';
import { appRouterConventionsRule } from './rules/nextjs/app-router-conventions.js';
import { barrelImportsRule } from './rules/nextjs/barrel-imports.js';
import { clientBoundaryRule } from './rules/nextjs/client-boundary.js';
import { declarationOrderRule } from './rules/reactjs/declaration-order.js';
import { iconButtonA11yRule } from './rules/reactjs/icon-button-a11y.js';
import { jsxSpacingRule } from './rules/reactjs/jsx-spacing.js';
import { noManualMemoRule } from './rules/reactjs/no-manual-memo.js';
import { noRawFetchInUiRule } from './rules/reactjs/no-raw-fetch-in-ui.js';
import { noDefaultExportInComponentsRule } from './rules/nextjs/no-default-export-in-components.js';
import { preferApiHooksRule } from './rules/nextjs/prefer-api-hooks.js';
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
        'nestjs-structure': nestjsStructureRule,
        'nextjs-structure': nextjsStructureRule,
        'member-ordering': memberOrderingRule,
        'no-await-in-condition': noAwaitInConditionRule,
        'no-inline-object-type': noInlineObjectTypeRule,
        'no-plain-comments': noPlainCommentsRule,
        'prefer-includes': preferIncludesRule,
        'no-type-alias': noTypeAliasRule,
        'no-type-assertion': noTypeAssertionRule,
        'statement-spacing': statementSpacingRule,
        'class-member-ordering': classMemberOrderingRule,
        'blueprint-base-classes': blueprintBaseClassesRule,
        'controller-conventions': controllerConventionsRule,
        'dto-layout': dtoLayoutRule,
        'enum-conventions': enumConventionsRule,
        'layer-boundaries': layerBoundariesRule,
        'no-hardcoded-exception-string': noHardcodedExceptionStringRule,
        'no-types-in-service': noTypesInServiceRule,
        'profile-conventions': profileConventionsRule,
        'app-router-conventions': appRouterConventionsRule,
        'barrel-imports': barrelImportsRule,
        'client-boundary': clientBoundaryRule,
        'declaration-order': declarationOrderRule,
        'icon-button-a11y': iconButtonA11yRule,
        'jsx-spacing': jsxSpacingRule,
        'no-manual-memo': noManualMemoRule,
        'no-raw-fetch-in-ui': noRawFetchInUiRule,
        'no-default-export-in-components': noDefaultExportInComponentsRule,
        'prefer-api-hooks': preferApiHooksRule,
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
