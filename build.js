/* Gera index.html (arquivo único) a partir de index.tpl.html + style.css + core.js + app.js */
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const tpl = fs.readFileSync(path.join(dir, 'index.tpl.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'style.css'), 'utf8').trim();
const core = fs.readFileSync(path.join(dir, 'core.js'), 'utf8').trim();
const app = fs.readFileSync(path.join(dir, 'app.js'), 'utf8').trim();
if (!tpl.includes('/*__CSS__*/') || !tpl.includes('/*__JS__*/')) {
  console.error('index.tpl.html sem os marcadores /*__CSS__*/ e /*__JS__*/');
  process.exit(1);
}
const html = tpl.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => core + '\n' + app);
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log('index.html gerado:', Math.round(html.length / 1024), 'KB');
