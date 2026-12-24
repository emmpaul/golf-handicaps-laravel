import type { ReactNode } from 'react';
import { OfflinePill } from '@/components/offline-banner';
import { Button } from '@/components/ui/button';
import { Pending } from '@/components/ui/pending';
import { problemCountLabel } from '@/lib/round-checks';
import type { Problem } from '@/lib/round-checks';

/** Messages des contrôles, les identiques regroupés (« Case vide (×18) »). */
function groupedMessages(problems: readonly Problem[]): string[] {
    const counts = new Map<string, number>();

    for (const { message } of problems) {
        counts.set(message, (counts.get(message) ?? 0) + 1);
    }

    return [...counts].map(([message, count]) =>
        count > 1 ? `${message} (×${count})` : message,
    );
}

/**
 * Barre d'enregistrement de l'éditeur (spec `rounds`, « Barre
 * d'enregistrement de l'éditeur ») : collée en bas de l'écran, au-dessus de la
 * zone sûre, sur un dégradé du fond vers le transparent. D'abord une rangée de
 * 24 px, vide au repos pour que le bouton ne bouge pas : l'attente de
 * l'enregistrement, sinon les problèmes restants, après un point ambre, en
 * Geist 500, 13 px, ambre. Une case vidée pendant l'envoi se dit donc à la fin
 * de l'attente. Puis le bouton de 56 px, rayon 14 px, bloqué tant que la carte
 * est incohérente (fond `surface-3`, texte `ink-3`), pendant l'enregistrement
 * (`saving`, qui affiche l'attente) ou pendant une autre écriture de l'éditeur
 * (`busy`, sans attente ici). `children` : ce qui accompagne l'attente (indicateur de
 * sauvegarde d'un import). Le bouton change de fond et de texte en 300 ms et
 * s'enfonce à 0,98 en 150 ms (D8).
 * Hors ligne, la pilule « Hors ligne » est posée sur le bord haut de la barre.
 */
export function EditorSaveBar({
    problems,
    saving,
    busy = false,
    onSave,
    children,
}: {
    problems: readonly Problem[];
    saving: boolean;
    busy?: boolean;
    onSave: () => void;
    children?: ReactNode;
}) {
    return (
        <div className="sticky bottom-0 z-20 -mx-(--gutter) mt-6 flex flex-col gap-2.5 bg-linear-to-t from-bg from-70% to-bg/0 px-(--gutter-nav) pt-3.5 pb-[max(30px,var(--safe-bottom))]">
            <OfflinePill chrome="editor" />
            <div className="flex min-h-6 flex-col justify-center">
                <Pending
                    label={saving ? 'Enregistrement du round…' : null}
                    orb="save"
                />
                {problems.length > 0 && !saving ? (
                    <div className="flex items-center gap-2 text-link-13 leading-[1.3] text-accent">
                        <span
                            aria-hidden="true"
                            className="size-1.5 flex-none rounded-full bg-accent"
                        />
                        {/* Une liste nommée pour les lecteurs d'écran ; à l'œil, les messages joints par « · » (DO43). */}
                        <ul
                            aria-label="Problèmes"
                            data-testid="problem-messages"
                            className="inline"
                        >
                            {groupedMessages(problems).map((message, index) => (
                                <li key={message} className="inline">
                                    {index > 0 ? (
                                        <span aria-hidden="true">{' · '}</span>
                                    ) : null}
                                    {message}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : null}
            </div>
            <Button
                size="xl"
                className="w-full [transition:background-color_var(--dur-swap)_ease,color_var(--dur-swap)_ease,border-color_var(--dur-swap)_ease,scale_var(--dur-press)_ease-out] active:not-disabled:scale-[0.98]"
                disabled={problems.length > 0 || saving || busy}
                onClick={onSave}
            >
                {problems.length > 0
                    ? problemCountLabel(problems.length)
                    : 'Enregistrer'}
            </Button>
            {children}
        </div>
    );
}
