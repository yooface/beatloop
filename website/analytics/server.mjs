import { createHash } from "node:crypto";
import { createReadStream, existsSync, promises as fs } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";

const port = Number(process.env.PORT || 3000);
const dataDirectory = resolve(process.env.DATA_DIRECTORY || "./data");
const dashboardPath = resolve(process.env.DASHBOARD_PATH || "./dashboard.html");
const privacySalt = process.env.PRIVACY_SALT || "change-this-before-production";
const maxBodyLength = 8 * 1024;

const tracker = `(() => {
  const endpoint = "https://analytics.beatloop.cc/event";
  const parameters = new URLSearchParams(window.location.search);
  const base = () => ({
    path: window.location.pathname,
    referrer: document.referrer,
    source: parameters.get("utm_source") || "",
    medium: parameters.get("utm_medium") || "",
    campaign: parameters.get("utm_campaign") || "",
  });
  const send = (event, extra = {}) => {
    const payload = JSON.stringify({ event, ...base(), ...extra });
    if (navigator.sendBeacon) navigator.sendBeacon(endpoint, new Blob([payload], { type: "text/plain" }));
    else fetch(endpoint, { method: "POST", mode: "no-cors", keepalive: true, body: payload });
  };
  send("pageview");
  document.addEventListener("click", (click) => {
    const link = click.target.closest("[data-analytics-event]");
    if (link) send(link.dataset.analyticsEvent);
  });
})();`;

function send(response, status, body = "", contentType = "text/plain; charset=utf-8") {
  response.writeHead(status, { "Content-Type": contentType, "Cache-Control": "no-store" });
  response.end(body);
}

function localDate(value = new Date()) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

function sanitize(value, limit = 240) {
  return typeof value === "string" ? value.replace(/[\r\n]/g, " ").slice(0, limit) : "";
}

function getSource(event) {
  if (event.source) return event.source;
  try { return new URL(event.referrer).hostname.replace(/^www\./, ""); } catch { return "直接访问"; }
}

async function readBody(request) {
  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > maxBodyLength) throw new Error("请求过大");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function collectSummary(days) {
  const result = { pageviews: 0, visitors: new Set(), downloads: 0, sources: new Map(), downloadTypes: new Map(), daily: new Map() };
  const start = new Date();
  start.setDate(start.getDate() - days + 1);
  const files = [];
  for (let index = 0; index < days; index += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    files.push(join(dataDirectory, `${localDate(date)}.jsonl`));
  }
  for (const file of files) {
    if (!existsSync(file)) continue;
    const lines = (await fs.readFile(file, "utf8")).trim().split("\n").filter(Boolean);
    for (const line of lines) {
      try {
        const event = JSON.parse(line);
        const day = event.date;
        if (!result.daily.has(day)) result.daily.set(day, { date: day, pageviews: 0, downloads: 0 });
        if (event.event === "pageview") {
          result.pageviews += 1;
          result.visitors.add(event.visitor);
          result.daily.get(day).pageviews += 1;
          const source = getSource(event);
          result.sources.set(source, (result.sources.get(source) || 0) + 1);
        }
        if (event.event.startsWith("download_")) {
          result.downloads += 1;
          result.daily.get(day).downloads += 1;
          result.downloadTypes.set(event.event, (result.downloadTypes.get(event.event) || 0) + 1);
        }
      } catch { /* 忽略单条损坏记录 */ }
    }
  }
  const sort = (map) => [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  return {
    pageviews: result.pageviews,
    visitors: result.visitors.size,
    downloads: result.downloads,
    sources: sort(result.sources),
    downloadTypes: sort(result.downloadTypes),
    daily: [...result.daily.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

await fs.mkdir(dataDirectory, { recursive: true });

createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  if (request.method === "GET" && url.pathname === "/tracker.js") return send(response, 200, tracker, "application/javascript; charset=utf-8");
  if (request.method === "POST" && url.pathname === "/event") {
    try {
      const payload = JSON.parse(await readBody(request));
      const now = new Date();
      const date = localDate(now);
      const forwarded = sanitize(request.headers["x-forwarded-for"] || request.socket.remoteAddress || "", 80).split(",")[0];
      const userAgent = sanitize(request.headers["user-agent"] || "", 300);
      const record = {
        date,
        time: now.toISOString(),
        event: sanitize(payload.event, 80),
        path: sanitize(payload.path, 240),
        source: sanitize(payload.source, 120),
        medium: sanitize(payload.medium, 120),
        campaign: sanitize(payload.campaign, 120),
        referrer: sanitize(payload.referrer, 240),
        visitor: createHash("sha256").update(`${privacySalt}:${date}:${forwarded}:${userAgent}`).digest("hex").slice(0, 24),
      };
      if (!record.event || !["pageview", "download_release", "download_windows", "download_mac_apple", "download_mac_intel"].includes(record.event)) return send(response, 400);
      await fs.appendFile(join(dataDirectory, `${date}.jsonl`), `${JSON.stringify(record)}\n`);
      return send(response, 204);
    } catch { return send(response, 400); }
  }
  if (request.method === "GET" && url.pathname === "/api/summary") {
    const days = Math.max(1, Math.min(90, Number(url.searchParams.get("days")) || 30));
    return send(response, 200, JSON.stringify(await collectSummary(days)), "application/json; charset=utf-8");
  }
  if (request.method === "GET" && url.pathname === "/") {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
    return createReadStream(dashboardPath).pipe(response);
  }
  return send(response, 404, "Not found");
}).listen(port, "127.0.0.1", () => console.log(`Beat Loop Analytics listening on ${port}`));
