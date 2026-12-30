#!/usr/bin/env node
// הופך סרטון הליכה מהטלפון לתמונות שהאתר גולל דרכן. צריך ffmpeg במחשב.
// node prepare.mjs --site <תיקיית האתר> --wide רוחב.mp4 [--tall אורך.mp4] [--start 0] [--end 12] [--frames 150] [--steady]
import {spawnSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
const a=process.argv.slice(2),o={};for(let i=0;i<a.length;i++)if(a[i].startsWith('--')){const k=a[i].slice(2);o[k]=a[i+1]&&!a[i+1].startsWith('--')?a[++i]:true}
const die=m=>{console.error(m);process.exit(1)},run=(c,v,opt={})=>{const r=spawnSync(c,v,{encoding:'utf8',maxBuffer:1e8,...opt});if(r.error)die(r.error.code==='ENOENT'?`חסר ${c} במחשב. מתקינים ffmpeg ומנסים שוב.`:r.error.message);if(r.status)die(r.stderr.slice(-1500));return r.stdout};
if(!o.site||(!o.wide&&!o.tall))die('חסר --site, ולפחות סרטון אחד: --wide או --tall');
o.site=path.resolve(o.site);const count=Math.max(40,Math.min(240,+(o.frames||150))),dir=path.join(o.site,'frames');fs.mkdirSync(dir,{recursive:true});const out={};
for(const k of['wide','tall']){if(!o[k])continue;const f=path.resolve(o[k]);if(!fs.existsSync(f))die('לא נמצא: '+f);
  const dur=+run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]),s=+(o.start||0),e=Math.min(+(o.end||dur),dur),len=e-s;if(!(len>1))die('הקטע קצר מדי');
  if(len>25)console.log(`שימו לב: ${len.toFixed(0)} שניות זה ארוך. 8 עד 15 שניות עובדות הכי טוב.`);
  const d=path.join(dir,k);if(fs.existsSync(d))for(const n of fs.readdirSync(d))if(/^\d{4}\.webp$/.test(n))fs.unlinkSync(path.join(d,n));fs.mkdirSync(d,{recursive:true});
  let vf=[];const t=fs.mkdtempSync(path.join(os.tmpdir(),'walk-'));
  if(o.steady){run('ffmpeg',['-v','error','-ss',''+s,'-t',''+len,'-i',f,'-vf','vidstabdetect=shakiness=6:result=t.trf','-f','null','-'],{cwd:t});vf.push('vidstabtransform=input=t.trf:smoothing=20:zoom=3')}
  vf.push(`fps=${count}/${len}`,k==='wide'?"scale='if(gt(a,1),1600,-2)':'if(gt(a,1),-2,1080)'":"scale='if(gt(a,1),-2,720)':'if(gt(a,1),1080,-2)'");
  run('ffmpeg',['-v','error','-y','-ss',''+s,'-t',''+len,'-i',f,'-an','-vf',vf.join(','),'-frames:v',''+count,'-c:v','libwebp','-quality','74','-compression_level','5',path.join(d,'%04d.webp')],{cwd:t});fs.rmSync(t,{recursive:true,force:true});
  const list=fs.readdirSync(d).filter(n=>/^\d{4}\.webp$/.test(n)),mb=list.reduce((z,n)=>z+fs.statSync(path.join(d,n)).size,0)/1e6;out[k]={dir:k,count:list.length};console.log(`${k}: ${list.length} תמונות, ${mb.toFixed(1)}MB`)}
for(const k of['wide','tall'])if(!out[k]){const d=path.join(dir,k),n=fs.existsSync(d)?fs.readdirSync(d).filter(n=>/^\d{4}\.webp$/.test(n)).length:0;if(n&&o['keep-other'])out[k]={dir:k,count:n}}
fs.writeFileSync(path.join(dir,'frames.js'),'window.FRAMES='+JSON.stringify(out)+';\n');console.log('מוכן. פותחים את index.html בלחיצה כפולה.');
