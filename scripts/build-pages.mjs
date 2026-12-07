import fs from 'node:fs';
import path from 'node:path';
const out = 'dist';
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
const header = fs.readFileSync('packages/ui/components/site-header.html','utf8').trim();
const footer = fs.readFileSync('packages/ui/components/site-footer.html','utf8').trim();
const services=JSON.parse(fs.readFileSync('apps/website/data/services.json','utf8'));
const escapeHtml=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const time=s=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error('Invalid service time');const [h,m]=s.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' am':' pm');};
if(services.sunday.day!=='Sunday'||services.sunday.start>=services.sunday.end||services.allNight.rule!=='last-friday')throw Error('Invalid recurring service schedule');
for(const [month,date] of Object.entries(services.allNight.overrides)){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||date!==null&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error('Invalid schedule override');}
const sunday=escapeHtml('Every Sunday, '+time(services.sunday.start)+' – '+time(services.sunday.end));
const school=escapeHtml(services.school.wednesday+'; '+services.school.sunday+'.');
for (const name of ['index','about','ministries','events','media','contact']) {
  let source = fs.readFileSync('apps/website/'+name+'.html','utf8');
  if (!source.includes('<!-- SITE_HEADER -->') || !source.includes('<!-- SITE_FOOTER -->')) throw new Error('Missing layout slots: '+name);
  const activeHeader = header.replace('href="'+name+'.html">'+({index:'Home',about:'About',ministries:'Ministries',events:'Events',media:'Media',contact:'Contact'}[name])+'</a>', 'href="'+name+'.html" class="active" aria-current="page">'+({index:'Home',about:'About',ministries:'Ministries',events:'Events',media:'Media',contact:'Contact'}[name])+'</a>');
  source = source.replace('<!-- SITE_HEADER -->',activeHeader).replace('<!-- SITE_FOOTER -->',footer);
  source=source.replaceAll('<!-- SUNDAY_SERVICE -->',sunday).replaceAll('<!-- SCHOOL_SCHEDULE -->',school).replaceAll('<!-- ALL_NIGHT_TIME -->',escapeHtml(time(services.allNight.start)+' – '+time(services.allNight.end)+' the following day')).replaceAll('<!-- ALL_NIGHT_SCHEDULE -->',escapeHtml('Last Friday of every month, '+time(services.allNight.start)+'.'));
  if (/href=["']admin\.html/i.test(source)) throw new Error('Admin link in public site');
  fs.writeFileSync(path.join(out,name+'.html'),source);
}
fs.cpSync('packages/ui/css',path.join(out,'css'),{recursive:true,filter:p=>!p.endsWith('/administration.css')&&!p.endsWith('\\administration.css')});
fs.cpSync('packages/shared/js',path.join(out,'js'),{recursive:true,filter:p=>!p.endsWith('/administration.js')&&!p.endsWith('\\administration.js')});
fs.copyFileSync('assets/branding/gracehill-logo.png',path.join(out,'gracehill-logo.png'));
fs.mkdirSync(path.join(out,'data'),{recursive:true});
fs.writeFileSync(path.join(out,'data/services.json'),JSON.stringify({allNight:{overrides:services.allNight.overrides,start:services.allNight.start,end:services.allNight.end}}));
const programmes=JSON.parse(fs.readFileSync('apps/website/data/programmes.json','utf8'));
if(!Array.isArray(programmes)) throw new Error('Invalid programme data');
fs.writeFileSync(path.join(out,'data/programmes.json'),JSON.stringify(programmes.filter(e=>e.published===true).map(({title,description,start,end})=>({title,description,start,end,published:true}))));
const media=JSON.parse(fs.readFileSync('apps/website/data/media-resources.json','utf8'));
if(!Array.isArray(media)) throw new Error('Invalid media data');
fs.writeFileSync(path.join(out,'data/media-resources.json'),JSON.stringify(media.filter(e=>e&&e.published===true).map(({title,description,format,url})=>({title,description,format,url,published:true}))));
fs.writeFileSync(path.join(out,'.nojekyll'),'');
console.log('Public website assembled; admin and archive excluded.');
