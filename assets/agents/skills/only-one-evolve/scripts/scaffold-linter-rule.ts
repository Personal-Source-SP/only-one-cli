import fs from 'node:fs/promises';
import path from 'node:path';

export interface ScaffoldOptions {
    ruleSlug: string;
    description: string;
    astNode: string; // e.g. 'ImportDeclaration', 'CallExpression'
    stack?: 'global' | 'nextjs' | 'nestjs' | 'tests' | 'design-system' | 'i18n';
    fromFile?: string; // Optional path to harvest an existing project-local rule back into source assets
    registerManifest?: boolean; // Automatically register entry in assets/devenv/linter/manifest.json
    targetDir?: string;
}

export function generateRuleTemplate(slug: string, description: string, astNode: string): string {
    const camelName = slug.replace(/-([a-z])/g, (_, c) => c.toUpperCase()) + 'Rule';
    return `export const ${camelName} = {
    meta: {
        type: 'problem',
        docs: {
            description: '${description}',
            category: 'EvolvedRules',
        },
        schema: [],
        messages: {
            violation: 'Detected violation of rule "${slug}": ${description}.',
        },
    },
    create(context) {
        return {
            ${astNode}(node) {
                // TODO: Custom AST match logic for recurrent mistake
                const isViolated = false;
                if (isViolated) {
                    context.report({ node, messageId: 'violation' });
                }
            },
        };
    },
};
export default ${camelName};
`;
}

export async function scaffoldLinterRule(options: ScaffoldOptions): Promise<string> {
    const stack = options.stack || 'global';
    const baseDir = options.targetDir || path.join(process.cwd(), 'assets', 'devenv', 'linter', 'rules');
    const root = path.join(baseDir, stack);
    await fs.mkdir(root, { recursive: true });
    const rulePath = path.join(root, `${options.ruleSlug}.js`);
    const content = options.fromFile
        ? await fs.readFile(options.fromFile, 'utf-8')
        : generateRuleTemplate(options.ruleSlug, options.description, options.astNode);
    await fs.writeFile(rulePath, content, 'utf-8');
    if (options.registerManifest) {
        const manifestPath = path.join(path.dirname(baseDir), 'manifest.json');
        const raw = await fs.readFile(manifestPath, 'utf-8');
        const manifest = JSON.parse(raw) as { rules: Array<Record<string, unknown>> };
        const id = `${stack}/${options.ruleSlug}`;
        if (!manifest.rules.some((r) => r.id === id)) {
            const exportName = options.ruleSlug.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase()) + 'Rule';
            manifest.rules.push({
                id,
                ruleName: options.ruleSlug,
                group: stack,
                file: `${stack}/${options.ruleSlug}.js`,
                exportName,
                version: '1.0.0',
                files: ['**/*.{ts,tsx,js,jsx}'],
                needsTypeScriptParser: false,
                defaultSeverity: 'warn',
                description: options.description,
            });
            await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
        }
    }
    return rulePath;
}

if (process.argv[1] && process.argv[1].endsWith('scaffold-linter-rule.ts')) {
    if (process.argv.includes('--help') || process.argv.includes('-h')) {
        console.log(
            'Usage: npx tsx scaffold-linter-rule.ts <rule-slug> "<description>" <ASTNode> [--stack global|nextjs|nestjs|tests|design-system|i18n] [--from <project-rule.js>] [--register]',
        );
        process.exit(0);
    }
    const stackIdx = process.argv.indexOf('--stack');
    const stack = (stackIdx !== -1 ? process.argv[stackIdx + 1] : 'global') as ScaffoldOptions['stack'];
    const fromIdx = process.argv.indexOf('--from');
    const fromFile = fromIdx !== -1 ? process.argv[fromIdx + 1] : undefined;
    const registerManifest = process.argv.includes('--register');
    const slug = process.argv[2] || 'no-recurrent-error';
    const desc = process.argv[3] || 'Auto-generated rule for recurrent mistake';
    const node = process.argv[4] || 'ImportDeclaration';
    scaffoldLinterRule({ ruleSlug: slug, description: desc, astNode: node, stack, fromFile, registerManifest }).then((p) => {
        console.log(`Generated rule scaffold at: ${p}`);
    });
}
