import { createServer } from "vite";

const port = Number(process.env.PORT ?? 4173);
const server = await createServer({
    server: {
        host: "127.0.0.1",
        port,
        strictPort: Boolean(process.env.PORT),
    },
});

await server.listen();

const address = server.httpServer.address();
console.log(`Preview http://127.0.0.1:${address.port}/`);
