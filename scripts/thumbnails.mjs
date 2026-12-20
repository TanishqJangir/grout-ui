// Photographs each component's /preview page for the library grids, in both
// themes, into public/thumbnails. Needs the site running, Chrome installed
// and Node 22.18 or later. How each one is framed lives in src/registry/framing.ts.
//
//   npm run thumbnails                              every component without a thumbnail
//   npm run thumbnails -- component/cards/clutch    just these, replacing what is there
//
// SITE_URL (default http://localhost:3000) and CHROME_PATH override the defaults.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { framingOf } from "../src/registry/framing.ts";

const site = process.env.SITE_URL ?? "http://localhost:3000";
const out = "public/thumbnails";
// Saved at twice a card's usual width, for sharp screens.
const savedWidth = 960;

const chrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome not found. Set CHROME_PATH to its executable.");

// Metadata files sit at the component's URL path: component/cards/clutch.ts.
const all = readdirSync("src/registry/metadata", { recursive: true })
  .filter((file) => file.endsWith(".ts"))
  .map((file) => file.replaceAll("\\", "/").replace(/\.ts$/, ""));
const asked = process.argv.slice(2);
const unknown = asked.filter((path) => !all.includes(path));
if (unknown.length) throw new Error(`Not in src/registry/metadata: ${unknown.join(", ")}`);
const file = (path, theme) => join(out, `${path}-${theme}.webp`);
const paths = asked.length
  ? asked
  : all.filter((path) => !existsSync(file(path, "light")) || !existsSync(file(path, "dark")));

const profile = mkdtempSync(join(tmpdir(), "grout-thumbnails-"));
const browser = spawn(chrome, [
  "--headless=new",
  "--remote-debugging-port=0",
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--hide-scrollbars",
  "about:blank",
]);
const exited = new Promise((resolve) => browser.once("exit", resolve));

try {
  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    browser.once("error", reject);
    browser.once("exit", () => reject(new Error(`Chrome quit early.\n${log}`)));
    browser.stderr.on("data", (chunk) => {
      log += chunk;
      const url = log.match(/ws:\/\/(\S+?)\/devtools\S+/);
      if (url) resolve(url[1]);
    });
  });
  const [page] = (await (await fetch(`http://${endpoint}/json`)).json()).filter((t) => t.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error("Could not connect to Chrome."));
  });

  let id = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data);
    const call = waiting.get(id);
    if (!call) return;
    waiting.delete(id);
    if (error) call.reject(new Error(error.message));
    else call.resolve(result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;

  for (const path of paths) {
    const url = `${site}/preview/${path}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    const { width, height, zoom, x, y, scroll, settle, stroke } = framingOf(`/${path}`);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    const clip = {
      x: (width - width / zoom) / 2 + x,
      y: (height - height / zoom) / 2 + y + scroll,
      width: width / zoom,
      height: height / zoom,
      scale: (savedWidth * zoom) / width,
    };
    for (const theme of ["light", "dark"]) {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      await send("Page.navigate", { url });
      while (!(await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState === "complete"`)))
        await sleep(100);
      // The preview's own buttons and the dev overlay are not the component.
      await evaluate(
        `document.head.insertAdjacentHTML("beforeend", "<style>nextjs-portal,button[aria-label^='Switch to'],[data-preview-controls]{display:none!important}</style>")`,
      );
      if (scroll) await evaluate(`scrollTo(0, ${scroll})`);
      await sleep(settle);
      for (let step = 0; stroke && step <= 30; step++) {
        const t = step / 30;
        await send("Input.dispatchMouseEvent", {
          type: "mouseMoved",
          x: width * (0.12 + 0.76 * t),
          y: height * (0.5 + 0.28 * Math.sin(t * Math.PI * 2)),
        });
        await sleep(8);
      }
      const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 82, clip });
      mkdirSync(dirname(file(path, theme)), { recursive: true });
      writeFileSync(file(path, theme), Buffer.from(data, "base64"));
    }
    console.log(`${path} done`);
  }
  // Closed, not killed, so Chrome lets go of its profile folder.
  await send("Browser.close");
  await exited;
  if (!paths.length) console.log("Every component has a thumbnail.");
} finally {
  browser.kill();
  await exited;
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
