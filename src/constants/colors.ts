import pc from 'picocolors';

export const COLORS = {
    cli: {
        example: (text: string) => pc.dim(text),
        accent: (text: string) => pc.magenta(text),
        description: (text: string) => pc.cyan(text),
        option: (text: string) => pc.bold(pc.blue(text)),
        header: (text: string) => pc.bold(pc.yellow(text)),
        command: (text: string) => pc.bold(pc.green(text)),
    },
    dim: (text: string) => pc.dim(text),
    error: (text: string) => pc.red(text),
    info: (text: string) => pc.blue(text),
    primary: (text: string) => pc.cyan(text),
    success: (text: string) => pc.green(text),
    secondary: (text: string) => pc.blue(text),
    warning: (text: string) => pc.yellow(text),

    bold: (text: string) => pc.bold(pc.cyan(text)),
} as const;
