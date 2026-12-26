/* Vor jedem Hochladen ausführen: node werkzeug/stand.js
   Schreibt den neuen Stand in stand.txt, index.html und sw.js, damit alle Geräte die neue Fassung holen. */
const fs = require('fs'), path = require('path'), w = path.join(__dirname, '..');
const t = Object.fromEntries(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map(p => [p.type, p.value]));
const stand = `${t.year}${t.month}${t.day}-${t.hour}${t.minute}`; let h = fs.readFileSync(path.join(w, 'index.html'), 'utf8');
h = h.replace(/<script src="([\w-]+\.js)(\?v=[\w-]+)?">/g, `<script src="$1?v=${stand}">`).replace(/data-stand="[^"]*">[^<]*</, `data-stand="${stand}">Stand ${t.day}.${t.month}., ${t.hour}:${t.minute} Uhr<`);
fs.writeFileSync(path.join(w, 'index.html'), h); const sw = path.join(w, 'sw.js'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/const STAND = '[^']*'/, `const STAND = '${stand}'`).replace(/const TEILE = \[[^\]]*\];/, `const TEILE = [${[...h.matchAll(/<script src="([\w-]+\.js\?v=[\w-]+)">/g)].map(m => `'${m[1]}'`).join(', ')}];`)); fs.writeFileSync(path.join(w, 'stand.txt'), stand); console.log(stand);
