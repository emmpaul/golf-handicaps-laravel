import { vi } from 'vite-plus/test';

// The photos waiting on the device. Each test loads a fresh queue, as a page
// load would: the functions receive it. The caller puts Date under fake timers.

type Queue = typeof import('@/lib/photo-queue');

// Keys are drawn in this order and sort the other way round (K3 < K2 < K1):
// a list read in key order would not follow the times of the photos.
export const K1 = '7f3c1a52-0d4e-4b8a-9c61-2e5f8a9b0c11';
export const K2 = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
export const K3 = '0b9e8d7c-6b5a-4f3e-9d2c-1b0a9f8e7d6c';
// 21:04, 21:06 and 21:09 in Montréal.
export const T1 = '2026-10-31T01:04:00.000Z';
export const T2 = '2026-10-31T01:06:00.000Z';
export const T3 = '2026-10-31T01:09:00.000Z';

/** The refusal of the server when no AI key is set. */
export const DISABLED =
    'Lecture des photos désactivée : aucune clé d’IA n’est configurée.';

/** Puts a photo taken at `at` in the queue; its content is its time by default. */
export async function enqueueAt(queue: Queue, at: string, content = at) {
    vi.setSystemTime(new Date(at));

    return queue.enqueue(new Blob([content], { type: 'image/jpeg' }));
}

export async function keys(queue: Queue) {
    return (await queue.list()).map((photo) => photo.key);
}

/** Stands for a call of IndexedDB the device fails to answer. */
export function diskFailure(): never {
    throw new DOMException('Disk failure', 'UnknownError');
}
