'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {TextEncoder, TextDecoder} = require('node:util');
const {webcrypto} = require('node:crypto');

const files = execFileSync('git', ['ls-files', '-z'], {encoding:'utf8'}).split('\0').filter(Boolean);
const known = new Set(files);
const host = 'https://developerworkkit.github.io';
const tools = ['strget','counter','strcmp','markdown','fsee','coder','beautify','json','time','hash','qr','cron','color'];
const read = p => fs.readFileSync(p, 'utf8').replace(/\r\n/g,'\n');
const errors = [];
let count = 0;
function test(name, run) {
    try { run(); count++; console.log('PASS', name); }
    catch (err) { errors.push(name + ': ' + err.message); console.error('FAIL', name, err.message); }
}
function segment(c, start, end) {
    const a = c.indexOf(start), b = c.indexOf(end, a + 1);
    assert(a >= 0 && b > a, 'Tested functions not found');
    return c.slice(a,b);
}
function api(p,start,end,expression,globals={}) {
    return vm.runInNewContext(segment(read(p),start,end)+'\n;('+expression+')', globals, {timeout:1000});
}
for (const p of files.filter(p => p.endsWith('.html'))) {
    test(p + ' JavaScript syntax', () => {
        const c = read(p);
        for (const m of c.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
            if (/\bsrc\s*=/.test(m[1])) continue;
            if (/type=["']application\/ld\+json/i.test(m[1])) JSON.parse(m[2]);
            else new vm.Script(m[2], {filename:p});
        }
    });
    test(p + ' local references', () => {
        const c = read(p);
        for (const m of c.matchAll(/<(?:a|link|script|img)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
            const v=m[1];
            if (v.startsWith('#') || /^(?:data|mailto|tel|javascript):/i.test(v) || v.includes('$'+'{')) continue;
            const u = new URL(v, host + '/' + p);
            if (u.origin !== host) continue;
            const rel = decodeURIComponent(u.pathname).replace(/^\/+/,'');
            assert(known.has(rel) || known.has((rel ? rel.replace(/\/?$/, '/') : '') + 'index.html'), 'Missing local reference '+v);
        }
    });
    if (p !== 'beautify/view.html' && !/^google[a-z0-9]+\.html$/i.test(p)) test(p + ' SEO metadata', () => {
        const c = read(p), expected = host + '/' + p.replace(/index\.html$/,'');
        const canonical = [...c.matchAll(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/gi)];
        assert.equal(canonical.length,1);
        assert.equal(canonical[0][1],expected);
        assert(/<meta\s+name=["']description["']\s+content=["'][^"']+/i.test(c));
        assert(/<meta property="og:title"/i.test(c));
    });
}
for (const p of files.filter(p => p.endsWith('.js') || p.endsWith('.cjs'))) {
    test(p + ' syntax', () => new vm.Script(read(p), {filename:p}));
}
test('all 13 tools, guides and Google/AdSense files', () => {
    for (const tool of tools) {
        assert(known.has(tool+'/index.html'));
        assert(known.has('guide/'+tool+'-guide.html'));
    }
    assert(known.has('google77741834833228bc.html'));
    assert(read('ads.txt').includes('pub-3823705730142714'));
    assert(read('index.html').includes('ca-pub-3823705730142714'));
    assert(read('index.html').includes('naver-site-verification'));
});
test('all new tools have consistent identifiers and reciprocal guide links', () => {
    const tags = {
        'checksum-compare': 'CHKSUM', 'table-convert': 'CSVTSV', subnet: 'SUBNET',
        'backup-estimate': 'BKTIME', 'list-cleanup': 'CLEAN', 'mac-address': 'MAC',
        'rename-preview': 'RENAME', 'log-review': 'LOGSUM', 'windows-error': 'WINERR'
    };
    const guideIndex = read('guide/index.html');
    const sitemap = read('sitemap.xml');
    const menu = read('nav.js');
    assert.equal(new Set(Object.values(tags)).size, Object.keys(tags).length);
    for (const [route, tag] of Object.entries(tags)) {
        assert.match(tag, /^[A-Z]{3,6}$/);
        assert(menu.includes('tag:"' + tag + '",url:"/' + route + '/"'), route + ' menu identifier');
        const guide = route === 'checksum-compare' ? 'backup-checksums.html' : route + '-guide.html';
        const tool = read(route + '/index.html');
        const doc = read('guide/' + guide);
        assert(tool.includes('tool-identifier">' + tag + '</span>'), route + ' identifier');
        assert(tool.indexOf('class="ws-card tool-help seo-article-box"') > tool.indexOf('</form>'), route + ' help after tool');
        assert(tool.includes('class="tool-guide-link guide-nav-btn" href="/guide/' + guide + '"'), route + ' guide button');
        assert(doc.includes('class="tool-guide-link tool-banner-btn" href="/' + route + '/"'), route + ' return link');
        assert(doc.includes('tool-identifier">' + tag + '</span>'), guide + ' identifier');
        const guideCard = guideIndex.split('href="' + guide + '" class="tool-link"')[1]?.split('</a>')[0] || '';
        assert(guideCard.includes('>' + tag + '</span>'), guide + ' badge in guide catalog');
        assert(sitemap.includes('<loc>' + host + '/guide/' + guide + '</loc>'), guide + ' sitemap');
        for (const catalog of ['index.html', 'tools/index.html']) {
            const card = read(catalog).split('href="/' + route + '/" class="tool-link"')[1]?.split('</a>')[0] || '';
            assert(card.includes('>' + tag + '</span>'), route + ' badge in ' + catalog);
        }
    }
});
test('SHA-256 lists distinguish changed, missing, added and reject duplicate or malformed paths', () => {
    const { compareChecksums } = require('../checksum-compare/compare.js');
    const a = 'a'.repeat(64), b = 'b'.repeat(64);
    const original = `\uFEFF${a}  한글 문서.txt\r\n${b} *old.txt\r\n${a}\tsame.txt`;
    const copy = `${b}\t한글 문서.txt\n${a.toUpperCase()}\tsame.txt\n${b}\tnew.txt`;
    assert.deepStrictEqual(compareChecksums(original, copy), {
        same: 1, changed: ['한글 문서.txt'], missing: ['old.txt'], added: ['new.txt']
    });
    assert.throws(() => compareChecksums(`${a}  a\n${b}  a`, copy), /중복/);
    assert.throws(() => compareChecksums('invalid', copy), /1행/);
    assert.throws(() => compareChecksums(original, ''), /비어/);
});
test('work utility arithmetic and spreadsheet conversion', () => {
    const { convertTable, subnet, estimateBackup } = require('../work-calculators.js');
    const csv = 'id,item\r\n1,"alpha,beta"\r\n2,"quoted ""line""\ncontinue"';
    const result = convertTable(csv, ',', '\t', false);
    assert.strictEqual(result.result, 'id\titem\r\n1\talpha,beta\r\n2\t"quoted ""line""\ncontinue"');
    assert.strictEqual(convertTable(result.result, '\t', ',', false).result, csv);
    assert.strictEqual(convertTable('  =1+2', ',', '\t', true).protectedFields, 1);
    assert.throws(() => convertTable('id,value\n1', ',', '\t', false), /열 수/);
    assert.throws(() => convertTable('"unchecked', ',', '\t', false), /따옴표/);
    assert.strictEqual(subnet('192.0.2.9/31').firstHost, '192.0.2.8');
    assert.strictEqual(subnet('255.255.255.255/0').usable, 4294967294);
    assert.strictEqual(subnet('192.0.2.9/32').lastHost, '192.0.2.9');
    assert.throws(() => subnet('127.1/8'), /IPv4/);
    assert.strictEqual(estimateBackup(1,'GB',80,'Mbit/s',0).seconds,100);
    assert.strictEqual(estimateBackup(1,'GiB',1,'MiB/s',25).gib,1.25);
    assert.throws(() => estimateBackup(1,'GB',0,'MB/s',0), /양수/);
});
test('cleanup preserves first occurrence and optionally sorts', () => {
    const {cleanList} = require('../work-text-tools.js');
    const source = ' beta\r\nAlpha\r\nbeta\r\n \r\nalpha\r\n';
    assert.deepEqual(cleanList(source, {trim:true, removeBlanks:true, unique:true}),
        {text:'beta\nAlpha\nalpha', input:5, output:3, blanks:1, duplicates:1});
    assert.equal(cleanList('나\r가', {sort:true}).text, '가\n나');
    assert.throws(() => cleanList('x'.repeat(250001), {}), /25만/);
});
test('MAC accepts common forms and distinguishes address bits', () => {
    const {formatMac} = require('../work-text-tools.js');
    for (const input of ['0200.0000.0001', '02-00-00-00-00-01', '02:00:00:00:00:01', '020000000001']) {
        assert.deepEqual(formatMac(input), {compact:'020000000001', colon:'02:00:00:00:00:01',
            hyphen:'02-00-00-00-00-01', dotted:'0200.0000.0001', group:false, local:true, broadcast:false});
    }
    assert.equal(formatMac('ff:ff:ff:ff:ff:ff').broadcast, true);
    assert.throws(() => formatMac('02-00:00:00:00:01'), /12자리/);
});
test('rename detects collisions, reserved names, case changes and keeps extension', () => {
    const {previewRename} = require('../work-text-tools.js');
    const options = {prefix:'', suffix:'', find:'BOOK', replacement:'book'};
    const rows = previewRename('BOOK.txt\nLPT².bin\n../escape.md\na.tar.gz\nplain ', options);
    assert.deepEqual(rows.map(row => row.state), ['대소문자만 변경','원본 이름 오류','원본 이름 오류','변경 없음','원본 이름 오류']);
    assert.deepEqual(previewRename('BOOK.txt\nbook.txt', options).map(row => row.state), ['이름 충돌','이름 충돌']);
    assert.equal(previewRename('a.tar.gz', {...options, suffix:'-new'})[0].target, 'a.tar-new.gz');
    assert.equal(previewRename('aa.ext', {...options, find:'a', replacement:'$&'})[0].target, '$&$&.ext');
    assert.equal(previewRename('single.txt', {...options, find:'single', replacement:'NUL'})[0].state, '결과 이름 오류');
    assert.equal(previewRename('X.txt\nYX.txt', {...options, find:'X', replacement:'YX'})[0].state, '이름 충돌');
});
test('log summary treats unknown entries independently and caps output', () => {
    const {summarizeLog} = require('../work-text-tools.js');
    const text = '2026-12-01T10:00:00Z [WARNING] first\r\n\r\nERR: <img src=x>\nstack at ERROR\nDEBUG done';
    const result = summarizeLog(text, 'ERROR');
    assert.deepEqual(result.counts, {TRACE:0,DEBUG:1,INFO:0,WARN:1,ERROR:1,FATAL:0,UNKNOWN:1});
    assert.deepEqual(result.entries, [{number:3,level:'ERROR',text:'ERR: <img src=x>'}]);
    assert.equal(summarizeLog('TRACE x\n'.repeat(250)).entries.length, 200);
});
test('log keyword and severity filters keep totals and match literal characters', () => {
    const {summarizeLog} = require('../work-text-tools.js');
    const text = 'WARN Copy cancelled\nERROR Copy cancelled\nERROR Check 1.2';
    const result = summarizeLog(text,'ERROR','copy CANCELLED');
    assert.equal(result.matches,1);
    assert.equal(result.entries[0].number,2);
    assert.equal(result.counts.ERROR,2);
    assert.equal(summarizeLog(text,'all','.*').matches,0);
    assert.equal(summarizeLog(text,'all','1.2').entries[0].number,3);
    assert.throws(()=>summarizeLog(text,'all','x'.repeat(201)),/200자/);
});
test('Windows codes parse signed HRESULT and only use exact Win32 facility', () => {
    const {decodeWindowsCode} = require('../work-text-tools.js');
    assert.equal(decodeWindowsCode('5', 'win32').known[0], 'ERROR_ACCESS_DENIED');
    for (const input of ['0x80070005','2147942405','-2147024891']) {
        const code = decodeWindowsCode(input, 'hresult');
        assert.equal(code.hex, '0x80070005');
        assert.deepEqual([code.failure, code.facility, code.mappedWin32], [true,7,5]);
    }
    assert.equal(decodeWindowsCode('0x80004005', 'hresult').mappedWin32, null);
    assert.equal(decodeWindowsCode('0x8007FFFF', 'hresult').known, null);
    assert.throws(() => decodeWindowsCode('4294967296', 'hresult'), /32비트/);
    assert.throws(() => decodeWindowsCode('80070005x', 'win32'), /10진수/);
});
test('sitemap local targets', () => {
    for (const m of read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)) {
        const u = new URL(m[1]); assert.equal(u.origin,host);
        const p = u.pathname.slice(1);
        assert(known.has(p) || known.has(p+'index.html'), 'Missing sitemap URL '+u.href);
    }
});
test('JSON lossless formatting and TypeScript', () => {
    const f=api('json/index.html','        function formatJsonLossless','        function loadSample()','({formatJsonLossless,jsonToTs})');
    const input='{"n":9007199254740993,"overflow":1e400,"zero":-0,"str":"a b\\\\n\\\"","a":[{},[]]}';
    assert.equal(f.formatJsonLossless(input,0),input);
    assert.equal(f.formatJsonLossless(f.formatJsonLossless(input,2),0),input);
    assert(f.jsonToTs({'user-name':[1,'s',null,{n:true}]},'Root').includes('"user-name": (number | string | null | { "n": boolean; })[]'));
    assert.equal(f.jsonToTs(null,'Root'),'export type Root = null;');
    assert.equal(f.jsonToTs([],'Root'),'export type Root = (unknown)[];');
    assert.throws(()=>f.formatJsonLossless('{bad}',2));
});
test('Cron day, Sunday and step semantics', () => {
    const f=api('cron/index.html','        function matchField(','        function calculateNextRuns','({matchField,matchCronDay})');
    assert(f.matchCronDay('1','1',1,2)); assert(f.matchCronDay('1','1',2,1)); assert(!f.matchCronDay('1','1',2,2));
    assert(f.matchCronDay('*','1',3,1)); assert(!f.matchCronDay('*','1',3,0));
    assert(f.matchField('7',0,0,true)); assert(f.matchField('*/2',1,1)); assert(!f.matchField('*/2',2,1));
});
test('KST timestamp independent of device timezone', () => {
    const els={}; const el=id=>els[id]??={value:'',innerText:'',textContent:''};
    const f=api('time/index.html','        function convertTimestampToDate','        function copyVal','({convertTimestampToDate,convertDateToTimestamp})',{document:{getElementById:el},alert:()=>{}});
    el('input-datetime').value='1970-01-01T09:00'; f.convertDateToTimestamp(); assert.equal(el('res-ms').innerText,0);
    el('input-ts').value='1000'; el('ts-unit').value='ms'; f.convertTimestampToDate(); assert.equal(el('res-iso').innerText,'1970-01-01T00:00:01.000Z');
});
test('TIME elapsed calculation validates dates, direction and leap days', () => {
    const {elapsedBetween} = require('../time/elapsed.js');
    assert.deepEqual(elapsedBetween('2026-12-05T23:55:00','2026-12-06T00:10:20'),
        {seconds:920,days:0,hours:0,minutes:15,remainder:20});
    assert.equal(elapsedBetween('2024-03-01T00:00','2024-02-28T00:00').seconds,-172800);
    assert.equal(elapsedBetween('0099-01-01T00:00','0099-01-01T00:00').seconds,0);
    assert.throws(()=>elapsedBetween('2026-02-29T00:00','2026-03-01T00:00'),/달력/);
    assert.throws(()=>elapsedBetween('2026-02-28T24:00','2026-03-01T00:00'),/범위/);
    assert.throws(()=>elapsedBetween('2026-02-28T00:00Z','2026-03-01T00:00'),/입력/);
});
test('Base64 Korean, emoji, BOM and invalid UTF-8', () => {
    const f=api('coder/index.html','        function utf8ToBase64','        function processConversion()','({utf8ToBase64,base64ToUtf8})',{TextEncoder,TextDecoder,atob,btoa});
    const s='\ufeff한글😀'; assert.equal(f.base64ToUtf8(f.utf8ToBase64(s)),s); assert.throws(()=>f.base64ToUtf8('/w=='));
});
test('Counter code points and UTF-8', () => {
    const f=api('counter/index.html','        function getEucKrBytes','        function updateStats','({getEucKrBytes,getUtf8Bytes})',{TextEncoder});
    assert.equal(f.getEucKrBytes('A가😀'),5); assert.equal(f.getUtf8Bytes('A가😀'),8);
});
test('UUID v4 cryptographic fallback', () => {
    const f=api('hash/index.html','        function secureUuid','        function generateUUIDs','secureUuid',{crypto:{getRandomValues:webcrypto.getRandomValues.bind(webcrypto)}});
    for(let i=0;i<20;i++) assert(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(f()));
});
test('Color full hue and contrast', () => {
    const f=api('color/index.html','        function hsvToRgb','        function refreshDashboard','({hsvToRgb,rgbToHsv,hexToRgb,rgbToHex,getLuminance,calcContrastRatio})',{preservedBrandHue:160});
    const h=f.rgbToHsv(255,0,128); const p=f.hsvToRgb(h.h,h.s,h.v);
    assert.equal(f.rgbToHex(p.r,p.g,p.b),'#ff0080'); assert.equal(f.hexToRgb('#xyzxyz'),null);
    assert(Math.abs(f.calcContrastRatio(f.getLuminance(0,0,0),f.getLuminance(255,255,255))-21)<1e-9);
});
test('Regex worker empty match and malformed pattern', () => {
    let result; const self={postMessage:x=>result=x};
    vm.runInNewContext(read('strget/regex-worker.js'),{self},{timeout:1000});
    self.onmessage({data:{pattern:'(?=a)|b',flags:'g',text:'ab'}});
    assert.equal(result.matches.length,1); assert.equal(result.matches[0].raw,'b');
    self.onmessage({data:{pattern:'[',flags:'g',text:'a'}}); assert.equal(typeof result.error,'string');
});
test('Both preview iframes isolated', () => {
    for (const p of ['beautify/index.html','beautify/view.html']) {
        const c=read(p); assert(c.includes('sandbox="allow-scripts"')); assert(!c.includes('allow-same-origin'));
    }
});
console.log(count+' passed; '+errors.length+' failed');
if (errors.length) process.exitCode=1;
