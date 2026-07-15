// 轻量 Markdown -> HTML 转换器（无外部依赖，离线可用）
// 用法: node md2html.js <输入.md> <输出.html> [标题]
const fs = require('fs');
const path = require('path');

const CSS = `
:root{--bg:#F7F9FC;--card:#FFFFFF;--text:#1C2024;--sub:#5B6470;--hint:#8A93A0;--line:#E3E8EF;--accent:#2D6AE8;--accent-soft:#E6F1FB;--radius:12px;--font-sans:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;--font-mono:"IBM Plex Mono",ui-monospace,Consolas,monospace}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:var(--font-sans);background:var(--bg);color:var(--text);line-height:1.75;-webkit-font-smoothing:antialiased}
.wrap{max-width:920px;margin:0 auto;padding:32px 24px 56px}
header{border-bottom:1px solid var(--line);padding-bottom:18px;margin-bottom:28px;display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:12px}
.title{font-size:24px;font-weight:700}
.back{font-size:13px;color:var(--accent);text-decoration:none;font-weight:600}
.back:hover{text-decoration:underline}
.subtitle{color:var(--sub);font-size:13px;margin-top:6px}
h1{font-size:24px;font-weight:700;margin:0 0 8px}
h2{font-size:18px;font-weight:700;margin:32px 0 14px;display:flex;align-items:center;gap:10px}
h2::before{content:"";width:4px;height:18px;background:var(--accent);border-radius:2px}
h3{font-size:15px;font-weight:700;margin:22px 0 10px;color:var(--text)}
p{margin:10px 0;color:var(--sub);font-size:14px}
ul,ol{margin:10px 0 10px 22px;color:var(--sub);font-size:14px}
li{margin:6px 0}
strong{color:var(--text)}
code{font-family:var(--font-mono);font-size:12.5px;background:var(--accent-soft);color:var(--accent);padding:2px 6px;border-radius:6px}
pre{background:#0C447C;color:#E6F1FB;padding:16px;border-radius:var(--radius);overflow:auto;margin:14px 0}
pre code{background:transparent;color:inherit;padding:0}
blockquote{background:var(--accent-soft);border-left:3px solid var(--accent);padding:12px 18px;border-radius:0 var(--radius) var(--radius) 0;margin:14px 0;color:var(--text);font-size:14px}
hr{border:none;border-top:1px solid var(--line);margin:24px 0}
.table-wrap{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;margin:14px 0;box-shadow:0 2px 10px rgba(0,0,0,.03)}
table{width:100%;border-collapse:collapse;font-size:13.5px}
th{background:var(--accent-soft);color:var(--accent);font-weight:700;text-align:left;padding:12px 14px;white-space:nowrap}
td{padding:12px 14px;border-bottom:1px solid var(--line);vertical-align:top;color:var(--sub)}
tr:last-child td{border-bottom:none}
tr:hover td{background:#FAFBFD}
a{color:var(--accent)}
footer{margin-top:40px;padding-top:16px;border-top:1px solid var(--line);font-size:12px;color:var(--hint);text-align:center}
@media(max-width:760px){.table-wrap{overflow-x:auto}table{min-width:680px}}
`;

function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function inline(t){
  t = esc(t);
  t = t.replace(/`([^`]+)`/g,'<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*]+)\*/g,'$1<em>$2</em>');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,'<a href="$2">$1</a>');
  return t;
}
function splitRow(r){
  let cells = r.trim().split('|');
  if(cells.length && cells[0]==='') cells.shift();
  if(cells.length && cells[cells.length-1]==='') cells.pop();
  return cells.map(c=>c.trim());
}
function isSep(r){ return r.trim().startsWith('|') && splitRow(r).every(c=>/^:?-+:?$/.test(c)); }
function isSpecial(l){
  return /^(#{1,6})\s/.test(l) || l.trim().startsWith('```') || l.trim().startsWith('>') ||
         /^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l) || /^---+$/.test(l.trim()) || l.trim().startsWith('|');
}
function mdToHtml(md){
  const lines = md.split('\n');
  let out = '', i = 0;
  while(i < lines.length){
    const line = lines[i];
    if(line.trim().startsWith('```')){
      i++; let code=[];
      while(i<lines.length && !lines[i].trim().startsWith('```')){ code.push(lines[i]); i++; }
      i++;
      out += '<pre><code>'+esc(code.join('\n'))+'</code></pre>'; continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if(h){ const lv=h[1].length; out += `<h${lv}>${inline(h[2])}</h${lv}>`; i++; continue; }
    if(/^---+$/.test(line.trim())){ out += '<hr>'; i++; continue; }
    if(line.trim().startsWith('>')){
      const q=[];
      while(i<lines.length && lines[i].trim().startsWith('>')){ q.push(lines[i].trim().replace(/^>\s?/,'')); i++; }
      out += '<blockquote>'+inline(q.join(' '))+'</blockquote>'; continue;
    }
    if(line.trim().startsWith('|') && i+1<lines.length && isSep(lines[i+1])){
      const heads = splitRow(line).map(c=>inline(c));
      i += 2; const rows=[];
      while(i<lines.length && lines[i].trim().startsWith('|')){ rows.push(splitRow(lines[i]).map(c=>inline(c))); i++; }
      let t = '<div class="table-wrap"><table><tr>'+heads.map(c=>`<th>${c}</th>`).join('')+'</tr>';
      rows.forEach(r=>{ t += '<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>'; });
      t += '</table></div>'; out += t; continue;
    }
    if(/^\s*[-*]\s+/.test(line)){
      const items=[];
      while(i<lines.length && /^\s*[-*]\s+/.test(lines[i])){ items.push(inline(lines[i].replace(/^\s*[-*]\s+/,''))); i++; }
      out += '<ul>'+items.map(it=>`<li>${it}</li>`).join('')+'</ul>'; continue;
    }
    if(/^\s*\d+\.\s+/.test(line)){
      const items=[];
      while(i<lines.length && /^\s*\d+\.\s+/.test(lines[i])){ items.push(inline(lines[i].replace(/^\s*\d+\.\s+/,''))); i++; }
      out += '<ol>'+items.map(it=>`<li>${it}</li>`).join('')+'</ol>'; continue;
    }
    if(line.trim()!==''){
      const para=[];
      while(i<lines.length && lines[i].trim()!=='' && !isSpecial(lines[i])){ para.push(inline(lines[i])); i++; }
      out += '<p>'+para.join('<br>')+'</p>'; continue;
    }
    i++;
  }
  return out;
}

function convert(mdPath, htmlPath, titleOverride){
  const md = fs.readFileSync(mdPath,'utf8');
  const html = mdToHtml(md);
  const firstH1 = (md.match(/^#\s+(.*)$/m)||[])[1] || path.basename(mdPath,'.md');
  const title = titleOverride || firstH1;
  const page = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${esc(title)}</title><style>${CSS}</style></head><body><div class="wrap"><header><div><div class="title">${esc(title)}</div><div class="subtitle">求职工作台 · 产品文档</div></div><a class="back" href="产品包总览.html">← 返回产品包总览</a></header>${html}<footer>求职工作台 · 由 Markdown 自动转换 · 2026-07-14</footer></div></body></html>`;
  fs.writeFileSync(htmlPath, page, 'utf8');
  console.log('converted:', mdPath, '->', htmlPath);
}

// 调用方式：
//   node md2html.js                 -> 批处理下方 targets（产品包目录）
//   node md2html.js a.md b.html     -> 仅转换单个文件
const dir = path.dirname(__dirname);
if(process.argv[2] && process.argv[3]){
  convert(path.resolve(process.argv[2]), path.resolve(process.argv[3]));
} else {
  const targets = [
    ['求职工作台_产品定义书.md','求职工作台_产品定义书.html'],
  ];
  for(const [src,dst] of targets){
    const sp = path.join(dir, src), dp = path.join(dir, dst);
    if(fs.existsSync(sp)) convert(sp, dp);
    else console.warn('skip (not found):', sp);
  }
}
