import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export type TerminalFailureKind = 'TS_COMPILE' | 'LINT' | 'TEST_ASSERTION' | 'TIMEOUT' | 'UNKNOWN';

const TERMINAL_SECRET_REGEX =
    /(Bearer\s+[A-Za-z0-9._-]+|sk-[a-zA-Z0-9]{16,}|ghp_[a-zA-Z0-9]{16,}|AKIA[0-9A-Z]{16}|postgres:\/\/[^:\s]+:[^@\s]+@)/g;

export function redactTerminalSecrets(text: string): string {
    return text.replace(TERMINAL_SECRET_REGEX, '[REDACTED]');
}

export function classifyTerminalFailure(rawLog: string): TerminalFailureKind {
    const clean = stripAnsiColors(rawLog);
    if (/error TS\d+/i.test(clean)) return 'TS_COMPILE';
    if (/eslint|prettier|formatting/i.test(clean)) return 'LINT';
    if (/timed?\s*out|ETIMEDOUT/i.test(clean)) return 'TIMEOUT';
    if (/AssertionError|Expected.*Received|FAIL\s+/i.test(clean)) return 'TEST_ASSERTION';
    return 'UNKNOWN';
}

export function stripAnsiColors(text: string): string {
    // ANSI escape code matching pattern
    const ansiRegex = /[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g;
    return text.replace(ansiRegex, '');
}

export function isolateFailureStackTrace(rawLog: string, maxLines = 20): string {
    const cleanText = stripAnsiColors(rawLog);
    const lines = cleanText
        .split(/\r?\n/)
        .map((l) => l.trimEnd())
        .filter((l) => l.length > 0);

    // Find first error occurrence
    const errorIndex = lines.findIndex((line) => /(?:Error|Exception|FAIL|failed):/i.test(line));
    if (errorIndex === -1) {
        return lines.slice(-maxLines).join('\n');
    }

    return lines.slice(errorIndex, errorIndex + maxLines).join('\n');
}

export function formatTerminalDigest(status: 'PASS' | 'FAIL', exitCode: number, summary: string): string {
    return [
        '### Terminal Digest',
        `- Status: ${status}`,
        `- Exit Code: ${exitCode}`,
        `- Summary: ${summary.trim()}`,
    ].join('\n');
}

export interface TestStats {
    passed: number;
    failed: number;
    total: number;
}

export function parseTestStats(rawText: string): TestStats {
    const clean = stripAnsiColors(rawText);
    const passMatch = clean.match(/(\d+)\s+passed/i);
    const failMatch = clean.match(/(\d+)\s+failed/i);
    const totalMatch = clean.match(/Tests\s+(\d+)/i) || clean.match(/Total:\s*(\d+)/i);

    const passed = passMatch ? parseInt(passMatch[1], 10) : 0;
    const failed = failMatch ? parseInt(failMatch[1], 10) : 0;
    const total = totalMatch ? parseInt(totalMatch[1], 10) : passed + failed;

    return { passed, failed, total: Math.max(total, passed + failed) };
}

export function saveTerminalLog(taskSlug: string, commandName: string, logContent: string, baseDir = process.cwd()): string {
    const safeCmd = commandName.replace(/[^a-z0-9_-]/gi, '_');
    const targetDir = join(baseDir, 'only-one/tasks', taskSlug, 'evidence/terminal');
    mkdirSync(targetDir, { recursive: true });
    const filePath = join(targetDir, `${safeCmd}.log`);
    writeFileSync(filePath, redactTerminalSecrets(stripAnsiColors(logContent)), 'utf8');
    const normalizedPath = resolve(filePath).replace(/\\/g, '/');
    return `file:///${normalizedPath.replace(/^\//, '')}`;
}
