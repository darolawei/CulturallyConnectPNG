import { randomBytes } from "node:crypto";
import { createReadStream, existsSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../artifacts/culturally-connect-png/dist/public", import.meta.url));
const entry = resolve(dist, "index.html");
const port = Number(process.argv[2] ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Give a port number from 1 to 65535, for example: node demo/preview.mjs 4174");
  process.exit(1);
}
if (!existsSync(entry)) {
  console.error("Build the frontend first: corepack pnpm --filter @workspace/culturally-connect-png run build");
  process.exit(1);
}

const maps = await Promise.all(["png", "fiji"].map(async (country) =>
  JSON.parse(await readFile(new URL(`../artifacts/culturally-connect-png/src/data/${country}-map.json`, import.meta.url), "utf8")),
));
const provinces = maps.flatMap((map) => map.provinces.map(({ id, name }) => ({ id, name })));
const sample = {
  id: "demo-story",
  provinceId: "central",
  title: "A place to keep a story",
  elderName: "Example contributor",
  language: "English",
  content: "This fictional entry shows how a story appears with its language and contributor.",
  status: "approved",
  recordedAt: "2026-01-01T00:00:00.000Z",
  tags: ["Sample record"],
};
const guest = { id: "preview", name: "Preview Guest", email: "", role: "visitor" };
const token = randomBytes(24).toString("base64url");
const cookie = `ccpng_preview=${token}`;
const html = (await readFile(entry, "utf8")).replace("<body>", `<body>
  <aside style="position:fixed;bottom:0;left:0;z-index:9999;padding:.45rem .8rem;background:#24170f;color:#fff3dc;font:14px system-ui;pointer-events:none">
    Sample-data preview. Accounts, submissions and AI require the full app.
  </aside>`);
const types = new Map([
  [".css", "text/css"], [".js", "text/javascript"], [".json", "application/json"],
  [".svg", "image/svg+xml"], [".png", "image/png"], [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"], [".woff2", "font/woff2"],
]);

function json(res, body, status = 200) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const path = url.pathname;
  if (req.method === "POST" && path === "/api/auth/guest") {
    res.setHeader("Set-Cookie", `${cookie}; Path=/; HttpOnly; SameSite=Strict`);
    return json(res, { user: guest });
  }
  if (req.method === "POST" && path === "/api/auth/logout") {
    res.setHeader("Set-Cookie", "ccpng_preview=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0");
    return json(res, { user: null });
  }
  if (req.method !== "GET") return json(res, { error: "This action requires the full app." }, 403);
  if (path === "/api/auth/session") {
    const signedIn = req.headers.cookie?.split(/;\s*/).includes(cookie);
    return json(res, { user: signedIn ? guest : null });
  }
  if (path === "/api/provinces") return json(res, provinces);
  const detail = path.match(/^\/api\/provinces\/([a-z-]+)(\/summary)?$/);
  if (detail) {
    const province = provinces.find((item) => item.id === detail[1]);
    if (!province) return json(res, { error: "Province not found." }, 404);
    const recentStories = province.id === sample.provinceId ? [sample] : [];
    return json(res, detail[2] ? {
      provinceId: province.id, provinceName: province.name,
      storyCount: recentStories.length, herbCount: 0, villageCount: 0, recentStories,
    } : province);
  }
  if (path === "/api/stories") {
    return json(res, url.searchParams.get("provinceId") === sample.provinceId ? [sample] : []);
  }
  if (["/api/herbs", "/api/villages", "/api/songs", "/api/festivals"].includes(path)) return json(res, []);
  if (path.startsWith("/api/")) return json(res, { error: "This action requires the full app." }, 404);

  res.setHeader("Content-Security-Policy", "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-src 'none'; worker-src 'none'; connect-src 'self'");
  if (!extname(path)) return res.writeHead(200, { "Content-Type": "text/html" }).end(html);
  const neutralPhoto = path.startsWith("/media/provinces/") && /\.(jpe?g|webp)$/i.test(path);
  const assetPath = neutralPhoto ? "/images/coastal-village.png" : path;
  const asset = resolve(dist, `.${assetPath}`);
  if (!asset.startsWith(`${dist}${sep}`) || !types.has(extname(asset)) || path === "/sw.js") {
    return res.writeHead(404).end();
  }
  const file = await stat(asset).catch(() => null);
  if (!file?.isFile()) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": types.get(extname(asset)) });
  createReadStream(asset).on("error", () => res.destroy()).pipe(res);
});

server.on("error", (error) => {
  console.error(`Preview server could not start: ${error.message}`);
  if (error.code === "EADDRINUSE") console.error("Try another port: node demo/preview.mjs 4174");
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  console.log(`Open http://127.0.0.1:${port} and choose Continue as guest. Press Ctrl+C to stop.`);
});
