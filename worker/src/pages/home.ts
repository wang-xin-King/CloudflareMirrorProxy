import type { RuntimeConfig } from "../types";
import { listEnabledProxies } from "../config";
import { SOURCE_CATALOG, renderConfigure } from "../catalog";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function categoryLabel(category: string): string {
  const map: Record<string, string> = {
    language: "\u8bed\u8a00\u751f\u6001",
    container: "\u5bb9\u5668",
    vcs: "\u4ee3\u7801\u6258\u7ba1",
    toolchain: "\u5de5\u5177\u94fe",
    os: "\u7cfb\u7edf\u4ed3\u5e93",
  };
  return map[category] || category;
}

export function renderHomePage(config: RuntimeConfig): Response {
  const base = config.publicBaseUrl.replace(/\/+$/, "");
  const host = base.replace(/^https?:\/\//, "");
  const enabled = new Set(listEnabledProxies(config));
  const sources = SOURCE_CATALOG.filter((entry) => enabled.has(entry.code as never));
  const categories = [...new Set(sources.map((s) => s.category))];

  const categorySections = categories
    .map((category) => {
      const items = sources.filter((s) => s.category === category);
      const cards = items
        .map((entry) => {
          const commands = renderConfigure(entry, base)
            .map((line) => "<code>" + escapeHtml(line) + "</code>")
            .join("");
          return [
            '<article class="card" data-name="' + escapeHtml(entry.name.toLowerCase()) + '" data-code="' + escapeHtml(entry.code) + '">',
            '<div class="card-top"><h3>' + escapeHtml(entry.name) + '</h3><span class="tag">' + escapeHtml(entry.code) + "</span></div>",
            '<p class="muted">\u8def\u5f84 <code>' + escapeHtml(entry.path) + "</code></p>",
            '<div class="commands">' + commands + "</div>",
            "</article>",
          ].join("");
        })
        .join("\n");
      return [
        '<section class="section" data-category="' + escapeHtml(category) + '">',
        '<div class="section-head"><h2>' + escapeHtml(categoryLabel(category)) + '</h2><span class="count">' + items.length + "</span></div>",
        '<div class="grid">' + cards + "</div>",
        "</section>",
      ].join("");
    })
    .join("\n");

  const creds = [
    config.dockerHubCredential ? "Docker Hub" : null,
    config.ghcrCredential ? "GHCR" : null,
    config.quayCredential ? "Quay" : null,
    config.githubToken ? "GitHub Token" : null,
  ].filter(Boolean);

  const css = [
    ":root{color-scheme:light dark;--bg0:#070b14;--bg1:#0d1526;--panel:rgba(18,28,48,.82);--panel-solid:#121c30;--text:#eaf0ff;--muted:#93a4c7;--accent:#6aa6ff;--border:rgba(255,255,255,.08);--ok:#3dd68c;--shadow:0 18px 50px rgba(0,0,0,.28);--radius:18px;font-family:Segoe UI,ui-sans-serif,system-ui,sans-serif}",
    "@media (prefers-color-scheme:light){:root{--bg0:#f4f7fc;--bg1:#e8eef9;--panel:rgba(255,255,255,.88);--panel-solid:#fff;--text:#12203a;--muted:#5d6f8f;--accent:#2563eb;--border:rgba(15,23,42,.08);--shadow:0 16px 40px rgba(15,23,42,.08)}}",
    "*{box-sizing:border-box}body{margin:0;color:var(--text);min-height:100vh;line-height:1.55;background:radial-gradient(900px 500px at 10% -10%,rgba(106,166,255,.25),transparent 55%),radial-gradient(700px 420px at 100% 0%,rgba(79,209,197,.16),transparent 50%),linear-gradient(180deg,var(--bg0),var(--bg1))}",
    ".wrap{max-width:1180px;margin:0 auto;padding:36px 18px 80px}",
    ".hero{display:grid;gap:18px;padding:28px;border:1px solid var(--border);border-radius:22px;background:var(--panel);backdrop-filter:blur(12px);box-shadow:var(--shadow)}",
    ".hero h1{margin:0;font-size:clamp(1.8rem,3vw,2.4rem);letter-spacing:-.02em}",
    ".lead{margin:0;color:var(--muted);max-width:760px}",
    ".pills{display:flex;flex-wrap:wrap;gap:10px}",
    ".pill{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);background:color-mix(in srgb,var(--panel-solid) 88%,transparent);border-radius:999px;padding:7px 12px;font-size:.9rem}",
    ".dot{width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 4px color-mix(in srgb,var(--ok) 20%,transparent)}",
    ".toolbar{margin-top:22px;display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}",
    ".search{width:100%;border:1px solid var(--border);background:var(--panel);color:var(--text);border-radius:14px;padding:12px 14px;outline:none}",
    ".quick{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:28px 0 8px}",
    ".section{margin-top:34px}.section-head{display:flex;align-items:center;gap:10px;margin-bottom:14px}.section-head h2{margin:0;font-size:1.2rem}",
    ".count{min-width:28px;height:28px;border-radius:999px;display:inline-grid;place-items:center;font-size:.82rem;color:var(--muted);border:1px solid var(--border);background:var(--panel)}",
    ".grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}",
    ".card{background:var(--panel);border:1px solid var(--border);border-radius:var(--radius);padding:16px;box-shadow:var(--shadow);transition:transform .15s ease,border-color .15s ease}",
    ".card:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--accent) 40%,var(--border))}",
    ".card-top{display:flex;justify-content:space-between;gap:10px;align-items:start}.card h3{margin:0;font-size:1.02rem}",
    ".tag{font-size:.75rem;color:var(--accent);border:1px solid color-mix(in srgb,var(--accent) 35%,var(--border));background:color-mix(in srgb,var(--accent) 10%,transparent);border-radius:999px;padding:2px 8px;white-space:nowrap}",
    ".muted{color:var(--muted);margin:10px 0 12px;font-size:.92rem}",
    "code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.82rem;background:color-mix(in srgb,var(--panel-solid) 70%,#000 8%);padding:2px 6px;border-radius:8px;word-break:break-all}",
    ".commands{display:grid;gap:6px}.commands code{display:block;width:100%;padding:8px 10px;border:1px solid var(--border)}",
    "a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}",
    "footer{margin-top:48px;color:var(--muted);font-size:.92rem;border-top:1px solid var(--border);padding-top:18px}",
    ".hidden{display:none!important}@media (max-width:720px){.toolbar{grid-template-columns:1fr}.hero{padding:20px}}",
  ].join("");

  const html = [
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    "<title>" + escapeHtml(config.appName) + "</title>",
    "<style>" + css + "</style></head><body><div class=\"wrap\">",
    '<header class="hero"><div><h1>' + escapeHtml(config.appName) + "</h1>",
    '<p class="lead">\u8fd0\u884c\u5728 Cloudflare Workers \u4e0a\u7684\u72ec\u7acb\u591a\u6e90\u955c\u50cf\u4ee3\u7406\u3002\u4e00\u952e\u90e8\u7f72\uff0c\u7edf\u4e00\u63a5\u5165 npm\u3001PyPI\u3001crates\u3001Docker/OCI\u3001GitHub \u7b49\u5e38\u7528\u6e90\u3002</p></div>',
    '<div class="pills">',
    '<span class="pill"><span class="dot"></span> Online</span>',
    '<span class="pill">Base <code>' + escapeHtml(base) + "</code></span>",
    '<span class="pill">Sources ' + sources.length + "</span>",
    '<span class="pill">v' + escapeHtml(config.appVersion) + "</span>",
    '<span class="pill">Creds ' + (creds.length ? escapeHtml(creds.join(", ")) : "none") + "</span>",
    '<span class="pill"><a href="/healthz">/healthz</a></span>',
    '<span class="pill"><a href="/api/sources">/api/sources</a></span>',
    '<span class="pill"><a href="/api/config">/api/config</a></span>',
    "</div></header>",
    '<div class="toolbar"><input id="q" class="search" type="search" placeholder="\u641c\u7d22\u955c\u50cf\u6e90\uff1anpm / docker / github / pypi ..." />',
    '<span class="pill">\u7ed3\u679c <strong id="result-count">' + sources.length + "</strong></span></div>",
    '<section class="section"><div class="section-head"><h2>\u5feb\u901f\u5f00\u59cb</h2></div><div class="quick">',
    '<article class="card"><h3>npm</h3><div class="commands"><code>npm config set registry ' + escapeHtml(base) + "/npm</code></div></article>",
    '<article class="card"><h3>PyPI</h3><div class="commands"><code>pip config set global.index-url ' + escapeHtml(base) + "/pypi/simple/</code></div></article>",
    '<article class="card"><h3>Docker</h3><div class="commands"><code>docker pull ' + escapeHtml(host) + "/nginx</code><code>docker pull " + escapeHtml(host) + "/ghcr.io/owner/image:tag</code></div></article>",
    '<article class="card"><h3>GitHub</h3><div class="commands"><code>git config --global url."' + escapeHtml(base) + '/https://github.com/".insteadOf https://github.com/</code></div></article>',
    "</div></section>",
    categorySections,
    "<footer><p>\u63d0\u793a\uff1aDocker Hub \u533f\u540d\u9650\u989d\u7d27\u5f20\u65f6\u8bf7\u914d\u7f6e <code>DOCKERHUB_USERNAME</code>/<code>DOCKERHUB_TOKEN</code>\uff1bGHCR \u5efa\u8bae\u914d\u7f6e <code>GITHUB_TOKEN</code>\u3002</p>",
    "<p>\u4e5f\u53ef <code>docker login " + escapeHtml(host) + "</code>\u3002\u914d\u7f6e\u4f4d\u4e8e\u90e8\u7f72\u5305 <code>config/sources/*.json</code> \u4e0e <code>config/upstreams.json</code>\u3002</p></footer>",
    "</div>",
    "<script>(function(){const input=document.getElementById('q');const resultCount=document.getElementById('result-count');const cards=[...document.querySelectorAll('article.card[data-code]')];const sections=[...document.querySelectorAll('section.section[data-category]')];function applyFilter(){const q=(input.value||'').trim().toLowerCase();let shown=0;for(const card of cards){const hit=!q||card.dataset.name.includes(q)||card.dataset.code.includes(q);card.classList.toggle('hidden',!hit);if(hit)shown+=1;}for(const section of sections){const any=[...section.querySelectorAll('article.card[data-code]')].some((c)=>!c.classList.contains('hidden'));section.classList.toggle('hidden',!any);}resultCount.textContent=String(shown);}input.addEventListener('input',applyFilter);})();</script>",
    "</body></html>",
  ].join("");

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=60",
    },
  });
}
