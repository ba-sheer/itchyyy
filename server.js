import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { handleAnalyze } from "./lib/handler.js";
import { error } from "node:console";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".svg": "image/svg+xml",
};

http
  .createServer(async (req, res) => {
    let u;
    try {
      u = new URL(req.url, "http://localhost");
    } catch {
      res.writeHead(400);
      return res.end();
    }
    if (u.pathname.startsWith("/api/")) {
      if (u.pathname === "/api/analyze") return handleAnalyze(req, res);
      res.writeHead(404, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "unknown api route" }));
    }
    const file = path.resolve(
      root,
      "." + (u.pathname === "/" ? "/index.html" : u.pathname),
    );

    const relative = path.relative(root, file);

    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      res.writeHead(403);
      return res.end();
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": types[path.extname(file)] || "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  })
  .listen(process.env.PORT || 3000, () =>
    console.log("http://localhost:" + (process.env.PORT || 3000)),
  );
