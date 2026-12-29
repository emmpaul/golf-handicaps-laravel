import { within } from '@testing-library/react';
import { expect } from 'vite-plus/test';

// Spec loading-feedback « Attente et refus sans décalage » (design D4 of
// polish-mobile-feel). jsdom lays nothing out: the tests read the reserved
// block and the order of the nodes, the browser measures the places.

/** The reserved block (`FormStatus`, 24 px at least) that holds this waiting region. */
export function reservedBlock(status: HTMLElement): HTMLElement {
    const block = status.closest<HTMLElement>('[data-slot="form-status"]');

    expect(block).toHaveClass('min-h-6');

    return block as HTMLElement;
}

/** The waits shown on the page, or in one of its parts. */
export const waits = (part: HTMLElement = document.body) =>
    within(part)
        .getAllByRole('status')
        .map((status) => status.textContent)
        .filter((text) => text !== '');

/** Expects these nodes to follow one another in the document. */
export function expectInOrder(...nodes: HTMLElement[]): void {
    for (const [index, node] of nodes.slice(1).entries()) {
        expect(
            nodes[index].compareDocumentPosition(node) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    }
}
