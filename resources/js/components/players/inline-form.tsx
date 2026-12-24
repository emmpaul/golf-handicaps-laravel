import { Form } from '@inertiajs/react';
import type { RouteDefinition } from '@/wayfinder';
import { useId } from 'react';
import { FormStatus } from '@/components/form-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { useSingleWrite } from '@/lib/single-write';
import { NAME_FIELD } from '@/lib/utils';

/**
 * L'écriture en cours sur la page Joueurs, tenue par la page (design D3) : le
 * sac d'erreurs du formulaire envoyé, ou l'identifiant de l'alias retiré.
 */
export type PlayerWrites = ReturnType<typeof useSingleWrite<string>>;

/**
 * Un champ et un bouton, avec le refus du serveur sous le champ (« Ce joueur
 * existe déjà », « Le nom est obligatoire »), relié au champ par
 * `aria-describedby`. Chaque formulaire a son sac d'erreurs : une erreur
 * `name` de l'ajout ne s'affiche pas sous les champs de renommage. Champ et
 * bouton de 48 px côte à côte (design, page Joueurs) : le bouton plein pour
 * l'ajout d'un joueur, à contour et de 130 px dans un joueur ouvert. Le bloc
 * réservé sous le champ (`FormStatus`) tient lieu de marge avec la suite.
 *
 * Tout envoi de la page désactive le bouton ; l'attente ne s'affiche que si ce
 * formulaire est celui qui envoie. Elle se lit dans `writes`, pas dans le
 * `processing` du formulaire, qui se perd quand le joueur est refermé.
 */
export function InlineForm({
    action,
    errorBag,
    writes: { writing, track },
    field,
    label,
    submit,
    defaultValue = '',
    filled = false,
}: {
    action: RouteDefinition<'post' | 'patch'>;
    errorBag: string;
    writes: PlayerWrites;
    field: 'name' | 'alias';
    label: string;
    submit: string;
    defaultValue?: string;
    /** Bouton plein (« Ajouter ») au lieu du bouton à contour de 130 px. */
    filled?: boolean;
}) {
    const errorId = useId();

    return (
        <Form
            action={action}
            {...track(errorBag)}
            errorBag={errorBag}
            resetOnSuccess
            options={{ preserveScroll: true }}
            className="flex flex-col"
        >
            {({ errors }) => (
                <>
                    <div className="flex gap-2">
                        <Input
                            {...NAME_FIELD}
                            name={field}
                            aria-label={label}
                            placeholder={label}
                            defaultValue={defaultValue}
                            autoComplete="off"
                            required
                            aria-invalid={errors[field] ? true : undefined}
                            aria-describedby={
                                errors[field] ? errorId : undefined
                            }
                        />
                        <Button
                            type="submit"
                            variant={filled ? 'default' : 'outline'}
                            className={
                                filled ? undefined : 'w-[130px] text-label-14'
                            }
                            disabled={writing !== null}
                        >
                            {submit}
                        </Button>
                    </div>
                    <FormStatus
                        label={
                            writing === errorBag
                                ? 'Enregistrement du joueur…'
                                : null
                        }
                        orb="save"
                        refusals={[{ id: errorId, message: errors[field] }]}
                    />
                </>
            )}
        </Form>
    );
}
