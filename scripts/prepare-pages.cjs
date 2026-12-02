'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const files = execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
const rev = execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim();
const out = '_site';
fs.rmSync(out,{recursive:true,force:true});
fs.mkdirSync(out,{recursive:true});
for (const p of files) {
    if (p.startsWith('.') || /^(scripts|tests|docs)\//.test(p) || p === '_config.yml' || !/\.(html|css|js|png|jpg|jpeg|webp|svg|ico|xml|txt|woff2?)$/i.test(p)) continue;
    const dest = path.join(out,p);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    if (!p.endsWith('.html')) { fs.copyFileSync(p,dest); continue; }
    let content = fs.readFileSync(p,'utf8');
    content = content.replace(/<(?:script|link)\b[^>]*>/gi, tag => tag.replace(/\b(src|href)=(["'])([^"']+)\2/gi,(match,key,q,url)=>{
        // Never rewrite CDN, ads, data URLs, or URLs with an existing query.
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url) || /[?#]/.test(url) || !/\.(?:js|css)$/i.test(url)) return match;
        return key+'='+q+url+'?v='+rev+q;
    }));
    fs.writeFileSync(dest,content);
}
console.log('Prepared static site '+rev+' in '+out);
