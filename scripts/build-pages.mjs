import fs from 'node:fs';
import path from 'node:path';
import { parseExceptions, visitContent } from './visit-content.mjs';
const content = visitContent(parseExceptions(process.env.ALL_NIGHT_CHANGES));
const out = 'dist';
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const header = fs.readFileSync('packages/ui/components/site-header.html','utf8').trim();
const footer = fs.readFileSync('packages/ui/components/site-footer.html','utf8').trim();
const publicBase = 'https://ebbykay.github.io/gracehillassembly/';
const publicPages = ['index', 'about', 'ministries', 'events', 'media', 'contact'];
const sitemapEntries = [];
for (const name of publicPages) {
  const canonical = new URL(name === 'index' ? '' : name + '.html', publicBase).href;
  sitemapEntries.push('  <url><loc>' + canonical + '</loc></url>');
  let source = fs.readFileSync('apps/website/'+name+'.html','utf8');
  if (!source.includes('<!-- SITE_HEADER -->') || !source.includes('<!-- SITE_FOOTER -->')) throw new Error('Missing layout slots: '+name);
  source = source.replace('</head>', '    <link rel="icon" type="image/jpeg" href="gracehill_logo.jpg">\n    <link rel="canonical" href="' + canonical + '">\n</head>');
  const activeHeader = header.replace('href="'+name+'.html">'+({index:'Home',about:'About',ministries:'Ministries',events:'Events',media:'Media',contact:'Contact'}[name])+'</a>', 'href="'+name+'.html" class="active" aria-current="page">'+({index:'Home',about:'About',ministries:'Ministries',events:'Events',media:'Media',contact:'Contact'}[name])+'</a>');
  source = source.replace('<!-- SITE_HEADER -->',activeHeader).replace('<!-- SITE_FOOTER -->',footer);
  source = source.replace(/{{([A-Z_]+)}}/g, (_, key) => {
    if (!Object.hasOwn(content, key)) throw Error('Unknown public content field: ' + key);
    return content[key];
  });
  if (/href=["']admin\.html/i.test(source)) throw new Error('Admin link in public site');
  fs.writeFileSync(path.join(out,name+'.html'),source);
}
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapEntries,
  '</urlset>',
  ''
].join('\n');
fs.writeFileSync(path.join(out, 'sitemap.xml'), sitemap);
fs.cpSync('packages/ui/css',path.join(out,'css'),{recursive:true,filter:p=>!p.endsWith('/administration.css')&&!p.endsWith('\\administration.css')});
fs.cpSync('packages/shared/js',path.join(out,'js'),{recursive:true,filter:p=>!['administration.js','service-planning-demo.js','membership-demo.js','operations-demo.js'].includes(path.basename(p))});
fs.copyFileSync('assets/branding/gracehill_logo.jpg',path.join(out,'gracehill_logo.jpg'));
fs.mkdirSync(path.join(out,'data'),{recursive:true});
const programmes=JSON.parse(fs.readFileSync('apps/website/data/programmes.json','utf8'));
if(!Array.isArray(programmes)) throw new Error('Invalid programme data');
fs.writeFileSync(path.join(out,'data/programmes.json'),JSON.stringify(programmes.filter(e=>e.published===true).map(({title,description,start,end})=>({title,description,start,end,published:true}))));
const media=JSON.parse(fs.readFileSync('apps/website/data/media-resources.json','utf8'));
if(!Array.isArray(media)) throw new Error('Invalid media data');
fs.writeFileSync(path.join(out,'data/media-resources.json'),JSON.stringify(media.filter(e=>e&&e.published===true).map(({title,description,format,url})=>({title,description,format,url,published:true}))));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log('Public website assembled; admin and archive excluded.');
