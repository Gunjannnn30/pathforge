/**
 * Pathforge custom server.
 *
 * Next.js app served by a small Node HTTP server so the app can own the port
 * and shut down cleanly. `npm run dev` and `npm start` both use this entry.
 */
import { createServer } from "node:http";
import next from "next";

const dev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);
const hostname = process.env.HOSTNAME ?? "0.0.0.0";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error("[pathforge:server]", error);
      res.statusCode = 500;
      res.end("Internal server error");
    });
  }).listen(port, hostname, () => {
    console.log(`> Pathforge ready on http://localhost:${port}`);
  });
});
