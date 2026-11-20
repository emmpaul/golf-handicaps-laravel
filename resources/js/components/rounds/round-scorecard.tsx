import { Fragment } from 'react';
import { ScoreLegend, ScoreMark } from '@/components/scores/score-mark';
import { formatDayMonth } from '@/lib/format';
import { scorecardNames } from '@/lib/scorecard-names';
import { cn } from '@/lib/utils';

/** The card of a saved round, as RoundDetail sends it. */
export type SavedCard = {
    holes: { par: number; strokeIndex: number; distance: number | null }[];
    lines: {
        playerId: string;
        name: string;
        colorSlot: number;
        strokes: number[];
        /** Date of the round, given by a virtual match only: « 18 nov. » under the name. */
        playedOn?: string;
    }[];
};

const sum = (values: number[]) =>
    values.reduce((total, value) => total + value, 0);

/** Holes 1 to 9 (`from` 0) or 10 to 18 (`from` 9) of a row of 18 values. */
const nine = (values: number[], from: number) => values.slice(from, from + 9);

/**
 * Cellule de score : 52 px, 44 px au moins (spec « Carte de score à quatre
 * joueurs ») ; au-delà, la carte défile dans son cadre (DO47).
 */
const SCORE_CELL = 'w-[52px] min-w-11 max-w-[52px] p-0 text-center';

/** The full name of a column, with the date of the round when it is shown. */
const columnName = ({ name, playedOn }: SavedCard['lines'][number]) =>
    playedOn === undefined ? name : `${name}, ${formatDayMonth(playedOn)}`;

/** Rangée de sous-total : 40 px, fond `surface-1`, coins de 8 px. */
function SubtotalRow({ label, totals }: { label: string; totals: number[] }) {
    return (
        <tr className="h-10 font-mono text-meta-12">
            <th
                scope="row"
                colSpan={2}
                className="rounded-l-8 bg-surface-1 pl-2 text-left font-medium whitespace-nowrap text-ink-2"
            >
                {label}
            </th>
            {totals.map((total, i) => (
                <td
                    key={i}
                    className={cn(
                        SCORE_CELL,
                        'bg-surface-1 text-ink',
                        i === totals.length - 1 && 'rounded-r-8',
                    )}
                >
                    {total}
                </td>
            ))}
        </tr>
    );
}

/**
 * Carte de score d'un round (spec `rounds`, « Carte de score d'un round »,
 * « Mise en page de la page d'un round ») : une rangée de 44 px par trou,
 * numéro, « P4 · 8 », puis le score de chaque joueur dans l'ordre de la carte
 * avec sa marque ; « ALLER » après le trou 9, « RETOUR » et « TOTAL » après le
 * 18. L'en-tête donne les cinq premières lettres de chaque nom, ou « JEA…F » et
 * « JEA…P » quand elles sont les mêmes (« Noms distincts sur la carte ») : la
 * colonne est alors annoncée par le nom complet. Un en-tête trop large pour sa
 * colonne est coupé par « … ». Sous le nom, la date courte du round quand une
 * partie virtuelle la donne (« 18 nov. »). À 320 px avec quatre joueurs, les
 * colonnes de score gardent 44 px et la carte défile dans son cadre (DO47). La
 * légende suit la carte.
 */
export function RoundScorecard({ card }: { card: SavedCard }) {
    const pars = card.holes.map((hole) => hole.par);
    const headers = scorecardNames(card.lines.map((line) => line.name));

    return (
        <section aria-label="Carte de score du round" className="flex flex-col">
            {/* À 320 px avec quatre joueurs, la carte défile dans son cadre, jamais la page (DO47) : 4 px pour l'accent des en-têtes. */}
            <div
                tabIndex={0}
                className="-mt-1 overflow-x-auto overscroll-x-contain pt-1 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
            >
                <table
                    aria-label="Carte de score"
                    className="w-full border-separate border-spacing-0 tabular-nums"
                >
                    <thead>
                        <tr className="font-mono text-caption text-ink-2 uppercase">
                            <th
                                scope="col"
                                className="w-10 border-b border-rule pb-2.5 text-left font-medium"
                            >
                                Trou
                            </th>
                            <th
                                scope="col"
                                className="border-b border-rule pb-2.5 text-left font-medium whitespace-nowrap"
                            >
                                Par · idx
                            </th>
                            {card.lines.map((line, i) => (
                                <th
                                    key={line.playerId}
                                    scope="col"
                                    aria-label={
                                        headers[i].includes('…')
                                            ? columnName(line)
                                            : undefined
                                    }
                                    className={cn(
                                        SCORE_CELL,
                                        'truncate-x border-b border-rule pb-2.5 font-medium',
                                    )}
                                >
                                    {line.playedOn === undefined ? (
                                        headers[i]
                                    ) : (
                                        <>
                                            <span className="block truncate-x">
                                                {headers[i]}
                                            </span>
                                            <span className="mt-1 block font-mono text-meta-12 whitespace-nowrap normal-case">
                                                {formatDayMonth(line.playedOn)}
                                            </span>
                                        </>
                                    )}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {card.holes.map((hole, i) => (
                            <Fragment key={i}>
                                <tr className="h-11">
                                    <th
                                        scope="row"
                                        className="border-b border-rule-soft text-left font-mono text-num-m-17 font-medium"
                                    >
                                        {i + 1}
                                    </th>
                                    <td className="border-b border-rule-soft font-mono text-meta-12 whitespace-nowrap text-ink-2">
                                        P{hole.par} · {hole.strokeIndex}
                                    </td>
                                    {card.lines.map((line) => (
                                        <td
                                            key={line.playerId}
                                            className={cn(
                                                SCORE_CELL,
                                                'border-b border-rule-soft font-mono text-num-m-16',
                                            )}
                                        >
                                            <span className="inline-flex justify-center">
                                                <ScoreMark
                                                    strokes={line.strokes[i]}
                                                    par={hole.par}
                                                />
                                            </span>
                                        </td>
                                    ))}
                                </tr>
                                {i === 8 ? (
                                    <SubtotalRow
                                        label={`ALLER · PAR ${sum(nine(pars, 0))}`}
                                        totals={card.lines.map((line) =>
                                            sum(nine(line.strokes, 0)),
                                        )}
                                    />
                                ) : null}
                            </Fragment>
                        ))}
                        <SubtotalRow
                            label={`RETOUR · PAR ${sum(nine(pars, 9))}`}
                            totals={card.lines.map((line) =>
                                sum(nine(line.strokes, 9)),
                            )}
                        />
                        <SubtotalRow
                            label={`TOTAL · PAR ${sum(pars)}`}
                            totals={card.lines.map((line) => sum(line.strokes))}
                        />
                    </tbody>
                </table>
            </div>
            <div className="mt-4">
                <ScoreLegend />
            </div>
        </section>
    );
}
