import { Form, Head } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { store } from '@/actions/App/Http/Controllers/LoginController';
import { FormStatus } from '@/components/form-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BareLayout from '@/layouts/bare-layout';

/**
 * Saisie du code d'accès partagé, hors du cadre commun (spec app-access,
 * recomposée avec les éléments du design, décision Q9, DO12) : la rangée
 * « Golf », le titre, le champ de 48 px et le bouton plein. Un code faux
 * revient en erreur `passcode` (« Code incorrect » ou le message du
 * limiteur), lue sous le champ ; le champ est vidé à chaque erreur. L'attente
 * et l'erreur ont leur place réservée au-dessus d'« Entrer » (`FormStatus`).
 * Inertia garde l'erreur pendant un nouvel envoi : le champ n'est marqué
 * invalide et décrit par elle que tant qu'elle est affichée, donc jamais
 * pendant l'attente (spec loading-feedback).
 */
export default function Login() {
    return (
        <>
            <Head title="Connexion" />
            <p className="flex min-h-11 items-center pt-[max(54px,var(--safe-top))]">
                <span className="text-label">Golf</span>
            </p>
            <h1 className="mt-[22px] text-title">Handicaps golf</h1>
            <div className="mt-6">
                <Form action={store()} resetOnError className="flex flex-col">
                    {({ errors, processing }) => {
                        const refusal = processing
                            ? undefined
                            : errors.passcode;

                        return (
                            <>
                                <Label htmlFor="passcode">Code d'accès</Label>
                                <Input
                                    id="passcode"
                                    name="passcode"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    className="mt-2"
                                    aria-invalid={refusal ? true : undefined}
                                    aria-describedby={
                                        refusal ? 'passcode-error' : undefined
                                    }
                                />
                                <FormStatus
                                    label={processing ? 'Connexion…' : null}
                                    orb="send"
                                    refusals={[
                                        {
                                            id: 'passcode-error',
                                            message: errors.passcode,
                                        },
                                    ]}
                                />
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full"
                                >
                                    Entrer
                                </Button>
                            </>
                        );
                    }}
                </Form>
            </div>
        </>
    );
}

Login.layout = (page: ReactNode) => <BareLayout>{page}</BareLayout>;
