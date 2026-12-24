import { SearchIcon, XIcon } from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn, NAME_FIELD } from '@/lib/utils';

/** Ce que la recherche a donné, rien tant que le champ est vide. */
function resultText(query: string, found: number): string {
    if (query === '') {
        return '';
    }

    if (found === 0) {
        return `Aucun parcours pour « ${query} ».`;
    }

    return found === 1 ? '1 parcours trouvé' : `${found} parcours trouvés`;
}

/**
 * Recherche de la page Parcours (spec `course-ratings`, « Recherche dans la
 * page Parcours » ; design D8 de redesign-courses-page) : un champ de 48 px à
 * loupe, filtré par la page à chaque frappe, sans requête. `type="text"` : la
 * croix native de `type="search"` ferait double emploi avec « Effacer la
 * recherche », qui rend le focus au champ. La région `role="status"`, toujours
 * montée, annonce le nombre trouvé, déjà lisible à droite de chaque groupe ;
 * elle ne se voit que sans résultat.
 */
export function CourseSearch({
    query,
    found,
    disabled,
    onChange,
}: {
    query: string;
    /** Parcours trouvés, les deux groupes ensemble. */
    found: number;
    disabled: boolean;
    onChange: (query: string) => void;
}) {
    const field = useRef<HTMLInputElement>(null);

    return (
        <div className="mt-6">
            <div className="relative">
                <SearchIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-2"
                />
                <Input
                    ref={field}
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    autoComplete="off"
                    {...NAME_FIELD}
                    aria-label="Chercher un parcours"
                    placeholder="Nom, tees ou lieu"
                    className="pr-12 pl-10"
                    value={query}
                    disabled={disabled}
                    onChange={(event) => onChange(event.target.value)}
                />
                {query === '' ? null : (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute top-0.5 right-0.5 disabled:bg-transparent"
                        aria-label="Effacer la recherche"
                        disabled={disabled}
                        onClick={() => {
                            onChange('');
                            field.current?.focus();
                        }}
                    >
                        <XIcon aria-hidden="true" />
                    </Button>
                )}
            </div>
            <p
                role="status"
                className={cn(
                    'text-body text-ink-2',
                    found === 0 ? 'mt-5 [overflow-wrap:anywhere]' : 'sr-only',
                )}
            >
                {resultText(query.trim(), found)}
            </p>
        </div>
    );
}
