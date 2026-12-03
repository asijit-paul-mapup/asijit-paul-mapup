// Builds this profile: README.md and the pictures in assets/. Run by .github/workflows/main.yml once a day.
// Everything is drawn here as SVG and committed, so the page does not depend on anyone else's image service.
const fs = require("fs");

const USER = "asijit-paul-mapup";
// My personal account: the open-source work shown here lives there.
const PERSONAL = "paulasijit";
const C = { bg: "#0a0a0a", panel: "#000000", line: "#2a2a2a", fg: "#c9c7c4", text: "#b9b7b3", muted: "#918f8c", dim: "#797775",
  blue: "#77a8cd", yellow: "#c1a45f", green: "#7ead79", red: "#d77f7c", magenta: "#ad89b9", cyan: "#64a9ab" };
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const LANG_COLOR = { JavaScript: C.yellow, TypeScript: C.blue, Go: C.cyan, Python: C.green, Shell: C.muted, Java: C.red, CSS: C.magenta, HTML: C.red, "Jupyter Notebook": C.blue, Batchfile: C.dim, PHP: C.magenta, "C++": C.blue, C: C.dim };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, "")}k` : String(n));

async function get(url, token) {
  const github = url.startsWith("https://api.github.com");
  const headers = { "User-Agent": "profile-readme", Accept: github ? "application/vnd.github+json" : "application/json" };
  if (token && github) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function facts() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  // What was known the last time this ran: a failed request keeps the old number instead of a hole.
  let last = {};
  try { last = JSON.parse(fs.readFileSync("assets/facts.json", "utf8")); } catch { /* first run */ }
  const f = { ...last };
  try {
    const user = await get(`https://api.github.com/users/${USER}`, token);
    f.followers = user.followers;
    f.repos = user.public_repos;
    f.since = new Date(user.created_at).getFullYear();
    const repos = await get(`https://api.github.com/users/${PERSONAL}/repos?per_page=100`, token);
    f.repoStars = Object.fromEntries(repos.filter((r) => r.name === "herdr-config").map((r) => [r.name, r.stargazers_count]));
    // Contributions as the public sees them. Only on GitHub's runner: its token is not mine, so private work stays out.
    if (process.env.GITHUB_ACTIONS && token) {
      const r = await fetch("https://api.github.com/graphql", { method: "POST", headers: { Authorization: `Bearer ${token}`, "User-Agent": "profile-readme" },
        body: JSON.stringify({ query: `{ user(login:"${USER}"){ contributionsCollection{ contributionCalendar{ totalContributions } } } }` }) });
      const n = (await r.json())?.data?.user?.contributionsCollection?.contributionCalendar?.totalContributions;
      if (Number.isFinite(n)) f.contributions = n;
    }
  } catch (e) { console.error("github:", e.message); }
  try {
    const ext = await get("https://open-vsx.org/api/GitANyUpdate/git-any-update");
    f.downloads = ext.downloadCount;
    f.extVersion = ext.version;
  } catch (e) { console.error("open-vsx:", e.message); }
  return f;
}

// A window like a terminal's: title bar, then whatever `body` draws under it.
function frame(w, h, title, body, extraStyle = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<style>text{font-family:${MONO};font-size:14px;fill:${C.text}}.m{fill:${C.muted}}.d{fill:${C.dim}}.b{fill:${C.blue}}.y{fill:${C.yellow}}.g{fill:${C.green}}.r{fill:${C.red}}.p{fill:${C.magenta}}.c{fill:${C.cyan}}.f{fill:${C.fg}}.s{font-size:12px}.h{font-size:16px;font-weight:600}${extraStyle}</style>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="${C.panel}" stroke="${C.line}"/>
<rect x="1" y="1" width="${w - 2}" height="30" fill="${C.bg}"/>
<line x1="0" y1="31.5" x2="${w}" y2="31.5" stroke="${C.line}"/>
<rect x="14" y="12" width="8" height="8" fill="${C.dim}"/><rect x="28" y="12" width="8" height="8" fill="${C.dim}" opacity=".6"/><rect x="42" y="12" width="8" height="8" fill="${C.dim}" opacity=".35"/>
<text x="64" y="21" class="m s">${esc(title)}</text>
${body}
</svg>
`;
}

function header() {
  const lines = [
    [["$ ", "d"], ["whoami", "f"]],
    [["Asijit Paul", "f h"], ["  ·  Kolkata, India", "m"]],
    [],
    [["$ ", "d"], ["cat ", "f"], ["roles.txt", "b"]],
    [["Senior SDE", "y"], ["  ·  ", "d"], ["CISO", "r"], ["  ·  ", "d"], ["Security Researcher", "g"], ["   @ ", "m"], ["MapUp", "b"]],
    [],
    [["$ ", "d"], ["cat ", "f"], ["team.txt", "b"]],
    [["The intelligence layer for transportation economics.", "f"]],
    [],
    [["$ ", "d"], ["ls ", "f"], ["after-hours/", "b"]],
    [["herdr-config", "y"], ["    ", ""], ["GitAnyUpdate", "g"]],
  ];
  let body = "", t = 0;
  lines.forEach((spans, i) => {
    if (!spans.length) return;
    const y = 62 + i * 23;
    const text = spans.map(([s, cls]) => `<tspan${cls ? ` class="${cls}"` : ""} xml:space="preserve">${esc(s)}</tspan>`).join("");
    body += `<text x="24" y="${y}" class="l" style="animation-delay:${(t * 0.45).toFixed(2)}s">${text}</text>\n`;
    t += 1;
  });
  const y = 62 + lines.length * 23;
  body += `<text x="24" y="${y}" class="l" style="animation-delay:${(t * 0.45).toFixed(2)}s"><tspan class="d">$ </tspan></text>`;
  body += `<rect x="41" y="${y - 13}" width="9" height="17" fill="${C.text}" class="k" style="animation-delay:${(t * 0.45).toFixed(2)}s"/>`;
  const style = `.l{animation:in .3s ease-out backwards}.k{animation:blink 1.1s steps(1) infinite}@keyframes in{from{opacity:0}}@keyframes blink{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.l,.k{animation:none}}`;
  return frame(840, y + 26, "asijit@mapup: ~", body, style);
}

function card(name, tag, tagClass, blurb, foot) {
  const words = blurb.split(" "), rows = [""];
  for (const w of words) {
    if ((rows[rows.length - 1] + " " + w).trim().length > 44) rows.push(w);
    else rows[rows.length - 1] = (rows[rows.length - 1] + " " + w).trim();
  }
  let body = `<text x="20" y="62" class="f h">${esc(name)}</text>`;
  body += `<text x="392" y="62" text-anchor="end" class="${tagClass} s">${esc(tag)}</text>`;
  rows.slice(0, 3).forEach((r, i) => { body += `<text x="20" y="${90 + i * 20}" class="m" style="font-size:13px">${esc(r)}</text>`; });
  body += `<line x1="20" y1="154" x2="392" y2="154" stroke="${C.line}"/>`;
  let x = 20;
  for (const [label, cls, dot] of foot) {
    if (dot) { body += `<rect x="${x}" y="167" width="8" height="8" fill="${dot}"/>`; x += 14; }
    body += `<text x="${x}" y="176" class="${cls} s">${esc(label)}</text>`;
    x += label.length * 7.3 + 18;
  }
  return frame(412, 194, name, body);
}

function stats(f) {
  const year = new Date().getUTCFullYear();
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  const progress = (Date.now() - start) / (end - start);
  const tiles = [
    ...((f.contributions ?? 0) >= 200 ? [[num(f.contributions), "contributions, last year", "g"]] : []),
    [num(f.downloads ?? 0), "extension downloads", "y"],
    [num(f.followers ?? 0), "followers", "p"],
    [`${year - (f.since ?? year)}y`, "on this account", "c"],
  ];
  let body = "";
  tiles.forEach(([value, label, cls], i) => {
    const x = 24 + i * 200;
    body += `<text x="${x}" y="78" class="${cls}" style="font-size:28px;font-weight:600">${esc(value)}</text><text x="${x}" y="100" class="m s">${esc(label)}</text>`;
  });
  body += `<line x1="24" y1="122" x2="816" y2="122" stroke="${C.line}"/>`;
  body += `<text x="24" y="148" class="d s">${year} is ${(progress * 100).toFixed(1)}% done</text>`;
  body += `<rect x="24" y="160" width="792" height="6" fill="${C.line}"/><rect x="24" y="160" width="${(792 * progress).toFixed(1)}" height="6" fill="${C.blue}"/>`;
  return frame(840, 190, "stats --live", body);
}

// What I do, as four panes of one window.
function areas() {
  const panes = [
    ["backend", "y", "Backend and data", ["APIs and services for", "tolls, routing, maps, GPS", "and fleet data."]],
    ["security", "r", "Security", ["I lead security for the", "company: research, review,", "triage and hardening."]],
    ["cloud", "b", "Cloud and DevOps", ["Infra, containers, CI/CD", "and keeping production", "healthy."]],
    ["agents", "g", "AI agent workflows", ["Teams of coding agents on", "real engineering work, and", "the tooling to run them."]],
  ];
  let body = "";
  panes.forEach(([tag, cls, title, lines], i) => {
    const x = 1 + i * 209.5;
    if (i) body += `<line x1="${x}" y1="32" x2="${x}" y2="188" stroke="${C.line}"/>`;
    body += `<text x="${x + 18}" y="60" class="${cls} s">${esc(tag)}/</text>`;
    body += `<text x="${x + 18}" y="86" class="f" style="font-size:15px;font-weight:600">${esc(title)}</text>`;
    lines.forEach((l, j) => { body += `<text x="${x + 18}" y="${112 + j * 19}" class="m" style="font-size:11.5px">${esc(l)}</text>`; });
  });
  body += `<line x1="0" y1="188.5" x2="840" y2="188.5" stroke="${C.line}"/>`;
  body += `<text x="19" y="210" class="d s">also: frontend and dashboards, when the product needs a face</text>`;
  return frame(840, 226, "work --areas", body);
}

function readme(f) {
  return `<a href="https://github.com/${USER}"><img src="assets/header.svg" width="100%" alt="Asijit Paul, Senior SDE, CISO and security researcher at MapUp, Kolkata, India"></a>

I'm Asijit. At [MapUp](https://mapup.ai) I wear three hats: **Senior Software Development Engineer**, **CISO**, and **security researcher**. This is my work account; most of what I do here lives in private repositories.

## What I do

<img src="assets/areas.svg" width="100%" alt="Four areas: backend and data, security, cloud and DevOps, AI agent workflows">

MapUp builds the intelligence layer for transportation economics. My part of that:

- **Build** the backend: APIs and services for tolls, routing and maps, and GPS and fleet data.
- **Secure** it: I lead security for the company, and do the research, reviews and triage myself.
- **Run** it: cloud infrastructure, containers and CI/CD.
- **Multiply** it: I run teams of AI coding agents on real engineering work and build the tooling that makes that practical.
- **Show** it: frontend and dashboards when the product needs a face.

## After hours

Open-source tools I build on my personal account, [@${PERSONAL}](https://github.com/${PERSONAL}).

<a href="https://github.com/${PERSONAL}/herdr-config"><img src="assets/herdr-preview.png" width="100%" alt="herdr-config: a true-black workspace with a sidebar of agent seats, a terminal, and a code editor with a completion bar"></a>

<p>
<a href="https://github.com/${PERSONAL}/herdr-config"><img src="assets/card-herdr.svg" width="49%" alt="herdr-config: a true-black Herdr workspace with a built-in code editor and an agent status board"></a>
<a href="https://open-vsx.org/extension/GitANyUpdate/git-any-update"><img src="assets/card-gitanyupdate.svg" width="49%" alt="GitAnyUpdate: manage GitHub Projects V2 from VS Code"></a>
</p>

- **[herdr-config](https://github.com/${PERSONAL}/herdr-config)** is a layout and two mods for [Herdr](https://herdr.dev), the app for running coding agents in terminals: a code editor with completion and format-on-save, and a board that shows which agent is waiting for you.
- **[GitAnyUpdate](https://open-vsx.org/extension/GitANyUpdate/git-any-update)** lets you manage GitHub Projects V2 without leaving VS Code. ${num(f.downloads ?? 0)} downloads on Open VSX.

## Numbers

<img src="assets/stats.svg" width="100%" alt="${num(f.downloads ?? 0)} extension downloads, ${f.followers ?? 0} followers">

<sub>Drawn by a script in this repo once a day. No third-party badge services.</sub>

## Toolbox

| | |
|---|---|
| **Languages** | Go · Python · JavaScript · TypeScript · Java · C/C++ · SQL · Shell |
| **Frontend** | React · Node.js |
| **Infra** | AWS · Docker · Kubernetes · Linux · CI/CD |
| **Security** | Security research · application and cloud security |
| **Daily drivers** | Claude Code · Herdr · OpenRig · VS Code |

## Find me

[LinkedIn](https://www.linkedin.com/in/asijit-paul-2142881a2/) · [X](https://twitter.com/asijit_paul) · [Personal GitHub](https://github.com/${PERSONAL})
`;
}

(async () => {
  const f = await facts();
  fs.mkdirSync("assets", { recursive: true });
  fs.writeFileSync("assets/facts.json", JSON.stringify(f, null, 2) + "\n");
  fs.writeFileSync("assets/header.svg", header());
  fs.writeFileSync("assets/stats.svg", stats(f));
  fs.writeFileSync("assets/areas.svg", areas());
  const star = (repo) => `★ ${f.repoStars?.[repo] ?? 0}`;
  fs.writeFileSync("assets/card-herdr.svg", card("herdr-config", "Herdr layout + mods", "y", "A true-black Herdr workspace with a built-in code editor and an agent status board.", [["JavaScript", "m", C.yellow], [star("herdr-config"), "y"], ["MIT", "d"]]));
  fs.writeFileSync("assets/card-gitanyupdate.svg", card("GitAnyUpdate", "VS Code extension", "g", "Manage GitHub Projects V2 from VS Code: boards, items and status without leaving the editor.", [["TypeScript", "m", C.blue], [`${num(f.downloads ?? 0)} downloads`, "g"], [`v${f.extVersion ?? ""}`, "d"]]));
  fs.writeFileSync("README.md", readme(f));
})();
