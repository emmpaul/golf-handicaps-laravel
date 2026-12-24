import { router } from '@inertiajs/react';
import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { destroy } from '@/actions/App/Http/Controllers/ImportController';
import { FormStatus } from '@/components/form-status';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { ImportWrites } from './import-list';

/**
 * Suppression d'un import pas encore enregistré en round, après confirmation
 * (spec « Suppression d'un import »). Le serveur revient sur la liste, sans
 * l'import, ou avec le refus (« Lecture en cours ») en message : la feuille se
 * ferme dans les deux cas, et ne reste ouverte que sans réponse. L'attente est
 * tenue par la liste : elle continue si la feuille est refermée avant.
 */
export function DeleteImport({
    importId,
    writes: { writing, track },
}: {
    importId: string;
    writes: ImportWrites;
}) {
    const [open, setOpen] = useState(false);
    const deleting =
        writing?.importId === importId && writing.kind === 'delete';

    function remove() {
        router.delete(destroy.url(importId), {
            preserveScroll: true,
            ...track(
                { importId, kind: 'delete' },
                {
                    onSettled: ({ kind }) => {
                        if (kind !== 'unanswered') {
                            setOpen(false);
                        }
                    },
                },
            ),
        });
    }

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger
                disabled={writing !== null}
                aria-label="Supprimer"
                render={<Button variant="outline" size="icon" />}
            >
                <Trash2Icon
                    aria-hidden="true"
                    className="size-[18px] text-signal"
                />
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Supprimer cet import ?</AlertDialogTitle>
                    <AlertDialogDescription>
                        La photo et la correction en cours seront effacées.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <FormStatus
                    label={deleting ? 'Suppression de l’import…' : null}
                    orb="send"
                />
                <AlertDialogFooter>
                    <AlertDialogAction
                        variant="destructive"
                        disabled={deleting}
                        onClick={remove}
                    >
                        Supprimer
                    </AlertDialogAction>
                    <AlertDialogCancel disabled={deleting}>
                        Annuler
                    </AlertDialogCancel>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
