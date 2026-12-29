import { useForm } from '@inertiajs/react';
import { useId } from 'react';
import type { FormEvent, ReactNode } from 'react';
import {
    destroy,
    update,
} from '@/actions/App/Http/Controllers/CourseRatingController';
import {
    COURSE_LINK,
    COURSE_WRITE_PENDING,
    useCourseWrites,
} from '@/components/courses/course-action';
import { FormStatus } from '@/components/form-status';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { courseLabel } from '@/lib/courses';
import { formatTenths } from '@/lib/format';

/**
 * Saisie, correction ou retrait de la rating d'un parcours et de ses tees
 * (spec `course-ratings`). Un `useForm` par ligne ouverte : sa saisie et ses
 * erreurs ne touchent qu'elle, et un nouvel envoi efface les erreurs du
 * précédent. Pendant une écriture de la page, d'où qu'elle vienne, ses boutons
 * d'envoi sont désactivés, donc Entrée n'envoie rien (design D4). Le serveur
 * contrôle les bornes et renvoie « Rating entre 40,0 et 90,0 » ou « Slope entre
 * 55 et 155 » sous le champ en cause. « Retirer la rating » n'apparaît que sur
 * une ligne qui a une rating, sans confirmation : une nouvelle saisie défait le
 * retrait. Sa région d'attente est celle de la ligne : elle dit aussi l'attente
 * d'une action de la recherche (`CourseAction`). Mise en page du design :
 * « RATING », « SLOPE » et « Enregistrer » sur une rangée de 48 px, la place
 * réservée à l'attente et aux refus (`FormStatus`), puis les liens d'action
 * soulignés (`links`, puis « Retirer la rating »).
 */
export function ManualRatingForm({
    courseName,
    tees,
    ratingT,
    slope,
    links,
}: {
    courseName: string;
    tees: string;
    ratingT: number | null;
    slope: number | null;
    /** Liens d'action placés avant « Retirer la rating » (« Relancer la recherche »). */
    links: ReactNode;
}) {
    // « BETHPAGE BLACK / Red » : nomme les champs d'un parcours parmi les autres.
    const course = courseLabel({ courseName, tees });
    const ratingId = useId();
    const slopeId = useId();
    const ratingErrorId = useId();
    const slopeErrorId = useId();
    const form = useForm({
        courseName,
        tees,
        rating: ratingT === null ? '' : formatTenths(ratingT),
        slope: slope === null ? '' : String(slope),
    });
    const rated = ratingT !== null && slope !== null;
    const { sending, busy, visitOptions } = useCourseWrites();

    function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        // Une ancienne erreur ne reste pas à côté de l'attente du nouvel envoi.
        form.clearErrors();
        form.transform((data) => data);
        form.submit(update(), visitOptions('save'));
    }

    function remove() {
        form.clearErrors();
        form.transform((data) => ({
            courseName: data.courseName,
            tees: data.tees,
        }));
        form.submit(destroy(), visitOptions('remove'));
    }

    return (
        <form onSubmit={save} className="mt-3.5 flex flex-col">
            <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <Field
                    className="min-w-0 gap-1.5"
                    data-invalid={form.errors.rating ? true : undefined}
                >
                    <FieldLabel htmlFor={ratingId}>Rating</FieldLabel>
                    <Input
                        id={ratingId}
                        name="rating"
                        inputMode="decimal"
                        autoComplete="off"
                        className="px-3 font-mono"
                        aria-label={`Rating de ${course}`}
                        aria-invalid={form.errors.rating ? true : undefined}
                        aria-describedby={
                            form.errors.rating ? ratingErrorId : undefined
                        }
                        value={form.data.rating}
                        onChange={(event) =>
                            form.setData('rating', event.target.value)
                        }
                        placeholder="ex. 71,4"
                    />
                </Field>
                <Field
                    className="min-w-0 gap-1.5"
                    data-invalid={form.errors.slope ? true : undefined}
                >
                    <FieldLabel htmlFor={slopeId}>Slope</FieldLabel>
                    <Input
                        id={slopeId}
                        name="slope"
                        inputMode="numeric"
                        autoComplete="off"
                        className="px-3 font-mono"
                        aria-label={`Slope de ${course}`}
                        aria-invalid={form.errors.slope ? true : undefined}
                        aria-describedby={
                            form.errors.slope ? slopeErrorId : undefined
                        }
                        value={form.data.slope}
                        onChange={(event) =>
                            form.setData('slope', event.target.value)
                        }
                        placeholder="ex. 144"
                    />
                </Field>
                <Button
                    type="submit"
                    className="px-3.5 text-label-14"
                    disabled={busy}
                >
                    Enregistrer
                </Button>
            </div>
            <FormStatus
                label={sending === null ? null : COURSE_WRITE_PENDING[sending]}
                orb="save"
                refusals={[
                    { id: ratingErrorId, message: form.errors.rating },
                    { id: slopeErrorId, message: form.errors.slope },
                ]}
            />
            {links || rated ? (
                <div className="flex flex-wrap gap-x-5 gap-y-1">
                    {links}
                    {rated ? (
                        <button
                            type="button"
                            disabled={busy}
                            aria-label={`Retirer la rating de ${course}`}
                            onClick={remove}
                            className={COURSE_LINK}
                        >
                            Retirer la rating
                        </button>
                    ) : null}
                </div>
            ) : null}
        </form>
    );
}
