import type { SkillManifest } from '../../types.js';

export const SKILLS: SkillManifest[] = [
    // --- 0. Cross-Cutting Output Discipline ---
    {
        name: 'i-have-adhd',
        version: '0.0.1',
        description: 'Shape agent output into action-first, bounded, progress-visible responses for readers with ADHD.',
        source: 'ayghri/i-have-adhd',
        sourceType: 'skills.sh',
        skillPath: 'skills/i-have-adhd/SKILL.md',
    },

    // --- 1. Define Phase: Discovery, Grilling & Domain Modeling ---
    {
        name: 'grill-with-docs',
        version: '0.0.1',
        description: 'Conduct a grilling session that sharpens domain terminology and updates CONTEXT.md and ADRs inline.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/grill-with-docs/SKILL.md',
    },
    {
        name: 'grill-me',
        version: '0.0.1',
        description: 'Interview the user relentlessly about a plan or design until reaching shared understanding (zero file footprint).',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/productivity/grill-me/SKILL.md',
    },
    {
        name: 'sparring-partner',
        version: '0.0.1',
        description:
            'Challenge user assumptions, enforce anti-sycophancy, evaluate solutions across 5 technical vectors, and propose robust alternatives before concurring.',
        sourceType: 'local',
    },
    {
        name: 'interview-me',
        version: '0.0.1',
        description: 'Conduct a one-question-at-a-time interview extracting root needs until ~95% confidence.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/interview-me/SKILL.md',
    },
    {
        name: 'idea-refine',
        version: '0.0.1',
        description: 'Refine rough ideas and establish strict In-Scope vs Explicit Out-of-Scope boundaries.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/idea-refine/SKILL.md',
    },
    {
        name: 'domain-modeling',
        version: '0.0.1',
        description: 'Actively build and sharpen domain models, challenge glossary terms, and maintain CONTEXT.md.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/domain-modeling/SKILL.md',
    },
    {
        name: 'wait-what',
        version: '0.0.1',
        description: 'Re-pitch complex explanations in plain English using the project domain glossary.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/productivity/wait-what/SKILL.md',
    },
    {
        name: 'search-first',
        version: '0.0.1',
        description: 'Research-before-coding workflow: search npm, MCP servers, skills, and GitHub before writing custom utilities.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/search-first/SKILL.md',
    },

    // --- 2. Plan Phase: Architecture, Contracts & Task Graph ---
    {
        name: 'to-tickets',
        version: '0.0.1',
        description: 'Break plan into tracer-bullet tickets with explicit dependency blocking edges.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/to-tickets/SKILL.md',
    },
    {
        name: 'codebase-design',
        version: '0.0.1',
        description: 'Design deep modules with small interfaces at clean seams, testable through that interface.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/codebase-design/SKILL.md',
    },
    {
        name: 'api-and-interface-design',
        version: '0.0.1',
        description: "Contract-first design, Hyrum's Law, error semantics, and boundary validation.",
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/api-and-interface-design/SKILL.md',
    },
    {
        name: 'source-driven-development',
        version: '0.0.1',
        description: 'Enforce source-verified APIs and grounded documentation.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/source-driven-development/SKILL.md',
    },
    {
        name: 'doubt-driven-development',
        version: '0.0.1',
        description: 'Stress-test high-stakes design choices via CLAIM -> DOUBT -> RECONCILE loops.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/doubt-driven-development/SKILL.md',
    },
    {
        name: 'c4-diagrams',
        version: '0.0.2',
        description: 'Architecture diagrams in C4/Mermaid.',
        source: 'intent-driven-dev/skills',
        sourceType: 'skills.sh',
        skillPath: '.agents/skills/c4-diagrams/SKILL.md',
    },
    {
        name: 'gherkin-authoring',
        version: '0.0.2',
        description: 'Draft BDD Gherkin acceptance scenarios for success metrics verification.',
        source: 'intent-driven-dev/skills',
        sourceType: 'skills.sh',
        skillPath: '.agents/skills/gherkin-authoring/SKILL.md',
    },

    // --- 3. Build Phase: Incremental Implementation & Safety ---
    {
        name: 'incremental-implementation',
        version: '0.0.1',
        description: 'Implement thin vertical slices with safe defaults and rollback-friendly commits.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/incremental-implementation/SKILL.md',
    },
    {
        name: 'test-driven-development',
        version: '0.0.1',
        description: 'Beyoncé Rule, Red-Green-Refactor loop, DAMP tests, and regression guards.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/test-driven-development/SKILL.md',
    },
    {
        name: 'context-engineering',
        version: '0.0.1',
        description: 'Feed agents high-signal minimal context, negative rules, and tech skills.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/context-engineering/SKILL.md',
    },
    {
        name: 'prototype',
        version: '0.0.1',
        description: 'Build a throwaway prototype to answer an uncertain design or UI question.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/prototype/SKILL.md',
    },
    {
        name: 'wizard',
        version: '0.0.1',
        description: 'Generate interactive bash wizard for steps only humans can perform.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/wizard/SKILL.md',
    },
    {
        name: 'database-migrations',
        version: '0.0.1',
        description: 'Zero-downtime expand-contract schema migrations, concurrent indexes, batched backfills, and safe rollbacks.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/database-migrations/SKILL.md',
    },
    {
        name: 'postgres-patterns',
        version: '0.0.1',
        description: 'PostgreSQL query optimization, schema design, indexing, and RLS security patterns.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/postgres-patterns/SKILL.md',
    },

    // --- 4. Verify & Debug Phase: RCA & Recovery ---
    {
        name: 'diagnosing-bugs',
        version: '0.0.1',
        description: 'Disciplined diagnosis loop: build red test loop -> minimize -> hypothesize -> fix.',
        source: 'mattpocock/skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/engineering/diagnosing-bugs/SKILL.md',
    },
    {
        name: 'resolve-merge-conflicts',
        version: '0.0.3',
        description: 'Resolve git merge/rebase conflicts hunk by hunk based on intent.',
        source: 'warpdotdev/common-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/resolve-merge-conflicts/SKILL.md',
        aliases: ['resolving-merge-conflicts'],
    },
    {
        name: 'browser-qa',
        version: '0.0.1',
        description: 'Post-deploy Playwright UI verification: console errors, Core Web Vitals, responsive breakpoints, and axe-core a11y.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/browser-qa/SKILL.md',
    },
    {
        name: 'e2e-testing',
        version: '0.0.1',
        description: 'Playwright E2E testing patterns, Page Object Model, CI/CD artifacts, and flaky test mitigation.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/e2e-testing/SKILL.md',
    },

    // --- 5. Review & Quality Gates Phase ---
    {
        name: 'code-review-and-quality',
        version: '0.0.1',
        description: '5-axis code review, change sizing (~100 lines), and PR quality gating.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/code-review-and-quality/SKILL.md',
    },
    {
        name: 'code-simplification',
        version: '0.0.1',
        description: "Chesterton's Fence, Rule of 500, eliminate dead code and speculative wrappers.",
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/code-simplification/SKILL.md',
    },
    {
        name: 'security-and-hardening',
        version: '0.0.1',
        description: 'OWASP Top 10 prevention, auth guards, secrets audit, and 3-tier boundary validation.',
        source: 'addyosmani/agent-skills',
        sourceType: 'skills.sh',
        skillPath: 'skills/security-and-hardening/SKILL.md',
    },
    {
        name: 'react-performance',
        version: '0.0.1',
        description: 'React and Next.js performance optimization rules covering waterfalls, bundle size, SSR, and re-renders.',
        source: 'affaan-m/everything-claude-code',
        sourceType: 'skills.sh',
        skillPath: 'skills/react-performance/SKILL.md',
    },

    // --- 6. Local Project Specific Skills ---
    {
        name: 'ponytail',
        version: '0.0.1',
        description: 'Stop at the first sufficient solution rung while preserving safety.',
        source: 'DietrichGebert/ponytail',
        sourceType: 'skills.sh',
        skillPath: 'skills/ponytail/SKILL.md',
    },
    {
        name: 'karpathy-ste100-discipline',
        version: '0.0.3',
        description:
            "Enforce Andrej Karpathy's 4 Core Disciplines and 80% ASD-STE100 Aviation Technical Writing Specification for zero-slop Markdown.",
        sourceType: 'local',
    },
    {
        name: 'anti-tautology-testing',
        version: '0.0.1',
        description:
            'Enforce non-tautological, falsifiable unit and integration testing. Eliminates mock-mirroring, trivial assertions, and vacuous test suites.',
        sourceType: 'local',
    },
    {
        name: 'only-one-nestjs-development',
        version: '0.0.6',
        description: 'Use for NestJS development with selectively loaded architecture references.',
        sourceType: 'local',
    },
    {
        name: 'only-one-nextjs-development',
        version: '0.0.6',
        description: 'Use for Next.js and React development with selectively loaded references.',
        sourceType: 'local',
    },

    // --- 9. SDLC Core Skills (Converged from Workflows) ---
    {
        name: 'only-one-do',
        version: '0.0.1',
        description: 'Unified SDLC entry router using deterministic Size Classifier (trivial, small, standard, large).',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'ponytail'],
    },
    {
        name: 'only-one-idea',
        version: '0.0.17',
        description:
            'Clarify business problems, define strict scope boundaries, build domain models, update CONTEXT.md & ADRs, and produce a lean concept.md specification.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'sparring-partner', 'c4-diagrams', 'ponytail', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-plan',
        version: '0.0.21',
        description:
            'Research current code and create a focused, diff-centric implementation plan with Directory Structure, machine-readable File Changes, Unified Diffs, and Verification.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'sparring-partner', 'c4-diagrams', 'ponytail', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-apply',
        version: '0.0.20',
        description:
            'Implement tasks from an approved plan.md, debug.md, or selected findings in review.md with dependency-ordered verification.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'test-driven-development', 'ponytail'],
    },
    {
        name: 'only-one-teamwork',
        version: '0.0.1',
        description:
            'Scan active worktree-no-merge plans, partition disjoint parallel batches, and dispatch Antigravity teamwork workers to run /only-one-apply and auto-open Vietnamese PRs.',
        sourceType: 'local',
        requiredSkills: ['only-one-apply', 'only-one-pr-git'],
    },
    {
        name: 'only-one-debug',
        version: '0.0.17',
        description:
            'Perform systematic RCA in a three-section debug.md and formulate executable file-centric patch blocks with a red feedback loop.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'diagnosing-bugs', 'ponytail', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-review',
        version: '0.0.6',
        description: 'Run Hybrid Multi-Agent Review with deterministic dedup and fail-closed Skeptic Verifier (OCR optional).',
        sourceType: 'local',
        requiredSkills: ['sparring-partner', 'ponytail'],
    },
    {
        name: 'only-one-conflict',
        version: '0.0.5',
        description: 'Resolve in-progress git merge or rebase conflicts hunk by hunk based on intent without aborting.',
        sourceType: 'local',
        requiredSkills: ['resolve-merge-conflicts'],
    },
    {
        name: 'only-one-pr-git',
        version: '0.0.7',
        description: 'Create or update a GitHub PR from the current branch using validated Git state and GitHub MCP.',
        sourceType: 'local',
        requiredMcps: ['github'],
    },
    {
        name: 'only-one-clean',
        version: '0.1.2',
        description: 'Consolidate related archives, verify deep logic against codebase, and purge stale documents.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-note',
        version: '0.0.1',
        description: 'Save skill bugs, improvements, ESLint rule ideas, and trending skills from any project for /only-one-evolve.',
        sourceType: 'local',
    },
    {
        name: 'only-one-evolve',
        version: '0.0.6',
        description: 'Review notes saved by /only-one-note against the current source and apply the upgrades the user selects.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'sparring-partner', 'karpathy-ste100-discipline', 'only-one-note'],
    },
    {
        name: 'only-one-flash',
        version: '0.0.4',
        description: 'Execute small, rapid tasks with zero disk plan footprint, clean in-chat plan, and fast verification.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'ponytail', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-publish',
        version: '0.0.2',
        description:
            'Automate semantic version bumping, CHANGELOG generation, git tagging, and package publishing to GitHub Packages or npm registry.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd', 'karpathy-ste100-discipline'],
    },
    {
        name: 'only-one-agent-setup',
        version: '0.0.3',
        description:
            'Agent-First setup skill for managing AI agent assets (skills, rules, hooks, MCPs, subagents, combos) with a mandatory proposal approval gate.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
    {
        name: 'only-one-ide-setup',
        version: '0.0.2',
        description:
            'Agent-First DevEnv setup skill for syncing editor settings, extensions, and Git/shell profiles with a mandatory proposal approval gate.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
    {
        name: 'only-one-herdr-setup',
        version: '0.0.1',
        description:
            'Agent-First setup skill for installing, updating, or removing the only-one workspace layout in Herdr Desktop with a mandatory proposal approval gate.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
    {
        name: 'only-one-doctor',
        version: '0.0.2',
        description:
            'Agent-First health and security auditor checking skills drift, hooks, MCP servers, subagents, archive lint, and redacted secret leaks.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
    {
        name: 'only-one-eslint-setup',
        version: '0.0.5',
        description:
            'Agent-First ESLint v9 setup skill profiling stack, package.json, and src/ structure to sync minimal presets/ + rules/ + protected custom/ with import-only eslint.config.mjs.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
    {
        name: 'only-one-eslint-rule',
        version: '0.0.4',
        description:
            'Author or upgrade ESLint v9 rules with Config-First Decision Gate (config preset vs standalone ESM custom rule), SSOT conflict check, and Before/After approval gate.',
        sourceType: 'local',
        requiredSkills: ['i-have-adhd'],
    },
];
