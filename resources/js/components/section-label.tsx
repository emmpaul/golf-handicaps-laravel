import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Libellé de section (spec app-shell, D5) : Geist Mono 500, 11 px, capitales,
 * gris, 10 px au-dessus d'un filet `rule` ; une valeur à droite (compte,
 * unité) prend le même style. `tone="accent"` les met en ambre, pour un groupe
 * qui attend l'utilisateur (« À régler » de la page Parcours). Le libellé est un titre de niveau 2 : il nomme
 * la liste qu'il introduit.
 */
export function SectionLabel({
    children,
    value,
    id,
    tone = 'neutral',
}: {
    children: ReactNode;
    value?: ReactNode;
    /** Pour une liste qui se nomme par ce libellé (`aria-labelledby`). */
    id?: string;
    tone?: 'neutral' | 'accent';
}) {
    return (
        <div
            className={cn(
                'flex items-baseline justify-between gap-3 border-b border-rule pb-2.5 font-mono text-section uppercase',
                tone === 'accent' ? 'text-accent' : 'text-ink-2',
            )}
        >
            <h2 id={id} className="font-mono">
                {children}
            </h2>
            {value !== undefined && <span>{value}</span>}
        </div>
    );
}
