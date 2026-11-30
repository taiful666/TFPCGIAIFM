// The Android app opens the live web app (server.url in capacitor.config.json),
// so every update on GitHub Pages reaches the phone without a new APK.
// www/ only holds the small page shown when there is no internet.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const www = join(dirname(fileURLToPath(import.meta.url)), 'www');
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
const page = `<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TF Post Maker</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0f3d2e;color:#fff;font:16px/1.6 sans-serif;text-align:center;padding:24px}
button{margin-top:18px;padding:12px 26px;border:0;border-radius:12px;background:#e6c35c;color:#14231b;font-size:16px;font-weight:700}</style></head>
<body><div><h2>ইন্টারনেট সংযোগ নেই</h2><p>TF Post Maker খুলতে ইন্টারনেট লাগবে।<br>সংযোগ চালু করে আবার চেষ্টা করুন।</p>
<button onclick="location.href='https://taiful666.github.io/TFPCGIAIFM/'">আবার চেষ্টা করুন</button></div></body></html>`;
writeFileSync(join(www, 'index.html'), page);
writeFileSync(join(www, 'offline.html'), page);
console.log('www ready');
