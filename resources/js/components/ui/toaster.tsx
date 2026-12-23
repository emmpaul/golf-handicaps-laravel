import { Check, X } from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { CSSProperties } from 'react';
import { Toaster as Sonner, toast } from 'sonner';
import { useEntered } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** 52 px sous le haut de la zone sûre, sur téléphone comme sur ordinateur. */
const OFFSET = { top: 'calc(var(--safe-top) + 52px)' };

/** Temps d'affichage, puis durée de la sortie (`--dur-sheet`). */
const SHOWN_MS = 2200;
const LEAVE_MS = 400;

function subscribeToVisibility(onChange: () => void): () => void {
    document.addEventListener('visibilitychange', onChange);

    return () => document.removeEventListener('visibilitychange', onChange);
}

/**
 * Entrée, attente et sortie d'une pilule (spec visual-theme, scénario
 * « Toast »). La pilule tient son propre temps, parce que sonner retire un
 * message 200 ms après l'avoir fermé, avant la fin de la sortie. Le temps
 * d'affichage repart quand le pointeur ou le focus la quitte, ou quand
 * l'application revient au premier plan.
 */
function useToastMotion(id: string | number) {
    const entered = useEntered();
    const [leaving, setLeaving] = useState(false);
    const [held, setHeld] = useState(false);
    const hidden = useSyncExternalStore(
        subscribeToVisibility,
        () => document.hidden,
        () => false,
    );
    const waiting = held || hidden;

    useEffect(() => {
        if (leaving) {
            const timer = setTimeout(() => toast.dismiss(id), LEAVE_MS);

            return () => clearTimeout(timer);
        }

        if (waiting) {
            return;
        }

        const timer = setTimeout(() => setLeaving(true), SHOWN_MS);

        return () => clearTimeout(timer);
    }, [id, leaving, waiting]);

    return {
        away: leaving || !entered,
        close: () => setLeaving(true),
        hold: () => setHeld(true),
        release: () => setHeld(false),
    };
}

/**
 * Pilule d'un message éphémère (spec app-shell « Message éphémère »,
 * décision Q7) : une confirmation claire avec la coche, annoncée poliment
 * (`role="status"`) ; une erreur en pilule rouge sans coche, annoncée aussitôt
 * (`role="alert"`). Un toucher sur la pilule la ferme ; le bouton « Fermer le
 * message », masqué tant qu'il n'a pas le focus, le permet au clavier.
 */
export function ToastPill({
    id,
    type,
    message,
}: {
    id: string | number;
    type: 'error' | 'success';
    message: string;
}) {
    const error = type === 'error';
    const { away, close, hold, release } = useToastMotion(id);

    return (
        <div className="flex w-full justify-center">
            {/* The tap target is a convenience; the button is the keyboard way. */}
            <div
                data-slot="toast-pill"
                onClick={close}
                onMouseEnter={hold}
                onMouseLeave={release}
                onFocus={hold}
                onBlur={release}
                className={cn(
                    'flex max-w-[calc(100vw-2*var(--gutter))] cursor-pointer items-center gap-2 rounded-pill px-4 py-3 text-label-14 text-bg shadow-float',
                    '[transition:translate_var(--dur-sheet)_var(--ease-design),scale_var(--dur-sheet)_var(--ease-design),opacity_var(--dur-fade)_ease]',
                    away &&
                        '-translate-y-4 scale-[0.96] opacity-0 motion-reduce:translate-none motion-reduce:scale-none',
                    error ? 'bg-signal' : 'bg-ink',
                )}
            >
                {!error && (
                    <Check
                        aria-hidden
                        className="size-4 flex-none"
                        strokeWidth={3}
                    />
                )}
                <span role={error ? 'alert' : 'status'}>{message}</span>
                <button
                    type="button"
                    aria-label="Fermer le message"
                    onClick={(event) => {
                        event.stopPropagation();
                        close();
                    }}
                    className="sr-only focus-visible:not-sr-only"
                >
                    <X aria-hidden className="size-4" />
                </button>
            </div>
        </div>
    );
}

/**
 * Messages éphémères de sonner (spec app-shell « Message éphémère ») : pilule
 * du haut, centrée dans la colonne, 2,2 s. sonner ne dessine et n'anime rien :
 * chaque message est une `ToastPill`, qui se ferme elle-même. Monté une fois
 * dans le layout.
 */
export function Toaster() {
    return (
        <Sonner
            position="top-center"
            offset={OFFSET}
            mobileOffset={OFFSET}
            containerAriaLabel="Messages"
            style={{ '--width': 'var(--column)' } as CSSProperties}
            toastOptions={{ duration: Infinity, unstyled: true }}
        />
    );
}
