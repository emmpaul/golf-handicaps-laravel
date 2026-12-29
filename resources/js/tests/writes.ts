import type {
    Errors,
    FlashData,
    Page,
    SharedPageProps,
    VisitCallbacks,
} from '@inertiajs/core';
import { act } from '@testing-library/react';

// The router's verbs are stubbed, and this adapter plays the callbacks they
// receive, one whole ending at a time, in the order Inertia 3.9.1 plays them
// (`Response.process`, `Request.send`). The browser pass, network cut, compares
// it with the real library (design D4). A real visit can run under jsdom with a
// simulated HTTP client: see `pages/login-visit.test.tsx`.

/** The page an answer shows: the current address and no prop by default. */
type Answer = {
    url?: string;
    props?: Record<string, unknown>;
    flash?: FlashData;
};

/** Plays the start, then one ending, of the visit that received `options`. */
export function playWrite(options: Partial<VisitCallbacks>) {
    const finish = () => options.onFinish?.({} as never);

    /** An answer without field errors: `onFlash` only when there is a flash. */
    const answer = ({
        url = window.location.pathname,
        props = {},
        flash = {},
    }: Answer) =>
        act(async () => {
            if (Object.keys(flash).length > 0) {
                options.onFlash?.(flash);
            }

            options.onSuccess?.({
                url,
                props,
                flash,
            } as Page<SharedPageProps>);
            finish();
        });

    return {
        start: () => act(async () => options.onStart?.({} as never)),
        accept: (page: Answer = {}) => answer(page),
        /** Refused under a field (validation). */
        refuse: (errors: Errors) =>
            act(async () => {
                options.onError?.(errors);
                finish();
            }),
        /** Refused by a `DomainException`: a toast, and no field error. */
        refuseByToast: (
            message: string,
            { props }: Pick<Answer, 'props'> = {},
        ) => answer({ props, flash: { toast: { type: 'error', message } } }),
        /** Cut by the network. */
        lose: () =>
            act(async () => {
                options.onNetworkError?.(new Error('Network error'));
                finish();
            }),
        /** Interrupted by another visit. */
        interrupt: () =>
            act(async () => {
                options.onCancel?.();
                finish();
            }),
    };
}
