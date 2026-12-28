/**
 * Préfixes d'adresse rattachés à une section en plus du sien : un import ouvert
 * relève d'« Importer », la page Coups, hors de la navigation, de « Handicaps ».
 */
export const SECTION_PREFIXES: Record<string, readonly string[]> = {
    '/import': ['/imports'],
    '/handicaps': ['/strokes'],
};

/**
 * Chemin seul d'une adresse Inertia : origine, requête et fragment ignorés.
 * L'historique rend une adresse absolue après un fragment tapé à la main. La
 * base ne sert qu'à lire une adresse relative (design D2 du changement
 * `fix-tabs-login-and-bar-scale`).
 */
export function pagePath(url: string): string {
    return new URL(url, 'http://localhost').pathname;
}

/**
 * Vrai si l'adresse `url`, lue par `pagePath`, est la page de la section
 * `href` ou l'une de ses sous-pages.
 */
export function inSection(url: string, href: string): boolean {
    const path = pagePath(url);

    return [href, ...(SECTION_PREFIXES[href] ?? [])].some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    );
}
