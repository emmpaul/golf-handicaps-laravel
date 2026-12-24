import { router } from '@inertiajs/react';
import type { MockInstance } from 'vite-plus/test';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import PlayersIndex from '@/pages/players/index';
import { expectInOrder, reservedBlock } from '@/tests/reserved-status';
import { LONG_ALIAS } from '@/tests/worst-case';
import { playWrite } from '@/tests/writes';

// Spec players « Liste des joueurs », « Index sur la page Joueurs », « Ajout
// d'un joueur », « Retrait d'un alias », « Mise en page de la page Joueurs »,
// « Modification repliée d'un joueur », « Une écriture à la fois sur la page
// Joueurs » and loading-feedback « Attentes des joueurs et des rounds ». The real <Form> of each inline form submits through
// the Inertia router; only the router's verbs are stubbed (jsdom cannot run a
// visit), and `playWrite` plays the visit callbacks they receive, in the order
// Inertia plays them. Head needs the head manager of createInertiaApp and
// renders nothing here; usePage is simulated for the top row; the orb paints
// on a canvas jsdom cannot draw.
// Mutations: label « Enregistrement du joueur » without « … » → the pending
// test goes red; `disabled` removed from the submit button → the
// pending test goes red; `aria-describedby` dropped → the error test goes red;
// « Aucun alias » replaced by « — » → the empty aliases test goes red; an
// alias label written with the straight apostrophe (« Retirer l'alias »,
// « Ajouter l'alias ») instead of the typographic one → the alias tests go red;
// the state « INDEX » written for a provisional index (`provisional` ignored)
// → the index test reads « INDEX » for Manu and goes red; each line open on
// its own (one `open` state per line instead of the page's) → the « one line
// open » test finds Sean still open and goes red; the line closed on an error
// (`setOpen(null)` on submit) → the error test goes red; the swatch at the
// slot + 1 → the line test goes red; ComputationLink removed from the page →
// the link test goes red; the empty state shown without condition → the empty
// group test goes red once Alex is added; `h-8` kept on the alias pill → the
// long alias test goes red.
// Mutations of « Une écriture à la fois sur la page Joueurs »:
// - a button disabled by the `processing` of its own form alone → the five
//   « one write at a time » tests go red;
// - the wait shown under every form → the rename, the removed alias, the other
//   player and the closed line tests go red;
// - the wait held by each form, lost with it → the same five tests go red; its
//   end not heard once the form is gone → the rename, the other player and the
//   closed line tests find the buttons still disabled and go red.
// Spec players « Index sur la page Joueurs »: Gab 10,0, Manu 14,5 provisional,
// Sean without round.

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    Head: () => null,
    usePage: () => ({ url: '/players', props: {} }),
}));

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

const GAB = '0190a6b2-7c3e-7000-8000-000000000001';
const MANU = '0190a6b2-7c3e-7000-8000-000000000002';
const MANU_ALIAS = '0190a6b2-7c3e-7000-8000-000000000003';
const EMMA_ALIAS = '0190a6b2-7c3e-7000-8000-000000000004';

const SEAN = '0190a6b2-7c3e-7000-8000-000000000005';

const players = [
    {
        id: GAB,
        name: 'gab',
        aliases: [],
        indexT: 100,
        provisional: false,
        colorSlot: 0,
    },
    {
        id: MANU,
        name: 'Manu',
        aliases: [
            { id: EMMA_ALIAS, alias: 'EMMA' },
            { id: MANU_ALIAS, alias: 'MANU' },
        ],
        indexT: 145,
        provisional: true,
        colorSlot: 1,
    },
    {
        id: SEAN,
        name: 'Sean',
        aliases: [],
        indexT: null,
        provisional: false,
        colorSlot: 2,
    },
];

let post: MockInstance<typeof router.post>;
let remove: MockInstance<typeof router.delete>;
let patch: MockInstance<typeof router.patch>;

beforeEach(() => {
    post = vi.spyOn(router, 'post').mockImplementation(() => {});
    patch = vi.spyOn(router, 'patch').mockImplementation(() => {});
    remove = vi.spyOn(router, 'delete').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

/** The add form, as its labelled section shows it. */
function addSection() {
    return screen.getByRole('region', { name: 'Ajouter un joueur' });
}

/** The line of the player named `name`. */
const row = (name: string) =>
    screen
        .getByRole('heading', { level: 2, name })
        .closest('li') as HTMLElement;

/** Opens the line of `name` by its « Modifier ». */
const openRow = (name: string) =>
    userEvent.click(
        within(row(name)).getByRole('button', { name: 'Modifier' }),
    );

/** The visit of the last call of a verb; its options are the last argument. */
const write = (verb: { mock: { lastCall?: unknown[] } }) =>
    playWrite(verb.mock.lastCall?.at(-1) as Parameters<typeof playWrite>[0]);

/** The send buttons of the page that are active, in the order of the page. */
const activeSends = () =>
    screen
        .getAllByRole<HTMLButtonElement>('button')
        .filter(({ type, disabled }) => type === 'submit' && !disabled)
        .map(
            (button) => button.getAttribute('aria-label') ?? button.textContent,
        );

/** The waits shown on the page, or in one of its parts. */
const waits = (part: HTMLElement = document.body) =>
    within(part)
        .getAllByRole('status')
        .map((status) => status.textContent)
        .filter((text) => text !== '');

describe('Players page', () => {
    it('lists the players in the order received, each with its aliases', () => {
        render(<PlayersIndex players={players} />);

        const list = screen.getByRole('list', { name: 'Joueurs' });
        const names = within(list)
            .getAllByRole('heading', { level: 2 })
            .map((heading) => heading.textContent);

        expect(names).toEqual(['gab', 'Manu', 'Sean']);
        expect(
            within(screen.getByRole('list', { name: 'Alias de Manu' }))
                .getAllByRole('listitem')
                .map(
                    (item) =>
                        item.querySelector('[data-slot="alias"]')?.textContent,
                ),
        ).toEqual(['EMMA', 'MANU']);
    });

    // Spec « Page Joueurs sans joueur ».
    it('shows « Aucun joueur. » under the add form of an empty group, until Alex is added', () => {
        const { rerender } = render(<PlayersIndex players={[]} />);

        expect(
            within(addSection()).getByLabelText('Nouveau joueur'),
        ).toBeInTheDocument();
        expect(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Aucun joueur.')).toBeInTheDocument();
        expect(screen.queryByRole('list', { name: 'Joueurs' })).toBeNull();

        rerender(<PlayersIndex players={[{ ...players[2], name: 'Alex' }]} />);

        expect(
            within(screen.getByRole('list', { name: 'Joueurs' })).getByRole(
                'heading',
                { level: 2, name: 'Alex' },
            ),
        ).toBeInTheDocument();
        expect(screen.queryByText('Aucun joueur.')).toBeNull();
    });

    it("shows the index over its state: « 10,0 » « INDEX », « 14,5 » « PROVISOIRE », « — » « PAS D'INDEX »", () => {
        render(<PlayersIndex players={players} />);

        expect(
            screen
                .getAllByTestId('player-index')
                .map((index) => index.textContent),
        ).toEqual(['10,0INDEX', '14,5PROVISOIRE', "—PAS D'INDEX"]);
    });

    // Spec « Mise en page de la page Joueurs ».
    it('draws each line with its 10 px swatch, its name at 20 px and its index at 22 px', () => {
        render(<PlayersIndex players={players} />);

        const manu = row('Manu');
        const swatch = manu.querySelector(
            '[aria-hidden="true"]',
        ) as HTMLElement;

        expect(swatch.className).toContain('bg-player-2');
        expect(swatch.className).toContain('size-2.5');
        expect(
            within(manu).getByRole('heading', { level: 2 }).className,
        ).toContain('text-name-m');
        expect(within(manu).getByText('14,5').className).toContain(
            'text-num-l',
        );
        expect(within(manu).getByText('PROVISOIRE').className).toContain(
            'text-caption',
        );
    });

    it('shows « ALIAS » then the alias pills of 32 px, each with its remove button', () => {
        render(<PlayersIndex players={players} />);

        const manu = row('Manu');
        const pill = within(manu)
            .getByText('MANU')
            .closest('li') as HTMLElement;

        expect(within(manu).getByText('Alias').className).toContain(
            'uppercase',
        );
        expect(pill).toHaveClass('min-h-8');
        expect(pill.className).toContain('bg-surface-2');
        expect(
            within(pill).getByRole('button', {
                name: 'Retirer l’alias MANU de Manu',
            }),
        ).toBeInTheDocument();
    });

    // Spec app-shell « Retrait d'un alias », « Alias sur deux rangées »,
    // « « Modifier » sous les alias » (design D7): 32 px of pill and 12 px
    // between rows leave 44 px to each cross.
    // Mutations: `gap-y-3` on the list alone → « Modifier » under a cross goes
    // red; `touch-target` removed from the cross or from « Modifier » → red.
    // « Fermer », 43 px of text, takes `min-w-11`: its zone would otherwise
    // reach the cross on its left.
    it('gives 44 px of touch to a cross and to « Modifier », their rows 12 px apart', () => {
        render(<PlayersIndex players={players} />);

        const manu = row('Manu');
        const list = within(manu).getByRole('list', { name: 'Alias de Manu' });
        const cross = within(manu).getByRole('button', {
            name: 'Retirer l’alias MANU de Manu',
        });

        expect(cross).toHaveClass('touch-target', 'size-6');
        expect(cross.closest('li')).toHaveClass('min-h-8');
        expect(
            within(manu).getByRole('button', { name: 'Modifier' }),
        ).toHaveClass('touch-target', 'min-h-8', 'min-w-11');
        expect(list).toHaveClass('gap-x-1.5', 'gap-y-3');
        expect(list.parentElement).toHaveClass('gap-x-1.5', 'gap-y-3');
    });

    // Spec visual-theme « Action dessinée comme un lien ».
    // Mutation: `press-dim` removed from the cross or from « Modifier » → red.
    it('dims a cross and « Modifier » while pressed', () => {
        render(<PlayersIndex players={players} />);

        const manu = row('Manu');

        for (const name of ['Retirer l’alias MANU de Manu', 'Modifier']) {
            expect(within(manu).getByRole('button', { name })).toHaveClass(
                'press-dim',
            );
        }
    });

    // Spec app-shell « Saisie des noms sans correction automatique ».
    // Mutation: `NAME_FIELD` removed from InlineForm → red.
    it('asks the keyboard to correct neither the name of a player nor an alias', async () => {
        render(<PlayersIndex players={players} />);

        await openRow('Sean');

        for (const label of [
            'Nouveau joueur',
            'Nom de Sean',
            'Nouvel alias de Sean',
        ]) {
            const field = screen.getByLabelText(label);

            expect(field).toHaveAttribute('autocorrect', 'off');
            expect(field).toHaveAttribute('spellcheck', 'false');
        }
    });

    // Spec « Alias long »: the pill grows with its alias, which wraps instead
    // of being cut, and keeps its remove button.
    it('wraps an alias of 47 letters in its pill, beside its remove button', () => {
        render(
            <PlayersIndex
                players={[
                    {
                        ...players[1],
                        aliases: [{ id: MANU_ALIAS, alias: LONG_ALIAS }],
                    },
                ]}
            />,
        );

        const text = screen.getByText(LONG_ALIAS);
        const pill = text.closest('li') as HTMLElement;

        expect(pill).toHaveClass('min-h-8', 'max-w-full');
        expect(pill).not.toHaveClass('h-8');
        expect(text).toHaveClass('[overflow-wrap:anywhere]');
        expect(within(pill).getByRole('button')).toHaveClass('flex-none');
    });

    // Spec « Modification repliée d'un joueur ».
    it('folds the rename and the new alias behind « Modifier », which becomes « Fermer »', async () => {
        render(<PlayersIndex players={players} />);

        expect(screen.queryByLabelText('Nouvel alias de Sean')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Renommer' })).toBeNull();

        await openRow('Sean');

        const sean = row('Sean');
        expect(
            (within(sean).getByLabelText('Nom de Sean') as HTMLInputElement)
                .value,
        ).toBe('Sean');
        expect(
            within(sean).getByRole('button', { name: 'Renommer' }),
        ).toBeInTheDocument();
        expect(
            within(sean).getByLabelText('Nouvel alias de Sean'),
        ).toBeInTheDocument();
        expect(
            within(sean).getByRole('button', { name: 'Ajouter l’alias' })
                .textContent,
        ).toBe('Ajouter l’alias');
        expect(
            within(sean).getByText(
                'Les alias servent à reconnaître le joueur sur les photos de carte.',
            ),
        ).toBeInTheDocument();
        expect(
            within(sean)
                .getByRole('button', { name: 'Fermer' })
                .getAttribute('aria-expanded'),
        ).toBe('true');

        await userEvent.click(
            within(sean).getByRole('button', { name: 'Fermer' }),
        );

        expect(screen.queryByLabelText('Nouvel alias de Sean')).toBeNull();
    });

    // Spec visual-theme « Contenu révélé », scenario « Modifier un joueur ».
    // Mutations: `reveal` dropped from the panel → red; the panel kept mounted
    // on « Fermer », to animate its exit → red.
    it('reveals the panel of Sean on « Modifier » and removes it at once on « Fermer »', async () => {
        render(<PlayersIndex players={players} />);

        await openRow('Sean');

        const close = within(row('Sean')).getByRole('button', {
            name: 'Fermer',
        });
        const panel = document.getElementById(
            close.getAttribute('aria-controls') as string,
        ) as HTMLElement;
        expect(panel).toHaveClass('reveal');
        expect(within(panel).getByLabelText('Nom de Sean')).toBeInTheDocument();

        await userEvent.click(close);

        expect(panel).not.toBeInTheDocument();
    });

    it('keeps one player open at a time', async () => {
        render(<PlayersIndex players={players} />);

        await openRow('Sean');
        await openRow('gab');

        expect(
            screen.getByLabelText('Nouvel alias de gab'),
        ).toBeInTheDocument();
        expect(screen.queryByLabelText('Nouvel alias de Sean')).toBeNull();
        expect(
            within(row('Sean')).getByRole('button', { name: 'Modifier' }),
        ).toBeInTheDocument();
    });

    it('keeps the line open with « Ce joueur existe déjà » under the name when the rename is refused', async () => {
        render(<PlayersIndex players={players} />);
        await openRow('Manu');

        const name = within(row('Manu')).getByLabelText('Nom de Manu');
        await userEvent.clear(name);
        await userEvent.type(name, 'GAB');
        await userEvent.click(
            within(row('Manu')).getByRole('button', { name: 'Renommer' }),
        );
        await write(patch).start();
        await write(patch).refuse({ name: 'Ce joueur existe déjà' });

        expect(within(row('Manu')).getByRole('alert').textContent).toBe(
            'Ce joueur existe déjà',
        );
        expect(
            within(row('Manu')).getByRole('button', { name: 'Fermer' }),
        ).toBeInTheDocument();
    });

    // Spec handicap-index « Lien vers le calcul de l'index »: a link to the
    // computation page, none of the rule lines on the page. Mutations: the
    // former folded block kept, or the link sent to /handicaps → red.
    it('links « Comment l’index est calculé » to /handicaps/calcul, without the rule lines', () => {
        render(<PlayersIndex players={players} />);

        expect(
            screen
                .getByRole('link', { name: 'Comment l’index est calculé' })
                .getAttribute('href'),
        ).toBe('/handicaps/calcul');
        expect(
            screen.queryByText(
                'Score ajusté : chaque trou compte au plus par + 4.',
            ),
        ).toBeNull();
        expect(
            screen.queryByText(
                'Parcours sans rating : la course rating vaut le par du round et le slope 113.',
            ),
        ).toBeNull();
    });

    it('shows « Aucun alias » for a player without alias', () => {
        render(<PlayersIndex players={players} />);

        const gabRow = row('gab');

        expect(within(gabRow).getByText('Alias')).toBeInTheDocument();
        expect(within(gabRow).getByText('Aucun alias').textContent).toBe(
            'Aucun alias',
        );
        expect(screen.queryByRole('list', { name: 'Alias de gab' })).toBeNull();
    });

    it('removes an alias at once, without confirmation', async () => {
        render(<PlayersIndex players={players} />);

        await userEvent.click(
            screen.getByRole('button', {
                name: 'Retirer l’alias MANU de Manu',
            }),
        );

        expect(screen.queryByRole('alertdialog')).toBeNull();
        expect(remove).toHaveBeenCalledTimes(1);
        expect(remove.mock.calls[0][0]).toBe(
            `/players/${MANU}/aliases/${MANU_ALIAS}`,
        );
    });

    it('posts the new player to /players', async () => {
        render(<PlayersIndex players={players} />);

        await userEvent.type(
            within(addSection()).getByLabelText('Nouveau joueur'),
            'Alex',
        );
        await userEvent.click(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        );

        expect(
            within(addSection()).getByRole('button', { name: 'Ajouter' })
                .className,
        ).toContain('bg-ink');
        expect(post).toHaveBeenCalledTimes(1);
        expect(post.mock.calls[0][0]).toBe('/players');
        expect(post.mock.calls[0][1]).toEqual({
            name: 'Alex',
        });
    });

    it('shows the field error in an alert tied to the invalid field', async () => {
        render(<PlayersIndex players={players} />);

        const field = within(addSection()).getByLabelText('Nouveau joueur');

        await userEvent.type(field, 'gab');
        await userEvent.click(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        );
        await write(post).start();
        await write(post).refuse({ name: 'Ce joueur existe déjà' });

        const alert = within(addSection()).getByRole('alert');

        expect(alert.textContent).toBe('Ce joueur existe déjà');
        expect(alert.id).not.toBe('');
        expect(field.getAttribute('aria-invalid')).toBe('true');
        expect(field.getAttribute('aria-describedby')).toBe(alert.id);
        expect(screen.getAllByRole('alert')).toHaveLength(1);
    });

    it('shows « Enregistrement du joueur… » and disables « Ajouter » while sending', async () => {
        render(<PlayersIndex players={players} />);

        await userEvent.type(
            within(addSection()).getByLabelText('Nouveau joueur'),
            'Alex',
        );
        await userEvent.click(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        );
        await write(post).start();

        expect(within(addSection()).getByRole('status').textContent).toBe(
            'Enregistrement du joueur…',
        );
        expect(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        ).toBeDisabled();
    });

    // Spec loading-feedback « Attente et refus sans décalage », « Ajout d'un
    // joueur ». The block takes the place of the 24 px above the list.
    // Mutations: the refusal outside the block, or the margin of the list
    // kept → red.
    it('keeps the wait then the refusal of « Ajouter » in one reserved block above the list', async () => {
        render(<PlayersIndex players={players} />);
        const block = reservedBlock(within(addSection()).getByRole('status'));
        const list = screen.getByRole('list', { name: 'Joueurs' });

        expectInOrder(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
            block,
            list,
        );
        expect(list).not.toHaveClass('mt-6');

        await userEvent.type(
            within(addSection()).getByLabelText('Nouveau joueur'),
            'gab',
        );
        await userEvent.click(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        );
        await write(post).start();

        expect(block.textContent).toBe('Enregistrement du joueur…');

        await write(post).refuse({ name: 'Ce joueur existe déjà' });

        expect(block).toContainElement(screen.getByRole('alert'));
        expect(block.textContent).toBe('Ce joueur existe déjà');
    });

    it('reserves a block under each field of an open player, in place of the gaps', async () => {
        render(<PlayersIndex players={players} />);
        await openRow('Manu');

        const manu = row('Manu');
        const [rename, alias] = within(manu)
            .getAllByRole('status')
            .map(reservedBlock);

        expectInOrder(
            within(manu).getByLabelText('Nom de Manu'),
            rename,
            within(manu).getByLabelText('Nouvel alias de Manu'),
            alias,
            within(manu).getByText(/^Les alias servent/),
        );
        expect(alias.closest('.reveal')).not.toHaveClass('gap-2');
    });

    it('keeps every status region empty at rest', () => {
        render(<PlayersIndex players={players} />);

        for (const status of screen.getAllByRole('status')) {
            expect(status).toBeEmptyDOMElement();
        }
    });
});

describe('Players page, one write at a time', () => {
    const newPlayer = () => screen.getByLabelText('Nouveau joueur');

    /** Sends the rename of Manu to « Emmanuel », without an answer. */
    async function startRenamingManu() {
        await openRow('Manu');
        const name = screen.getByLabelText('Nom de Manu');
        await userEvent.clear(name);
        await userEvent.type(name, 'Emmanuel');
        await userEvent.click(screen.getByRole('button', { name: 'Renommer' }));
        await write(patch).start();
    }

    // Spec « Ajout pendant un renommage ».
    it('sends no new player while Manu is renamed, and keeps « Alex » in the field', async () => {
        const { rerender } = render(<PlayersIndex players={players} />);
        await startRenamingManu();

        await userEvent.type(newPlayer(), 'Alex{Enter}');

        expect(post).not.toHaveBeenCalled();
        expect(activeSends()).toEqual([]);
        expect(waits()).toEqual(['Enregistrement du joueur…']);
        expect(waits(row('Manu'))).toEqual(['Enregistrement du joueur…']);

        // Inertia shows the page of the answer before it plays the callbacks.
        rerender(
            <PlayersIndex
                players={[
                    players[0],
                    { ...players[1], name: 'Emmanuel' },
                    players[2],
                ]}
            />,
        );
        await write(patch).accept();

        expect(
            within(addSection()).getByRole('button', { name: 'Ajouter' }),
        ).toBeEnabled();
        expect(newPlayer()).toHaveValue('Alex');
        expect(waits()).toEqual([]);
    });

    // Spec « Retrait d'un alias en cours ».
    it('disables the cross of « MANU » and « Ajouter » while « EMMA » is removed, without any wait', async () => {
        render(<PlayersIndex players={players} />);

        await userEvent.click(
            screen.getByRole('button', {
                name: 'Retirer l’alias EMMA de Manu',
            }),
        );
        await write(remove).start();

        expect(activeSends()).toEqual([]);
        expect(waits()).toEqual([]);

        await write(remove).lose();

        expect(activeSends()).toEqual([
            'Ajouter',
            'Retirer l’alias EMMA de Manu',
            'Retirer l’alias MANU de Manu',
        ]);
    });

    // Spec « Autre joueur ouvert pendant une attente ».
    it('opens and fills the line of gab while an alias is added to Sean, its buttons waiting for the answer', async () => {
        render(<PlayersIndex players={players} />);
        await openRow('Sean');
        await userEvent.type(
            screen.getByLabelText('Nouvel alias de Sean'),
            'SEANP',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Ajouter l’alias' }),
        );
        await write(post).start();

        expect(waits(row('Sean'))).toEqual(['Enregistrement du joueur…']);

        await openRow('gab');
        await userEvent.type(screen.getByLabelText('Nom de gab'), 'riel');
        await userEvent.type(
            screen.getByLabelText('Nouvel alias de gab'),
            'GABY',
        );

        expect(screen.getByLabelText('Nom de gab')).toHaveValue('gabriel');
        expect(screen.getByLabelText('Nouvel alias de gab')).toHaveValue(
            'GABY',
        );
        expect(activeSends()).toEqual([]);
        expect(waits()).toEqual([]);

        await write(post).accept();

        expect(activeSends()).toEqual([
            'Ajouter',
            'Renommer',
            'Ajouter l’alias',
            'Retirer l’alias EMMA de Manu',
            'Retirer l’alias MANU de Manu',
        ]);
    });

    // Spec « Ajout sans réponse du serveur ».
    it('keeps « Alex » and enables every send button again when the network drops', async () => {
        render(<PlayersIndex players={players} />);
        await openRow('Sean');
        await userEvent.type(newPlayer(), 'Alex{Enter}');
        await write(post).start();

        expect(activeSends()).toEqual([]);

        await write(post).lose();

        expect(newPlayer()).toHaveValue('Alex');
        expect(activeSends()).toEqual([
            'Ajouter',
            'Retirer l’alias EMMA de Manu',
            'Retirer l’alias MANU de Manu',
            'Renommer',
            'Ajouter l’alias',
        ]);
        expect(waits()).toEqual([]);
    });

    // Design D3: the page holds the wait, not the form « Fermer » removes.
    it('holds the wait of a rename whose line is closed, until its answer', async () => {
        render(<PlayersIndex players={players} />);
        await startRenamingManu();

        await userEvent.click(
            within(row('Manu')).getByRole('button', { name: 'Fermer' }),
        );

        expect(activeSends()).toEqual([]);

        await openRow('Manu');

        expect(activeSends()).toEqual([]);
        expect(waits(row('Manu'))).toEqual(['Enregistrement du joueur…']);

        await userEvent.click(
            within(row('Manu')).getByRole('button', { name: 'Fermer' }),
        );
        await write(patch).accept();

        expect(activeSends()).toEqual([
            'Ajouter',
            'Retirer l’alias EMMA de Manu',
            'Retirer l’alias MANU de Manu',
        ]);

        await openRow('Manu');

        expect(activeSends()).toHaveLength(5);
        expect(waits()).toEqual([]);
    });
});
