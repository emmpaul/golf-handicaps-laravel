import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

// Spec browser-verification « Échec de connexion au navigateur », design D3 et D5 de
// harden-agent-tooling, D1 de settle-agent-tooling. Un faux serveur tient le port de débogage : aucun navigateur ne tourne.

const DRIVE = join(import.meta.dirname, 'drive.ts');

let server: Server;
let port: number;

/** Répond sur `/json/version` comme Chrome, et par un 403 à la connexion WebSocket. */
beforeEach(async () => {
    server = createServer((request, response) => {
        if (request.url?.startsWith('/json/version')) {
            response.end(
                JSON.stringify({
                    webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/browser/fake`,
                }),
            );

            return;
        }

        response.writeHead(403).end();
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    port = (server.address() as AddressInfo).port;
});

const closeServer = () =>
    new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
    });

afterEach(closeServer);

const snapshot = () =>
    new Promise<{ code: number | null; stderr: string }>((done) => {
        const child = execFile(
            process.execPath,
            [DRIVE, 'snapshot'],
            { env: { ...process.env, CDP_PORT: String(port) } },
            (_error, _stdout, stderr) => done({ code: child.exitCode, stderr }),
        );
    });

describe('drive snapshot sans navigateur à piloter', () => {
    // Mutation nommée : un seul message pour toute erreur.
    it('dit que le navigateur refuse le pilotage, avec la cause', async () => {
        const { code, stderr } = await snapshot();

        expect(stderr).toContain('refuse le pilotage');
        expect(stderr).toContain('make browser-stop');
        expect(stderr).toContain('403 Forbidden');
        expect(stderr).not.toContain("Aucun navigateur n'écoute");
        expect(code).toBe(1);
    });

    // Mutation nommée : le message du refus dans tous les cas.
    it("dit qu'aucun navigateur n'écoute quand le port est libre", async () => {
        await closeServer();
        const { code, stderr } = await snapshot();

        expect(stderr).toContain("Aucun navigateur n'écoute");
        expect(stderr).not.toContain('browser-stop');
        expect(code).toBe(1);
    });

    const expectPortTaken = async () => {
        const { code, stderr } = await snapshot();

        expect(stderr).toContain('Un autre programme tient le port');
        expect(stderr).toContain('choisir un autre CDP_PORT');
        expect(stderr).not.toContain("Aucun navigateur n'écoute");
        expect(stderr).not.toContain('browser-stop');
        expect(code).toBe(1);
    };

    // Mutation nommée : une réponse en erreur prise pour une absence.
    it("dit qu'un autre programme tient le port quand il répond en erreur", async () => {
        server.removeAllListeners('request');
        server.on('request', (_request, response) => {
            response.writeHead(404).end();
        });

        await expectPortTaken();
    });

    // Mutation nommée : tout échec de `fetch` pris pour une absence.
    it("dit qu'un autre programme tient le port quand il coupe la connexion", async () => {
        server.on('connection', (socket) => socket.destroy());

        await expectPortTaken();
    });
});
