/**
 * The Inertia module with `usePage` at `/rounds/new`: the offline pill of the
 * save bar reads the address of the page, and no page is mounted in these tests.
 */
export async function inertiaAtNewRound(
    importOriginal: () => Promise<unknown>,
): Promise<object> {
    return {
        ...((await importOriginal()) as object),
        usePage: () => ({ url: '/rounds/new', props: {} }),
    };
}
