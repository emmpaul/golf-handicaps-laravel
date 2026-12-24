import { router } from '@inertiajs/react';
import { createContext, useContext } from 'react';
import { Button } from '@/components/ui/button';
import { writeCallbacks } from '@/lib/single-write';
import type { RouteDefinition } from '@/wayfinder';

/** Libellé d'attente de chaque écriture de `/courses` (spec `loading-feedback`). */
export const COURSE_WRITE_PENDING = {
    save: 'Enregistrement de la rating…',
    remove: 'Retrait de la rating…',
    confirm: 'Confirmation de la rating…',
    relaunch: 'Relance de la recherche…',
} as const;

export type CourseWriteKind = keyof typeof COURSE_WRITE_PENDING;

/**
 * Lien d'action du bloc d'un parcours (« Relancer la recherche », « Retirer la
 * rating », « Carte SGT ») : souligné, Geist 500, 13 px, gris, 40 px de haut
 * (spec « Mise en page de la page Parcours »), 44 px de toucher : une rangée de
 * ces liens porte `gap-y-1`.
 */
export const COURSE_LINK =
    'touch-target press-dim flex min-h-10 w-fit items-center text-link-13 text-ink-2 underline underline-offset-3 disabled:cursor-not-allowed disabled:text-ink-3';

/**
 * Les écritures vues d'une ligne de `/courses`. La page n'en laisse partir
 * qu'une à la fois (`useSingleWrite`) : `busy` désactive les boutons d'envoi de
 * toutes les lignes, et `sending` ne nomme l'attente que sur la ligne qui a
 * envoyé. `visitOptions(kind)` donne les options de la visite, qui préviennent
 * la page de son départ et de son issue.
 */
export type CourseWrites = {
    sending: CourseWriteKind | null;
    busy: boolean;
    visitOptions: (
        kind: CourseWriteKind,
    ) => ReturnType<typeof writeCallbacks> & { preserveScroll: true };
};

const CourseWritesContext = createContext<CourseWrites>({
    sending: null,
    busy: false,
    visitOptions: () => ({ preserveScroll: true, ...writeCallbacks({}) }),
});

export const CourseWritesScope = CourseWritesContext.Provider;

/** Les écritures de la page, vues de la ligne qui contient l'appelant. */
export const useCourseWrites = () => useContext(CourseWritesContext);

/**
 * Bouton d'une action de la recherche (confirmer, retenir un tee, choisir un
 * candidat, relancer) : `router.post` sur l'action Wayfinder, sans perdre le
 * défilement. Pendant l'envoi, sa ligne affiche le libellé d'attente de `kind`,
 * et les boutons d'envoi de toutes les lignes sont désactivés. Le serveur
 * répond par un toast (« Rating confirmée. », « Recherche relancée. » ou le
 * refus).
 */
export function CourseAction({
    action,
    data = {},
    kind,
    label,
    accessibleName,
    appearance = 'outline',
}: {
    action: RouteDefinition<'post'>;
    data?: Record<string, string | number>;
    kind: CourseWriteKind;
    label: string;
    accessibleName: string;
    /** Bouton de 44 px, à contour ou plein, ou lien souligné (`COURSE_LINK`). */
    appearance?: 'outline' | 'filled' | 'link';
}) {
    const { busy, visitOptions } = useCourseWrites();
    const props = {
        type: 'button' as const,
        disabled: busy,
        'aria-label': accessibleName,
        onClick: () => router.post(action, data, visitOptions(kind)),
    };

    return appearance === 'link' ? (
        <button {...props} className={COURSE_LINK}>
            {label}
        </button>
    ) : (
        <Button
            {...props}
            variant={appearance === 'filled' ? 'default' : 'outline'}
            size="sm"
        >
            {label}
        </Button>
    );
}
