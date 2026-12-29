import {
    type HttpClient,
    HttpNetworkError,
    type Page,
    type SharedPageProps,
} from '@inertiajs/core';
import { createInertiaApp, http, router } from '@inertiajs/react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';

import Login from '@/pages/login';

// Spec loading-feedback « Attente de l'ouverture de session », « Envoi sans
// réponse après un refus »; design D3. The page runs in the real application of
// Inertia, with its real <Form> and router: `login.test.tsx` gives the errors
// itself, and stays green when the form loses them. Only the HTTP client is
// simulated; each request waits until the test answers it or cuts it.
// Mutation: the <Form> of `login.tsx` that clears its errors in `onStart`
// (`clearErrors` through a `ref`) → red after the cut.

type Answer = Awaited<ReturnType<HttpClient['request']>>;

const loginPage = (errors: Record<string, string>): Page<SharedPageProps> => ({
    component: 'login',
    props: {
        app: { version: '0.0.0', commit: null },
        errors: errors as Page['props']['errors'],
    },
    url: '/login',
    version: null,
    rescuedProps: [],
    flash: {},
    rememberedState: {},
});

/** Refuses the code of the last request sent. */
let refuseLastRequest: () => void;
/** Cuts the network of the last request sent. */
let cutLastRequest: () => void;
let requestCount: number;
let inertiaClient: HttpClient;
let stopListening: () => void;

beforeEach(() => {
    requestCount = 0;
    // jsdom has none; Inertia scrolls to the top at each answer.
    vi.stubGlobal('scrollTo', vi.fn());
    inertiaClient = http.getClient();
    http.setClient({
        request: ({ url }) =>
            new Promise<Answer>((resolve, reject) => {
                requestCount += 1;
                refuseLastRequest = () =>
                    resolve({
                        status: 200,
                        data: JSON.stringify(
                            loginPage({ passcode: 'Code incorrect' }),
                        ),
                        headers: { 'x-inertia': 'true' },
                    });
                cutLastRequest = () =>
                    reject(new HttpNetworkError('Network error', url));
            }),
    });
    // Without it Inertia throws the error again, as an unhandled rejection;
    // `installOfflineHandling` cancels the event in the application.
    stopListening = router.on('networkError', () => false);
});

afterEach(() => {
    stopListening();
    http.setClient(inertiaClient);
    vi.unstubAllGlobals();
});

/** Types a code, touches « Entrer » and waits for the request to leave. */
async function sendCode(code: string) {
    const sentBefore = requestCount;

    fireEvent.change(screen.getByLabelText("Code d'accès"), {
        target: { value: code },
    });
    await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Entrer' }));
    });

    expect(requestCount).toBe(sentBefore + 1);
}

it('gives the refusal back to the field when the network drops while another code is sent', async () => {
    await createInertiaApp({
        page: loginPage({}),
        resolve: () => Login,
        progress: false,
        setup: ({ App, props }) => {
            render(<App {...props} />);
        },
    });

    await sendCode('1111');
    expect(screen.queryByRole('alert')).toBeNull();

    await act(async () => refuseLastRequest());
    expect((await screen.findByRole('alert')).textContent).toBe(
        'Code incorrect',
    );

    await sendCode('2222');
    expect(screen.getByRole('status').textContent).toBe('Connexion…');
    expect(screen.queryByRole('alert')).toBeNull();

    await act(async () => cutLastRequest());

    const alert = await screen.findByRole('alert');
    const field = screen.getByLabelText("Code d'accès");

    expect(screen.queryByText('Connexion…')).toBeNull();
    expect(alert.textContent).toBe('Code incorrect');
    expect(alert.id).not.toBe('');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(alert.id);
    expect(screen.getByRole('button', { name: 'Entrer' })).toBeEnabled();
});
