import { Pending } from '@/components/ui/pending';
import type { PendingKind } from '@/components/ui/pending';
import { cn } from '@/lib/utils';

/** Refus d'un champ : `id` pour l'`aria-describedby` du champ, `message` absent sans refus. */
export type Refusal = { id: string; message: string | undefined };

/**
 * Place réservée à l'attente et au refus d'un envoi (spec loading-feedback
 * « Attente et refus sans décalage ») : 24 px au moins, au repos aussi, soit
 * une orbe de 20 px ou une ligne de refus de 18 px. Leur arrivée ne déplace
 * donc ni bouton, ni champ, ni ligne. L'attente cache l'ancien refus. Un refus
 * de plusieurs lignes, ou deux refus, agrandissent la place. Elle remplace la
 * marge de l'endroit où elle est posée ; `className` reprend le reste.
 */
export function FormStatus({
    label,
    orb,
    refusals = [],
    className,
}: {
    label: string | null;
    orb: PendingKind;
    refusals?: readonly Refusal[];
    className?: string;
}) {
    return (
        <div
            data-slot="form-status"
            className={cn('flex min-h-6 flex-col justify-center', className)}
        >
            <Pending label={label} orb={orb} />
            {label === null
                ? refusals.map(({ id, message }) =>
                      message ? (
                          <p
                              key={id}
                              id={id}
                              role="alert"
                              className="text-body-12 text-signal"
                          >
                              {message}
                          </p>
                      ) : null,
                  )
                : null}
        </div>
    );
}
