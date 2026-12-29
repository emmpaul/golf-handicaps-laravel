// The answers of a simulated `fetch`, given at once or when the test decides.

export function json(status: number, body: unknown): Response {
    return Response.json(body, { status });
}

/** A promise the test settles itself. */
export function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((done) => {
        resolve = done;
    });

    return { promise, resolve };
}
