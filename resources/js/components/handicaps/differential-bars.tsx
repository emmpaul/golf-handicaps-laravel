import { PLAYER_BG, PlayerSwatch } from '@/components/player-swatch';
import { formatTenths } from '@/lib/format';
import { useEntered } from '@/lib/motion';
import { cn } from '@/lib/utils';
import type { HandicapHistoryRow } from './round-history';

/** Les 20 derniers rounds dessinés (spec « Graphique des différentiels »). */
const SHOWN = 20;

/**
 * Hauteur de la barre du plus grand différentiel dessiné, ou de 1,0 s'ils sont
 * tous dessous, dans un graphique de 150 px.
 */
const TALLEST_PX = 110;

/** Hauteur minimale d'une barre : petit différentiel, nul ou négatif. */
const FLOOR_PX = 4;

/**
 * Au-delà de 10 barres, valeur et date ne tiennent plus sur chaque barre
 * (8,3 px par barre à 320 px pour 20 rounds, une date fait 27 px) : elles
 * s'écrivent une barre sur deux jusqu'à 16, une sur trois au-delà, la plus
 * récente toujours (DO46).
 */
const ALL_LABELLED_UP_TO = 10;
const EVERY_OTHER_UP_TO = 16;

/** Pas des étiquettes pour `count` barres : 1, 2 ou 3. */
const labelStep = (count: number) =>
    count <= ALL_LABELLED_UP_TO ? 1 : count <= EVERY_OTHER_UP_TO ? 2 : 3;

/** « 2 », « 5,5 », « 11 » : le dixième nul est omis au-dessus d'une barre. */
const barLabel = (differentialT: number) =>
    formatTenths(differentialT).replace(',0', '');

/** « 17/10 » pour `2026-10-17`. */
const dayMonth = (playedOn: string) => {
    const [, month, day] = playedOn.split('-').map(Number);

    return `${day}/${month}`;
};

/**
 * Graphique des différentiels de la page Handicaps (spec « Graphique des
 * différentiels », D5) : une barre par round pour les 20 derniers, du plus
 * ancien au plus récent. 110 px valent le plus grand différentiel dessiné, ou
 * 1,0 s'ils sont tous dessous ; une barre ne fait jamais moins de 4 px. Une
 * barre qui compte prend la couleur du joueur, les autres `bar` : l'historique
 * dit « Compte » en texte (DO22). Les barres partent de 4 px et grandissent
 * jusqu'à leur hauteur en 600 ms (D8).
 */
export function DifferentialBars({
    history,
    colorSlot,
}: {
    /** Les rounds du joueur, du plus récent au plus ancien. */
    history: HandicapHistoryRow[];
    colorSlot: number;
}) {
    const bars = history.slice(0, SHOWN).reverse();
    const largest = Math.max(10, ...bars.map((round) => round.differentialT));
    const entered = useEntered();

    return (
        <section aria-labelledby="differentials-title" className="mt-[30px]">
            <div className="mb-2.5 flex justify-between font-mono text-section text-ink-2 uppercase">
                <h2 id="differentials-title" className="font-mono">
                    Différentiels
                </h2>
                <span aria-hidden="true" className="flex items-center gap-1.5">
                    <PlayerSwatch colorSlot={colorSlot} />
                    Compte
                </span>
            </div>
            <div className="relative">
                {/* Filet sous les barres, d'un bord à l'autre (les barres sont espacées de 6 px). */}
                <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-[150px] border-t border-rule"
                />
                <ol
                    aria-labelledby="differentials-title"
                    className="flex gap-1.5"
                >
                    {bars.map((round, index) => {
                        const fromNewest = bars.length - 1 - index;
                        // The others keep their value and date for screen readers.
                        const shown = fromNewest % labelStep(bars.length) === 0;
                        // Narrow bars: the labels of the edge bars stay inside the chart.
                        const narrow = bars.length > ALL_LABELLED_UP_TO;
                        const align =
                            narrow && fromNewest === 0
                                ? 'items-end'
                                : narrow && index === 0
                                  ? 'items-start'
                                  : 'items-center';

                        return (
                            <li
                                key={round.roundId}
                                className={cn(
                                    'flex min-w-0 flex-1 flex-col',
                                    align,
                                )}
                            >
                                <span
                                    className={cn(
                                        'flex h-[150px] w-full flex-col justify-end gap-1.5',
                                        align,
                                    )}
                                >
                                    <span
                                        data-part="value"
                                        className={cn(
                                            'font-mono text-caption tracking-normal whitespace-nowrap text-ink-2',
                                            !shown && 'sr-only',
                                        )}
                                    >
                                        {barLabel(round.differentialT)}
                                    </span>
                                    <span
                                        data-part="bar"
                                        className={cn(
                                            'w-full max-w-9 rounded-t-4 [transition:height_var(--dur-bar)_var(--ease-design),background-color_var(--dur-swap)_ease]',
                                            round.countsInCurrent
                                                ? PLAYER_BG[colorSlot]
                                                : 'bg-bar',
                                        )}
                                        style={{
                                            height: `${entered ? Math.max(FLOOR_PX, Math.round((Math.max(0, round.differentialT) / largest) * TALLEST_PX)) : FLOOR_PX}px`,
                                        }}
                                    />
                                </span>
                                <span
                                    data-part="date"
                                    className={cn(
                                        'mt-2 font-mono text-caption-9 whitespace-nowrap text-ink-2',
                                        !shown && 'sr-only',
                                    )}
                                >
                                    {dayMonth(round.playedOn)}
                                </span>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
