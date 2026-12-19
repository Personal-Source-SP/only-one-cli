export interface GitCommandOptions {
    all?: boolean;
    force?: boolean;
    snippets?: string;
    profile?: 'bash' | 'zsh' | 'all';
}
