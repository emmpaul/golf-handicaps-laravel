import { usePage } from '@inertiajs/react';
import { WifiOff } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { formatStoredAt } from '@/lib/format';
import { offlineSnapshot, subscribeOffline } from '@/lib/offline';
import type { StoredCopy } from '@/lib/offline';
import { cn } from '@/lib/utils';

/** La copie servie est celle de la page affichée : même chemin, même requête. */
function isCurrentPage(copy: StoredCopy | null, pageUrl: string): boolean {
    if (copy === null) {
        return false;
    }

    const url = new URL(copy.url);

    return `${url.pathname}${url.search}` === pageUrl.split('#')[0];
}

/**
 * Texte du bandeau (spec offline-mode « Bandeau hors ligne ») : « Hors ligne »
 * sans réseau, suivi de « · page du 30 oct. à 21:04 » quand la page affichée
 * vient de sa copie ; `null` en ligne.
 */
function useOfflineText(): string | null {
    const { url } = usePage();
    const { online, copy } = useSyncExternalStore(
        subscribeOffline,
        offlineSnapshot,
    );

    const fromCopy = isCurrentPage(copy, url);

    if (online && !fromCopy) {
        return null;
    }

    return fromCopy && copy?.storedAt
        ? `Hors ligne · page du ${formatStoredAt(copy.storedAt)}`
        : 'Hors ligne';
}

/**
 * L'annonce du bandeau (design D5 de polish-mobile-feel), montée une fois par
 * le layout, hors de `main` : la région reste le même nœud d'une page à
 * l'autre, éditeur compris, et vide en ligne. Le lecteur d'écran l'annonce
 * quand elle se remplit ; une région insérée déjà remplie ne l'est pas
 * toujours (VoiceOver).
 */
export function OfflineStatus() {
    return (
        <p role="status" data-slot="offline-status" className="sr-only">
            {useOfflineText()}
        </p>
    );
}

/** Ancrage de la pilule selon la barre du bas de la page. */
const PILL_ANCHOR = {
    // La barre d'onglets finit à 88 px ; `fixed` demande une place hors de
    // `main`, dont le `transform` en ferait le bloc conteneur.
    nav: 'fixed bottom-[calc(100px+var(--safe-bottom))] z-(--z-sticky-nav)',
    // Posée sur le bord haut de la barre d'enregistrement, collée ou non.
    editor: 'absolute bottom-full',
} as const;

/**
 * Le dessin du bandeau : une pilule flottante, hors ligne seulement, centrée
 * dans la colonne au-dessus de la barre du bas. Décor pour le lecteur d'écran,
 * qui a `OfflineStatus` ; hors du flux, elle ne déplace rien et laisse passer
 * les touchers. `nav` : montée par le layout ; `editor` : par `EditorSaveBar`.
 */
export function OfflinePill({ chrome }: { chrome: 'nav' | 'editor' }) {
    const text = useOfflineText();

    if (text === null) {
        return null;
    }

    return (
        <p
            aria-hidden="true"
            data-slot="offline-pill"
            className={cn(
                'pointer-events-none inset-x-(--gutter) mx-auto flex w-fit max-w-[calc(var(--column)-2*var(--gutter))] items-center gap-2 rounded-pill border border-rule bg-surface-1 px-3 py-2 font-mono text-meta-round text-ink-2 shadow-float',
                PILL_ANCHOR[chrome],
            )}
        >
            <WifiOff className="size-3.5 flex-none text-accent" />
            <span className="min-w-0">{text}</span>
        </p>
    );
}
