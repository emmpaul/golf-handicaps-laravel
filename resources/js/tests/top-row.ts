/** The top row of the page (`PageTopRow`): « Golf » or the back link, and the actions. */
export function topRow(): HTMLElement {
    return document.querySelector<HTMLElement>('[data-slot="page-top-row"]')!;
}
