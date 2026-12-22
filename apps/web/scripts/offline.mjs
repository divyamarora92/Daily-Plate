import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const paths = readdirSync("dist", { recursive: true }).filter(
  (p) => /\.(js|html|css|ttf)$/.test(p) && p !== "sw.js",
);
const hash = createHash("sha256");
for (const p of paths) hash.update(readFileSync("dist/" + p));
writeFileSync(
  "dist/sw.js",
  `
const version='dailyplate-'+${JSON.stringify(hash.digest("hex").slice(0, 16))}
const assets=${JSON.stringify(["/", ...paths.map((p) => "/" + p)])}
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(c=>c.addAll(assets))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dailyplate-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method==='GET'&&url.origin===location.origin&&assets.includes(url.pathname))
 event.respondWith(caches.open(version).then(c=>c.match(url.pathname)).then(r=>r||fetch(event.request)))
})
`,
);
