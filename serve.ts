/** Local Vite server used by the optional browser regression test. */

import { createServer } from "vite";

const port: number = Number(process.env.PORT ?? 4173);
const server = await createServer({
    server: {
        host: "127.0.0.1",
        port,
        strictPort: Boolean(process.env.PORT),
    },
});

await server.listen();

const address = server.httpServer?.address();
if (!address || typeof address === "string") {
    throw new Error("The preview server did not expose a TCP port.");
}
console.log(`Preview http://127.0.0.1:${address.port}/`);
