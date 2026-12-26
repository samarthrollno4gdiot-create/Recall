import compression from "compression";
import express, { type Request, type Response } from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function buildApp() {
  const app = express();
  app.use(compression());
  app.disable("x-powered-by");

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, mode: "local-zero-key" });
  });

  return app;
}

async function start() {
  const app = buildApp();
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    // middlewareMode in server.ts does not attach an HTTP upgrade server for Vite HMR WebSockets.
    process.env.DISABLE_HMR ??= "true";
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Recall server running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
