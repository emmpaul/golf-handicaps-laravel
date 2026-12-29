/**
 * The Inertia module with `usePage` at `/rounds/new`: the offline pill of the
 * save bar reads the address of the page, and `createInertiaApp`, which gives it,
 * does not run in these tests. `Head` needs its head manager too, and renders
 * nothing here.
 */
export async function inertiaAtNewRound(
    importOriginal: () => Promise<unknown>,
): Promise<object> {
    return {
        ...((await importOriginal()) as object),
        Head: () => null,
        usePage: () => ({ url: '/rounds/new', props: {} }),
    };
}
