import { Form, Head } from '@inertiajs/react';
import { XIcon } from 'lucide-react';
import { useState } from 'react';
import {
    destroy as removeAlias,
    store as storeAlias,
} from '@/actions/App/Http/Controllers/PlayerAliasController';
import {
    store as storePlayer,
    update as updatePlayer,
} from '@/actions/App/Http/Controllers/PlayerController';
import { ComputationLink } from '@/components/handicaps/computation-help';
import { PageTopRow } from '@/components/page-top-row';
import { PlayerSwatch } from '@/components/player-swatch';
import { InlineForm } from '@/components/players/inline-form';
import type { PlayerWrites } from '@/components/players/inline-form';
import { formatTenths, NO_VALUE } from '@/lib/format';
import { useSingleWrite } from '@/lib/single-write';

export type PlayerOverview = {
    id: string;
    name: string;
    aliases: { id: string; alias: string }[];
    /** Index d'après le dernier round joué, en dixièmes ; `null` sans round. */
    indexT: number | null;
    provisional: boolean;
    /** Rang de couleur du joueur, 0 à 5 (D6). */
    colorSlot: number;
};

/** État écrit sous l'index (spec players « Index sur la page Joueurs »). */
function indexState({ indexT, provisional }: PlayerOverview): string {
    if (indexT === null) {
        return "PAS D'INDEX";
    }

    return provisional ? 'PROVISOIRE' : 'INDEX';
}

/**
 * Pastille d'un alias (32 px) et son bouton de retrait, sans confirmation (spec `players`). La
 * croix répond sur 44 px : les rangées, « Modifier » compris, gardent 12 px entre elles. Un
 * alias long passe à la ligne dans sa pastille, qui grandit : il ne se lit qu'ici (« Alias long »).
 * Tout envoi de la page désactive la croix ; le retrait n'affiche pas d'attente.
 */
function AliasPill({
    player,
    alias,
    writes: { writing, track },
}: {
    player: PlayerOverview;
    alias: PlayerOverview['aliases'][number];
    writes: PlayerWrites;
}) {
    return (
        <li className="flex min-h-8 max-w-full items-center gap-1 rounded-pill bg-surface-2 py-1 pr-1 pl-2.5 font-mono text-meta-12">
            <span
                data-slot="alias"
                className="min-w-0 [overflow-wrap:anywhere]"
            >
                {alias.alias}
            </span>
            <Form
                {...track(alias.id)}
                action={removeAlias({ player: player.id, alias: alias.id })}
                options={{ preserveScroll: true }}
            >
                <button
                    type="submit"
                    disabled={writing !== null}
                    aria-label={`Retirer l’alias ${alias.alias} de ${player.name}`}
                    className="touch-target flex size-6 flex-none items-center justify-center rounded-full text-ink-2 press-dim focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid disabled:cursor-not-allowed disabled:text-ink-3"
                >
                    <XIcon aria-hidden="true" className="size-3" />
                </button>
            </Form>
        </li>
    );
}

/**
 * Une ligne de joueur (spec « Mise en page de la page Joueurs ») : pastille,
 * nom, index et son état à droite ; dessous « ALIAS », ses pastilles et
 * « Modifier ». Ouverte, elle montre le renommage et l'ajout d'alias.
 */
function PlayerLine({
    player,
    writes,
    open,
    onToggle,
}: {
    player: PlayerOverview;
    writes: PlayerWrites;
    open: boolean;
    onToggle: () => void;
}) {
    const panelId = `player-edit-${player.id}`;

    return (
        <li className="border-b border-rule-soft py-4">
            <div className="flex min-h-11 items-center gap-2.5">
                <PlayerSwatch colorSlot={player.colorSlot} size={10} />
                <h2 className="min-w-0 text-name-m [overflow-wrap:anywhere]">
                    {player.name}
                </h2>
                <span
                    data-testid="player-index"
                    className="ml-auto flex flex-none flex-col items-end gap-1 font-mono"
                >
                    <span className="text-num-l">
                        {player.indexT === null
                            ? NO_VALUE
                            : formatTenths(player.indexT)}
                    </span>
                    <span className="text-caption text-ink-2">
                        {indexState(player)}
                    </span>
                </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-3">
                <span className="mr-1 font-mono text-section text-ink-2 uppercase">
                    Alias
                </span>
                {player.aliases.length > 0 ? (
                    <ul
                        aria-label={`Alias de ${player.name}`}
                        className="flex flex-wrap gap-x-1.5 gap-y-3"
                    >
                        {player.aliases.map((alias) => (
                            <AliasPill
                                key={alias.id}
                                player={player}
                                alias={alias}
                                writes={writes}
                            />
                        ))}
                    </ul>
                ) : (
                    <span className="text-body-13 text-ink-2">Aucun alias</span>
                )}
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={open ? panelId : undefined}
                    onClick={onToggle}
                    className="touch-target ml-auto flex min-h-8 min-w-11 items-center justify-end text-link-13 text-ink-2 press-dim"
                >
                    {open ? 'Fermer' : 'Modifier'}
                </button>
            </div>
            {open ? (
                <div id={panelId} className="mt-3.5 flex reveal flex-col">
                    <InlineForm
                        key={`name-${player.name}`}
                        action={updatePlayer(player.id)}
                        errorBag={`rename-${player.id}`}
                        writes={writes}
                        field="name"
                        label={`Nom de ${player.name}`}
                        submit="Renommer"
                        defaultValue={player.name}
                    />
                    <InlineForm
                        action={storeAlias(player.id)}
                        errorBag={`alias-${player.id}`}
                        writes={writes}
                        field="alias"
                        label={`Nouvel alias de ${player.name}`}
                        submit="Ajouter l’alias"
                    />
                    <p className="text-body-12 text-ink-2">
                        Les alias servent à reconnaître le joueur sur les photos
                        de carte.
                    </p>
                </div>
            ) : null}
        </li>
    );
}

/**
 * Joueurs du groupe : ajout, puis une ligne par joueur avec son index actuel,
 * ses alias et, repliés derrière « Modifier », le renommage et l'ajout
 * d'alias (spec `players`) ; un seul joueur ouvert à la fois. Puis
 * l'explication du calcul. La liste arrive triée par nom sans tenir compte de
 * la casse, chaque joueur avec ses alias par ordre alphabétique ; vide, elle
 * laisse place à « Aucun joueur. ». Une écriture à la fois : la page tient
 * l'envoi en cours, qui désactive tous ses boutons d'envoi jusqu'à la réponse.
 */
export default function PlayersIndex({
    players,
}: {
    players: PlayerOverview[];
}) {
    const [openId, setOpenId] = useState<string | null>(null);
    const writes = useSingleWrite<string>();

    return (
        <>
            <Head title="Joueurs" />
            <PageTopRow />
            <h1 className="text-title">Joueurs</h1>
            <section aria-label="Ajouter un joueur" className="mt-5">
                <InlineForm
                    action={storePlayer()}
                    errorBag="addPlayer"
                    writes={writes}
                    field="name"
                    label="Nouveau joueur"
                    submit="Ajouter"
                    filled
                />
            </section>
            {players.length === 0 ? (
                <p className="border-t border-rule pt-5 text-body text-ink-2">
                    Aucun joueur.
                </p>
            ) : (
                <ul aria-label="Joueurs" className="border-t border-rule">
                    {players.map((player) => (
                        <PlayerLine
                            key={player.id}
                            player={player}
                            writes={writes}
                            open={openId === player.id}
                            onToggle={() =>
                                setOpenId(
                                    openId === player.id ? null : player.id,
                                )
                            }
                        />
                    ))}
                </ul>
            )}
            <div className="mt-7">
                <ComputationLink />
            </div>
        </>
    );
}
