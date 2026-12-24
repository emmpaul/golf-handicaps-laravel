import { Link, router, usePoll } from '@inertiajs/react';
import { useEffect } from 'react';
import { show } from '@/actions/App/Http/Controllers/ImportController';
import ImportPhotoController from '@/actions/App/Http/Controllers/ImportPhotoController';
import ImportReadingController from '@/actions/App/Http/Controllers/ImportReadingController';
import { show as showRound } from '@/actions/App/Http/Controllers/RoundController';
import { Badge } from '@/components/ui/badge';
import { FormStatus } from '@/components/form-status';
import { SectionLabel } from '@/components/section-label';
import { Button, buttonVariants } from '@/components/ui/button';
import { ORB_FOR, PendingOrb } from '@/components/ui/pending';
import { formatShortPlayedOn } from '@/lib/format';
import { useChangedSinceMount } from '@/lib/motion';
import { listLinkPrefetch } from '@/lib/prefetch';
import { useSingleWrite } from '@/lib/single-write';
import { cn } from '@/lib/utils';
import type { RouteDefinition } from '@/wayfinder';
import { DeleteImport } from './delete-import';
import { PhotoThumbnail } from './photo-thumbnail';

export type ImportStatus = 'queued' | 'reading' | 'ready' | 'failed';

export type ImportAction =
    | 'review'
    | 'correctEmpty'
    | 'retry'
    | 'viewRound'
    | 'delete';

/** Un import de la liste (Query `ImportList`) : son état et les actions qu'il permet. */
export type ImportListItem = {
    id: string;
    status: ImportStatus;
    label: string;
    failure: string | null;
    roundId: string | null;
    /** `yyyy-mm-dd hh:mm`, heure de Montréal. */
    createdAt: string;
    actions: ImportAction[];
};

/**
 * La relance ou la suppression en cours, tenue par la liste (design D3) :
 * l'import concerné et ce qui lui est envoyé.
 */
export type ImportWrites = ReturnType<
    typeof useSingleWrite<{ importId: string; kind: 'retry' | 'delete' }>
>;

/** La liste se recharge toutes les 2 s tant qu'un import attend sa lecture (design D6). */
export const POLL_INTERVAL_MS = 2000;

const isWaiting = ({ status }: ImportListItem) =>
    status === 'queued' || status === 'reading';

/** « 23 oct. 2026 · 16:58 » pour `2026-10-23 16:58` (décision Q5). */
const createdLabel = (createdAt: string) => {
    const [date, time] = createdAt.split(' ');

    return `${formatShortPlayedOn(date)} · ${time}`;
};

/**
 * Pastille d'état (spec « Ligne d'un import ») : les mots du design pour un
 * import prêt (« À VÉRIFIER », ambre) et en lecture (« LECTURE… », cyan),
 * « ENREGISTRÉ » neutre pour un import dont le round est enregistré (son état
 * reste « prêt », DO28), le libellé du serveur pour les autres, « Échec » en
 * rouge, le reste neutre.
 */
function statusPill(item: ImportListItem): {
    text: string;
    variant: 'accent' | 'info' | 'destructive' | 'secondary';
} {
    if (item.roundId !== null) {
        return { text: 'ENREGISTRÉ', variant: 'secondary' };
    }

    switch (item.status) {
        case 'ready':
            return { text: 'À VÉRIFIER', variant: 'accent' };
        case 'reading':
            return { text: 'LECTURE…', variant: 'info' };
        case 'failed':
            return { text: item.label, variant: 'destructive' };
        default:
            return { text: item.label, variant: 'secondary' };
    }
}

/**
 * Lien d'action en bouton de 44 px : le premier est plein et prend la largeur
 * restante ; désactivé pendant la relance ou la suppression de son import, et
 * d'aucun autre.
 */
function ActionLink({
    href,
    disabled,
    children,
}: {
    href: RouteDefinition<'get'>;
    disabled: boolean;
    children: string;
}) {
    return (
        <Link
            href={href}
            {...listLinkPrefetch(href)}
            aria-disabled={disabled || undefined}
            tabIndex={disabled ? -1 : undefined}
            onClick={(event) => {
                if (disabled) {
                    event.preventDefault();
                }
            }}
            className={cn(
                buttonVariants({ size: 'sm' }),
                'flex-1',
                'aria-disabled:cursor-not-allowed aria-disabled:bg-surface-3 aria-disabled:text-ink-3',
            )}
        >
            {children}
        </Link>
    );
}

/**
 * Une ligne de la liste : date d'envoi, état (avec l'orbe tant que la lecture
 * attend), raison de l'échec et actions de son état, données par le serveur.
 * Les actions entrent quand la lecture se termine page ouverte (spec « Contenu
 * révélé ») ; le bloc garde son nœud, dont dépend la feuille de suppression.
 * Tout envoi de la liste désactive la relance et la suppression ; les liens
 * n'attendent que celui de leur import.
 */
function ImportLine({
    item,
    writes,
}: {
    item: ImportListItem;
    writes: ImportWrites;
}) {
    const { writing, track } = writes;
    const busyHere = writing?.importId === item.id;
    const retrying = busyHere && writing.kind === 'retry';
    const has = (action: ImportAction) => item.actions.includes(action);
    const heading = createdLabel(item.createdAt);
    const waiting = isWaiting(item);
    const revealed = useChangedSinceMount(waiting) && !waiting;

    function retry() {
        router.post(
            ImportReadingController(item.id),
            {},
            {
                preserveScroll: true,
                ...track({ importId: item.id, kind: 'retry' }),
            },
        );
    }

    const pill = statusPill(item);

    return (
        <li className="border-b border-rule-soft py-4">
            <div className="flex items-center gap-3">
                <PhotoThumbnail src={ImportPhotoController.url(item.id)} />
                <h3 className="min-w-0 text-label">
                    <time dateTime={item.createdAt.replace(' ', 'T')}>
                        {heading}
                    </time>
                </h3>
                <span className="ml-auto flex flex-none items-center gap-2">
                    {/* Orbe seule, sans `role="status"` : la pastille change déjà à chaque rafraîchissement. */}
                    {item.status === 'queued' || item.status === 'reading' ? (
                        <PendingOrb state={ORB_FOR[item.status]} />
                    ) : null}
                    <Badge
                        data-testid="import-status"
                        variant={pill.variant}
                        className="h-auto px-2 py-[5px] tracking-[0.06em]"
                    >
                        {pill.text}
                    </Badge>
                </span>
            </div>
            {item.failure !== null ? (
                <p className="mt-2 text-body-13 text-ink-2">{item.failure}</p>
            ) : null}
            {item.actions.length > 0 ? (
                <div
                    className={cn(
                        'mt-3 flex flex-wrap gap-2',
                        revealed && 'reveal',
                    )}
                >
                    {has('viewRound') && item.roundId !== null ? (
                        <ActionLink
                            href={showRound(item.roundId)}
                            disabled={busyHere}
                        >
                            Voir le round
                        </ActionLink>
                    ) : null}
                    {has('review') ? (
                        <ActionLink href={show(item.id)} disabled={busyHere}>
                            Vérifier
                        </ActionLink>
                    ) : null}
                    {has('correctEmpty') ? (
                        <ActionLink href={show(item.id)} disabled={busyHere}>
                            Ouvrir l'écran de correction vide
                        </ActionLink>
                    ) : null}
                    {has('retry') ? (
                        <Button
                            variant="outline"
                            size="sm"
                            className="font-medium"
                            disabled={writing !== null}
                            onClick={retry}
                        >
                            Relancer la lecture
                        </Button>
                    ) : null}
                    {has('delete') ? (
                        <DeleteImport importId={item.id} writes={writes} />
                    ) : null}
                </div>
            ) : null}
            {has('retry') ? (
                // Prise dans les 16 px du bas de la ligne.
                <FormStatus
                    label={retrying ? 'Relance de la lecture…' : null}
                    orb="send"
                    className="-mb-4"
                />
            ) : null}
        </li>
    );
}

/**
 * Les 20 derniers imports, du plus récent au plus ancien (spec « Liste des
 * imports »). Tant qu'un import est en attente ou en lecture, les props
 * `imports` et `pendingImports` (pastille d'Importer, DO35) se rechargent
 * toutes les 2 s ; le poll s'arrête ensuite. Une relance ou une suppression à
 * la fois : la liste tient l'envoi en cours jusqu'à la réponse. Le poll n'est
 * pas une écriture et ne l'interrompt pas.
 */
export function ImportList({ imports }: { imports: ImportListItem[] }) {
    const waiting = imports.some(isWaiting);
    const writes: ImportWrites = useSingleWrite();
    const { start, stop } = usePoll(
        POLL_INTERVAL_MS,
        { only: ['imports', 'pendingImports'] },
        { autoStart: false },
    );

    useEffect(() => {
        if (waiting) {
            start();
        } else {
            stop();
        }
    }, [waiting, start, stop]);

    return (
        <section aria-labelledby="imports-title" className="mt-[30px]">
            <SectionLabel id="imports-title" value={imports.length}>
                Imports
            </SectionLabel>
            {imports.length === 0 ? (
                <p className="mt-5 text-body text-ink-2">
                    Aucun import en attente.
                </p>
            ) : (
                <ul aria-labelledby="imports-title">
                    {imports.map((item) => (
                        <ImportLine key={item.id} item={item} writes={writes} />
                    ))}
                </ul>
            )}
        </section>
    );
}
