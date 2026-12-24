import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pageOf, PER_PAGE } from '@/lib/courses';

/**
 * Pages des parcours confirmés (spec `course-ratings`, « Pagination des
 * parcours confirmés ») : « 1–10 sur 25 » entre deux flèches de 44 px, celle
 * qui n'a pas de page à montrer désactivée. Rien quand tout tient sur une page.
 */
export function ListPager({
    page,
    total,
    disabled,
    onTurn,
}: {
    /** Page affichée, à partir de 1. */
    page: number;
    /** Parcours confirmés trouvés, toutes pages comprises. */
    total: number;
    disabled: boolean;
    onTurn: (page: number) => void;
}) {
    if (total <= PER_PAGE) {
        return null;
    }

    return (
        <nav
            aria-label="Pages des parcours confirmés"
            className="mt-3.5 flex items-center justify-between gap-3"
        >
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Page précédente"
                disabled={disabled || page === 1}
                onClick={() => onTurn(page - 1)}
            >
                <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <span className="font-mono text-meta-12 text-ink-2">
                {`${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, total)} sur ${total}`}
            </span>
            <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Page suivante"
                disabled={disabled || page === pageOf(total - 1)}
                onClick={() => onTurn(page + 1)}
            >
                <ChevronRightIcon aria-hidden="true" />
            </Button>
        </nav>
    );
}
