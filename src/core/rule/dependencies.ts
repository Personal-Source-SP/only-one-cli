import { MCPS } from '@assets/mcps/index.js';
import { PACKAGES } from '@assets/packages/index.js';
import { RULES } from '@assets/rules/index.js';
import { SKILLS } from '@assets/skills/index.js';
import type { PackageManifest, RuleManifest } from '@assets/types.js';

import type { ProgramDeps } from '@/cli/deps.js';
import { AllowedToolId } from '@/constants/allowed-tools.js';

export interface PreflightValidationResult {
    valid: boolean;
    errors: string[];
}

export interface DependencyPlan {
    mcps: string[];
    skills: string[];
    packages: string[];
}

export const validateRuleDependenciesPreflight = (
    selectedRuleIds: string[],
    targetIds: AllowedToolId[],
    ruleManifests: RuleManifest[] = RULES,
    packageManifests: PackageManifest[] = PACKAGES,
    mcpManifests: { id: string }[] = MCPS,
    skillManifests: { name: string }[] = SKILLS,
): PreflightValidationResult => {
    const errors: string[] = [];

    if (targetIds.includes(AllowedToolId.Codex)) {
        errors.push(`Target 'codex' does not support rule installation. Valid rule targets: antigravity, claude, cursor`);
    }

    for (const ruleId of selectedRuleIds) {
        const rule = ruleManifests.find((r) => r.id === ruleId);
        if (!rule) {
            errors.push(`Unknown rule ID '${ruleId}'`);
            continue;
        }

        for (const targetId of targetIds) {
            if (!rule.supportedTargets.includes(targetId)) {
                errors.push(
                    `Rule '${ruleId}' does not support target '${targetId}'. Supported targets: ${rule.supportedTargets.join(', ')}`,
                );
            }
        }

        for (const pkgId of rule.requiredPackages || []) {
            const pkg = packageManifests.find((p) => p.id === pkgId);
            if (!pkg) {
                errors.push(`Rule '${ruleId}' references unknown package dependency '${pkgId}'`);
            }
        }

        for (const mcpId of rule.requiredMcps || []) {
            const mcp = mcpManifests.find((m) => m.id === mcpId);
            if (!mcp) {
                errors.push(`Rule '${ruleId}' references unknown MCP dependency '${mcpId}'`);
            }
        }

        for (const skillName of rule.requiredSkills || []) {
            const skill = skillManifests.find((s) => s.name === skillName);
            if (!skill) {
                errors.push(`Rule '${ruleId}' references unknown Skill dependency '${skillName}'`);
            }
        }
    }

    return {
        errors,
        valid: errors.length === 0,
    };
};

export const buildDeduplicatedDependencyPlan = (selectedRuleIds: string[], ruleManifests: RuleManifest[] = RULES): DependencyPlan => {
    const packages = new Set<string>();
    const mcps = new Set<string>();
    const skills = new Set<string>();

    for (const ruleId of selectedRuleIds) {
        const rule = ruleManifests.find((r) => r.id === ruleId);
        if (!rule) continue;

        (rule.requiredPackages || []).forEach((p) => packages.add(p));
        (rule.requiredMcps || []).forEach((m) => mcps.add(m));
        (rule.requiredSkills || []).forEach((s) => skills.add(s));
    }

    return {
        mcps: Array.from(mcps),
        skills: Array.from(skills),
        packages: Array.from(packages),
    };
};
