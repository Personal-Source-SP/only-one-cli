import fs from 'node:fs';
import path from 'node:path';

const ALLOWED_SRC_DIRS = new Set([
    'app',
    'components',
    'config',
    'constants',
    'contexts',
    'enums',
    'hooks',
    'interfaces',
    'providers',
    'services',
    'stores',
    'styles',
    'types',
    'utils',
]);
const ALLOWED_ROUTE_SUBDIRS = new Set(['enums', 'types', 'hooks', 'components', 'constants', 'contexts', 'utils']);
const NEXT_ROUTE_FILES = new Set([
    'page.tsx',
    'page.ts',
    'layout.tsx',
    'layout.ts',
    'loading.tsx',
    'error.tsx',
    'global-error.tsx',
    'not-found.tsx',
    'template.tsx',
    'default.tsx',
    'route.ts',
]);

function isRouteDir(dir: string): boolean {
    return ['page.tsx', 'page.ts', 'layout.tsx', 'route.ts'].some((f) => fs.existsSync(path.join(dir, f)));
}

function scanAppDir(rootDir: string, dir: string, issues: string[]): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const hasPage = fs.existsSync(path.join(dir, 'page.tsx')) || fs.existsSync(path.join(dir, 'page.ts'));

    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(rootDir, full).replace(/\\/g, '/');
        if (entry.isFile() && hasPage && !NEXT_ROUTE_FILES.has(entry.name)) {
            issues.push(`Cấm đặt file phẳng cạnh page.tsx: ${rel}`);
        } else if (entry.isDirectory()) {
            if (entry.name.startsWith('(') || entry.name.startsWith('[') || isRouteDir(full)) {
                scanAppDir(rootDir, full, issues);
            } else if (hasPage && !ALLOWED_ROUTE_SUBDIRS.has(entry.name)) {
                issues.push(`Thư mục ngoài allowlist 7 subfolder trong route: ${rel}`);
            } else if (
                ALLOWED_ROUTE_SUBDIRS.has(entry.name) &&
                !fs.existsSync(path.join(full, 'index.ts')) &&
                !fs.existsSync(path.join(full, 'index.tsx'))
            ) {
                issues.push(`Thiếu index.ts trong subfolder route: ${rel}`);
            }
        }
    }
}

export function validateNextStructure(rootDir: string): string[] {
    const srcDir = path.join(rootDir, 'src');
    if (!fs.existsSync(srcDir)) return ['Thiếu thư mục bắt buộc: src/'];
    const issues: string[] = [];

    if (fs.existsSync(path.join(srcDir, 'pages'))) {
        issues.push('Cấm dùng Pages Router (src/pages). Hãy dùng App Router (src/app).');
    }
    for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
        if (entry.isDirectory() && !ALLOWED_SRC_DIRS.has(entry.name) && entry.name !== 'pages') {
            issues.push(`Thư mục ngoài blueprint: src/${entry.name}`);
        }
    }
    const appDir = path.join(srcDir, 'app');
    if (fs.existsSync(appDir)) scanAppDir(rootDir, appDir, issues);
    const testsDir = path.join(rootDir, 'tests');
    if (fs.existsSync(testsDir)) {
        for (const entry of fs.readdirSync(testsDir, { withFileTypes: true })) {
            if (entry.isFile() && /\.(test|spec)\.[tj]sx?$/.test(entry.name)) {
                issues.push(`Cấm đặt phẳng file test dưới tests/: tests/${entry.name}`);
            }
        }
    }

    return issues;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('only-one-nextjs-development/scripts/check-structure.ts')) {
    const target = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
    const issues = validateNextStructure(target);
    if (issues.length === 0) {
        console.log('OK: Cấu trúc Next.js đạt chuẩn Strict Blueprint.');
        process.exit(0);
    }
    console.error(issues.map((i) => `- ${i}`).join('\n'));
    process.exit(1);
}
