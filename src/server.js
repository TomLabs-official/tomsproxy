import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import express from "express";
import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";
import { uvPath } from "@titaniumnetwork-dev/ultraviolet";

const root = dirname(fileURLToPath(import.meta.url));
const publicPath = join(root, "..", "public");

wisp.options.allow_loopback_ips = false;
wisp.options.allow_private_ips = false;
wisp.options.allow_direct_ip = false;
wisp.options.allow_udp_streams = false;
wisp.options.port_whitelist = [80, 443];
wisp.options.stream_limit_total = 64;
wisp.options.stream_limit_per_host = 12;

export function createProxyServer() {
  const app = express();

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.use(express.static(publicPath));
  app.use("/uv/", express.static(uvPath));
  app.use("/epoxy/", express.static(epoxyPath));
  app.use("/baremux/", express.static(baremuxPath));
  app.use((_request, response) => {
    response.status(404).send("Not found");
  });

  const server = createServer((request, response) => {
    response.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    response.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    app(request, response);
  });

  server.on("upgrade", (request, socket, head) => {
    if (request.url?.endsWith("/wisp/")) {
      wisp.routeRequest(request, socket, head);
      return;
    }

    socket.destroy();
  });

  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number.parseInt(process.env.PORT ?? "3000", 10);
  const host = process.env.HOST ?? "127.0.0.1";

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }

  const server = createProxyServer();
  server.listen(port, host, () => {
    console.log(`Tom's Proxy is ready at http://${host}:${port}`);
    if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1") {
      console.warn("The proxy is reachable beyond this machine; only expose it on a trusted network.");
    }
  });

  const shutdown = () => {
    server.close((error) => {
      if (error) {
        console.error("Could not shut down cleanly:", error);
        process.exitCode = 1;
      }
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
