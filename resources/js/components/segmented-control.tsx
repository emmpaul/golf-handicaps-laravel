import { cn } from '@/lib/utils';

type SegmentedOption<T extends string> = { value: T; label: string };

/**
 * Sélecteur à deux positions ou plus du design (mode de la page Coups, tri de
 * la page Parcours) : un cadre de 4 px de remplissage, fond `surface-1`,
 * contour `rule`, coins de 12 px ; la position choisie porte un curseur d'encre
 * aux coins de 9 px qui glisse, texte `bg`. Des radios natives couvrent chacune
 * leur colonne, toutes de même largeur, et la débordent de 1 px en haut et en
 * bas, soit 44 px de toucher : le clavier, le nom et l'état viennent du
 * navigateur. Une transition par propriété : la couleur suit le curseur,
 * l'appui répond en 150 ms. Désactivé, il garde sa position et prend les
 * couleurs d'un bouton bloqué.
 */
export function SegmentedControl<T extends string>({
    name,
    label,
    options,
    value,
    disabled = false,
    onChange,
}: {
    name: string;
    /** Nom du groupe pour les lecteurs d'écran. */
    label: string;
    options: readonly [
        SegmentedOption<T>,
        SegmentedOption<T>,
        ...SegmentedOption<T>[],
    ];
    value: T;
    disabled?: boolean;
    onChange: (value: T) => void;
}) {
    const position = options.findIndex((option) => option.value === value);

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className="relative grid auto-cols-fr grid-flow-col rounded-12 border border-rule bg-surface-1 p-1"
        >
            <span
                aria-hidden="true"
                className={cn(
                    'absolute inset-y-1 left-1 rounded-9 transition-transform duration-(--dur-nav) ease-(--ease-design)',
                    disabled ? 'bg-surface-3' : 'bg-ink',
                )}
                style={{
                    width: `calc((100% - 8px) / ${options.length})`,
                    transform: `translateX(${position * 100}%)`,
                }}
            />
            {options.map((option) => (
                <label
                    key={option.value}
                    className={cn(
                        'relative flex h-[42px] items-center justify-center text-label-14 [transition:color_var(--dur-swap)_var(--ease-design),opacity_var(--dur-press)_ease] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-focus-visible:outline-solid',
                        disabled
                            ? 'has-disabled:text-ink-3'
                            : 'text-ink-2 active:opacity-60 has-checked:text-bg',
                    )}
                >
                    <input
                        type="radio"
                        name={name}
                        className="absolute inset-x-0 -inset-y-px cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                        checked={value === option.value}
                        disabled={disabled}
                        onChange={() => onChange(option.value)}
                    />
                    {option.label}
                </label>
            ))}
        </div>
    );
}
