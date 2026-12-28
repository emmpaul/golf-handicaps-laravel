import { z } from 'zod';

export type ChangedFile = { path: string; lines: number };
export type RuleGroup = { rule: string; files: string[] };
export type Batch = { rule: string; files: string[] };

const CATEGORIES = [
    'bug',
    'security',
    'performance',
    'test',
    'rule',
    'other',
] as const;

const MAX_FILES = 15;
const MAX_LINES = 800;

/** Des lots d'une seule règle ; un fichier plus gros que la limite forme son propre lot. */
export function planBatches(
    files: ChangedFile[],
    groups: RuleGroup[],
): Batch[] {
    const ruleOf = (path: string): string =>
        groups.find((group) => group.files.includes(path))?.rule ?? '';
    const byRule = Map.groupBy(files, ({ path }) => ruleOf(path));

    return [...byRule].flatMap(([rule, members]) => {
        const batches: Batch[] = [];
        let lines = Infinity;

        for (const member of members) {
            const current = batches.at(-1);

            if (
                current === undefined ||
                current.files.length >= MAX_FILES ||
                lines + member.lines > MAX_LINES
            ) {
                batches.push({ rule, files: [member.path] });
                lines = member.lines;
            } else {
                current.files.push(member.path);
                lines += member.lines;
            }
        }

        return batches;
    });
}

/** Schéma d'un lot : un chemin hors de sa liste rend la sortie invalide, et la session la refait. */
export function reviewReport(files: string[]) {
    const path = z.enum(files);

    return z.object({
        files: z.array(
            z.discriminatedUnion('status', [
                z.object({ path, status: z.literal('reviewed') }),
                z.object({
                    path,
                    status: z.literal('skipped'),
                    reason: z.string().min(1),
                }),
            ]),
        ),
        findings: z.array(
            z.object({
                path,
                start_line: z.int().positive(),
                end_line: z.int().positive(),
                category: z.enum(CATEGORIES),
                severity: z.enum(['critical', 'high', 'medium', 'low']),
                content: z.string().min(1),
            }),
        ),
        impacts: z.array(z.string().min(1)),
    });
}

export type ReviewReport = z.infer<ReturnType<typeof reviewReport>>;
export type Finding = ReviewReport['findings'][number];

export type UnreadFile = { path: string; reason: string };

/** Les fichiers qu'aucune session n'a déclarés relus ; un fichier sauté n'est pas relu. */
export function unreadFiles(
    files: string[],
    reports: Pick<ReviewReport, 'files'>[],
): UnreadFile[] {
    const entries = reports.flatMap((report) => report.files);

    return files.flatMap((path) => {
        const own = entries.filter((entry) => entry.path === path);
        const reasons = own.map((entry) =>
            entry.status === 'skipped' ? entry.reason : null,
        );

        return reasons.includes(null)
            ? []
            : [{ path, reason: reasons.at(-1) ?? 'absent du rapport' }];
    });
}

/** Un bogue ou une faille bloque dès `medium` ; un test faible de même gravité, non. */
export function isBlocking({
    severity,
    category,
}: Pick<Finding, 'severity' | 'category'>): boolean {
    return (
        severity === 'critical' ||
        severity === 'high' ||
        (severity === 'medium' &&
            (category === 'bug' || category === 'security'))
    );
}
