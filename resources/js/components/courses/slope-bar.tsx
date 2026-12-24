/** Bornes de la saisie d'un slope, et de l'échelle : 100 points, donc 1 % chacun. */
const MIN_SLOPE = 55;

/**
 * Barre de slope d'un parcours (spec `course-ratings`, « Barre de slope ») :
 * rail de 6 px qui va de 55 à 155, rempli jusqu'au slope, avec une marque à
 * 113, la difficulté standard (58 %). Du décor : le slope est écrit à côté.
 * `entered` vient du seul `useEntered` de la page : le remplissage grandit
 * depuis la gauche en 600 ms quand elle s'ouvre, et une barre montée plus tard
 * est entière d'emblée (design D6).
 */
export function SlopeBar({
    slope,
    entered,
}: {
    slope: number;
    entered: boolean;
}) {
    return (
        <span
            aria-hidden="true"
            data-slot="slope-bar"
            className="relative block h-1.5 overflow-hidden rounded-pill bg-surface-3"
        >
            <span
                data-part="fill"
                className="block h-full origin-left rounded-pill bg-ink transition-transform duration-(--dur-bar) ease-(--ease-design)"
                style={{
                    width: `${slope - MIN_SLOPE}%`,
                    transform: `scaleX(${entered ? 1 : 0})`,
                }}
            />
            <span
                data-part="mark"
                className="absolute inset-y-0 left-[58%] w-0.5 bg-ink-3"
            />
        </span>
    );
}
