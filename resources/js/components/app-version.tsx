import { releaseUrl, shortCommit } from '@/lib/version';

/**
 * Ligne discrète en bas de page : « v0.6.0 · 4794e1b », liée à la release
 * GitHub. Sans commit connu, la version seule ; en 0.0.0, du texte sans lien.
 * Geist Mono 500, 11 px, gris (DO45).
 * Texte petit, mais 44 px de haut à toute largeur : c'est une zone de toucher
 * sur téléphone, et la pilule « Hors ligne » ne couvre qu'elle en bas de page.
 */
export function AppVersion({
    version,
    commit,
}: {
    version: string;
    commit: string | null;
}) {
    const label =
        commit === null
            ? `v${version}`
            : `v${version} · ${shortCommit(commit)}`;
    const href = releaseUrl(version);

    return (
        <footer className="mt-auto text-center font-mono text-section tracking-normal text-ink-2">
            {href === null ? (
                <span className="inline-flex min-h-11 items-center px-2">
                    {label}
                </span>
            ) : (
                <a
                    href={href}
                    className="inline-flex min-h-11 items-center px-2 press-dim hover:underline"
                >
                    {label}
                </a>
            )}
        </footer>
    );
}
