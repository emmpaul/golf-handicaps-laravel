import { XIcon } from 'lucide-react';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { FormStatus } from '@/components/form-status';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    NativeSelect,
    NativeSelectOption,
} from '@/components/ui/native-select';
import type { WriteOutcome } from '@/lib/single-write';
import { cn, NAME_FIELD } from '@/lib/utils';
import { playerCell } from './form-state';
import type { EditorLine, PlayerOption } from './form-state';

/** Valeur de l'option « Nouveau joueur… » du choix du joueur. */
const NEW_PLAYER = 'new';

/** Crée un joueur ; rend l'issue de l'envoi, `accepted` si la ligne lui est associée. */
export type CreatePlayer = (key: string, name: string) => Promise<WriteOutcome>;

function NewPlayerForm({
    number,
    busy,
    pending,
    onCreate,
}: {
    number: number;
    /** Une écriture de l'éditeur est en cours : rien ne part. */
    busy: boolean;
    /** Cette écriture est la création demandée par ce formulaire. */
    pending: boolean;
    onCreate: (name: string) => Promise<WriteOutcome>;
}) {
    const [error, setError] = useState<string | null>(null);
    const errorId = useId();

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = new FormData(event.currentTarget).get('name');
        const outcome = await onCreate(typeof name === 'string' ? name : '');

        setError(
            outcome.kind === 'refused' ? (outcome.errors.name ?? null) : null,
        );
    }

    return (
        <form
            onSubmit={(event) => void submit(event)}
            className="flex min-w-0 flex-col pl-8"
        >
            <div className="flex gap-2">
                <Input
                    {...NAME_FIELD}
                    name="name"
                    aria-label={`Nom du nouveau joueur de la ligne ${number}`}
                    placeholder="Nom du joueur"
                    autoComplete="off"
                    required
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                />
                <Button
                    type="submit"
                    variant="outline"
                    disabled={busy}
                    aria-label={`Créer le joueur de la ligne ${number}`}
                >
                    Créer
                </Button>
            </div>
            <FormStatus
                label={pending ? 'Création du joueur…' : null}
                orb="save"
                refusals={[{ id: errorId, message: error ?? undefined }]}
                className="-mb-1"
            />
        </form>
    );
}

function LinePlayer({
    line,
    position,
    players,
    invalid,
    busy,
    pending,
    canRemove,
    onAssociate,
    onLeave,
    onRemove,
    onCreate,
}: {
    line: EditorLine;
    position: number;
    players: PlayerOption[];
    invalid: boolean;
    busy: boolean;
    pending: boolean;
    canRemove: boolean;
    onAssociate: (key: string, playerId: string | null) => void;
    onLeave?: (cell: string) => void;
    onRemove: (key: string) => void;
    onCreate: CreatePlayer;
}) {
    const [creating, setCreating] = useState(false);
    const number = position + 1;

    async function create(name: string) {
        const outcome = await onCreate(line.key, name);

        // Toute autre issue garde le formulaire, et le nom tapé.
        if (outcome.kind === 'accepted') {
            setCreating(false);
        }

        return outcome;
    }

    // Une rangée par ligne (spec « Lignes de joueur groupées sur téléphone ») :
    // « L1 », la liste, le nom lu sur la carte s'il y en a un, puis le bouton de
    // retrait de 44 px, jamais seul sur sa rangée. Une liste sans joueur a la
    // bordure ambre ; ce n'est pas une erreur annoncée tant qu'elle n'est pas
    // quittée (« Saisie manuelle neuve sans alerte »).
    return (
        <div
            role="group"
            aria-label={`Ligne ${number}`}
            className="flex flex-col gap-2"
        >
            <div className="flex items-center gap-2">
                <span className="w-6 flex-none font-mono text-meta text-ink-2">
                    L{number}
                </span>
                <NativeSelect
                    className={cn(
                        'min-w-0 flex-1',
                        line.playerId === null &&
                            !creating &&
                            '*:data-[slot=native-select]:border-accent',
                    )}
                    aria-label={`Joueur de la ligne ${number}`}
                    aria-invalid={invalid || undefined}
                    onBlur={() => onLeave?.(playerCell(line.key))}
                    value={creating ? NEW_PLAYER : (line.playerId ?? '')}
                    onChange={(event) => {
                        const { value } = event.currentTarget;
                        setCreating(value === NEW_PLAYER);

                        if (value !== NEW_PLAYER) {
                            onAssociate(line.key, value || null);
                        }
                    }}
                >
                    <NativeSelectOption value="">
                        Choisir un joueur
                    </NativeSelectOption>
                    {players.map((player) => (
                        <NativeSelectOption key={player.id} value={player.id}>
                            {player.name}
                        </NativeSelectOption>
                    ))}
                    <NativeSelectOption value={NEW_PLAYER}>
                        Nouveau joueur…
                    </NativeSelectOption>
                </NativeSelect>
                {/* Nom lu sur la carte d'un import ; rien pour une ligne ajoutée à la main. */}
                {line.readName ? (
                    // « lu » au-dessus de « « GAB » » : un seul texte, coupé par le saut de ligne.
                    <span className="w-16 flex-none font-mono text-section leading-[1.2] tracking-normal [overflow-wrap:anywhere] whitespace-pre-line text-ink-2">
                        {`lu\n« ${line.readName} »`}
                    </span>
                ) : null}
                {canRemove ? (
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Retirer la ligne ${number}`}
                        onClick={() => onRemove(line.key)}
                    >
                        <XIcon strokeWidth={2.4} />
                    </Button>
                ) : null}
            </div>
            {creating ? (
                <NewPlayerForm
                    number={number}
                    busy={busy}
                    pending={pending}
                    onCreate={create}
                />
            ) : null}
        </div>
    );
}

/**
 * Joueur de chaque ligne de la carte, création d'un joueur, ajout (jusqu'à 4)
 * et retrait de lignes (tant qu'il en reste plus d'une). `busy` désactive tous
 * les boutons « Créer » ; l'attente ne s'affiche qu'à la ligne `creatingKey`.
 */
export function LinePlayers({
    lines,
    players,
    invalid,
    busy,
    creatingKey,
    canAdd,
    onAssociate,
    onLeave,
    onCreate,
    onRemove,
    onAdd,
}: {
    lines: EditorLine[];
    players: PlayerOption[];
    invalid: ReadonlySet<string>;
    busy: boolean;
    creatingKey: string | null;
    canAdd: boolean;
    onAssociate: (key: string, playerId: string | null) => void;
    onLeave?: (cell: string) => void;
    onCreate: CreatePlayer;
    onRemove: (key: string) => void;
    onAdd: () => void;
}) {
    return (
        <div className="flex flex-col gap-2">
            <h2 className="mt-6 font-mono text-section text-ink-2 uppercase">
                Lignes de la carte
            </h2>
            {lines.map((line, position) => (
                <LinePlayer
                    key={line.key}
                    line={line}
                    position={position}
                    players={players}
                    invalid={invalid.has(playerCell(line.key))}
                    busy={busy}
                    pending={line.key === creatingKey}
                    canRemove={lines.length > 1}
                    onAssociate={onAssociate}
                    onLeave={onLeave}
                    onRemove={onRemove}
                    onCreate={onCreate}
                />
            ))}
            {canAdd ? (
                <button
                    type="button"
                    onClick={onAdd}
                    className="flex h-11 items-center justify-center gap-1 rounded-10 border border-dashed border-rule text-link text-ink-2 transition-[scale] duration-(--dur-press) ease-out outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:not-disabled:not-aria-disabled:scale-[0.98]"
                >
                    <span aria-hidden="true">+</span>
                    Ajouter une ligne
                </button>
            ) : null}
        </div>
    );
}
