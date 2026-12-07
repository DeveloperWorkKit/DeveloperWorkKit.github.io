'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const checkToolDesign=require('./check-tool-design.cjs');
const checkCatalogExamples=require('./check-catalog-examples.cjs');
const root=path.resolve('_site');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  const data=await fs.readFile(file);
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}).end(data);
 }catch{res.writeHead(404).end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.DWK_CHROMIUM_PATH||undefined});
  for(const width of [1280,768,360]){
   const context=await browser.newContext({viewport:{width,height:900}});
   const errors=[],outside=[];
   await context.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();outside.push(r.request().url());return r.abort();});
   const page=await context.newPage();
   page.on('pageerror',e=>errors.push(e.message));
   const go=async p=>{const response=await page.goto(origin+p);assert.equal(response.status(),200);};
   await go('/');
   assert.equal(await page.locator('.tool-link:visible').count(),22);
   assert(await page.locator('#web-tools').evaluate(e=>e.getBoundingClientRect().top)<650,'Web tools should be near top');
   await page.locator('#tool-search').fill('json');
   assert.equal(await page.locator('.tool-link:visible').count(),1);
   await page.locator('#tool-search').fill('ＳＨＡ－２５６');
   assert.equal(await page.locator('.tool-link[href="/hash/"]').isVisible(),true);
   assert.equal(await page.locator('.tool-link[href="/checksum-compare/"]').isVisible(),true);
   await page.locator('#tool-search').fill('unlikely-no-match');
   assert.equal(await page.locator('#no-result-msg').isVisible(),true);
   await page.locator('#tool-search').fill('');
   for(const [category,count] of [['text',5],['data',6],['util',11],['all',22]]){
    await page.locator('[data-filter="'+category+'"]').click();
    assert.equal(await page.locator('.tool-link:visible').count(),count);
   }
   await page.locator('#dropdown-tools button').click();
   assert.equal(await page.locator('#dropdown-tools-menu').isVisible(),true);
   assert.equal(await page.locator('#dropdown-tools-menu a').count(),23);
   assert.match(await page.locator('#dropdown-tools-menu a[href="/mac-address/"]').innerText(),/\(MAC\)$/);
   assert.equal(await page.locator('#dropdown-tools button').getAttribute('aria-expanded'),'true');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#dropdown-tools-menu').isVisible(),false);
   await page.locator('#dropdown-workspace button').click();
   await page.locator('#dropdown-workspace-menu a[href="/programs/"]').click();
   assert.equal(new URL(page.url()).pathname,'/programs/');
   assert.equal(await page.locator('.product-card').count(),4);
   await page.locator('#theme-toggle-btn').click();
   assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark-theme')),true);
   await go('/tools/');
   assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('dark-theme')),true);
   assert.equal(await page.locator('.tool-link').count(),22);
   const hrefs=await page.locator('.tool-link').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
   assert.equal(new Set(hrefs).size,22);
   for(const href of hrefs){const r=await context.request.get(origin+href);assert.equal(r.status(),200,href);}
   await page.locator('#gnb-search-input').fill('JSON');
   assert.equal(await page.locator('#gnb-search-results a[href="/json/"]').isVisible(),true);
   await page.locator('#gnb-search-input').fill('WINERR');
   assert.equal(await page.locator('#gnb-search-results a[href="/windows-error/"]').isVisible(),true);
   await page.locator('#gnb-search-input').fill('WINDOWS-ERROR');
   assert.equal(await page.locator('#gnb-search-results a[href="/windows-error/"]').isVisible(),true);
   await page.locator('#gnb-search-input').fill('PC 교체');
   assert.equal(await page.locator('#gnb-search-results a[href="/programs/pc-migration/"]').isVisible(),true);
   await page.keyboard.press('Escape');
   await page.locator('#theme-toggle-btn').click();
   for(const p of ['/','/tools/','/programs/','/automation/','/changelog/','/programs/pc-diagnostics/','/programs/pc-migration/','/programs/image-builder/','/programs/windows-toolkit/','/guide/pc-memory-guide.html']){
    await go(p);
    assert.equal(await page.locator('main h1').count(),1);
    assert(await page.locator('main').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'main overflow '+p);
    assert(await page.locator('.nav-right').evaluate(e=>e.getBoundingClientRect().right<=window.innerWidth+1),'nav overflow '+p);
    if(p.startsWith('/programs/')&&p!='/programs/'){
     assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
     assert.match(await page.locator('.ws-preview figcaption').innerText(),/합성 데이터/);
     assert.equal(await page.locator('main a[download],main a[href*="/releases/download/"]').count(),0);
     for(const section of ['usage','validation','changes']){
      await page.locator('main a[href="#'+section+'"]').click();
      assert.equal(new URL(page.url()).hash,'#'+section);
      assert.equal(await page.locator('#'+section).isVisible(),true);
     }
    }
   }
   await go('/checksum-compare/');
   await page.locator('#comparison-example').click();
   await page.getByRole('button',{name:'목록 비교',exact:true}).click();
   assert.match(await page.locator('#comparison-status').innerText(),/일치 1개 · 변경 0개 · 누락 1개 · 추가 1개/);
   assert.equal(await page.locator('#missing').innerText(),'문서/보관.txt');
   await page.locator('#observed').fill('invalid');
   await page.getByRole('button',{name:'목록 비교',exact:true}).click();
   assert.equal(await page.locator('#comparison').isVisible(),false);
   assert.match(await page.locator('#comparison-status').innerText(),/1행/);
   assert(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'checksum page overflow');
   const reference = 'a'.repeat(64) + '\t문서.txt\r\n';
   const observed = 'b'.repeat(64) + '\t문서.txt\r\n';
   await page.locator('#reference-file').setInputFiles({
    name:'reference.txt', mimeType:'text/plain', buffer:Buffer.from('\ufeff'+reference)
   });
   await page.locator('#observed-file').setInputFiles({
    name:'observed.txt', mimeType:'text/plain', buffer:Buffer.from(observed)
   });
   await page.waitForFunction(()=>['reference','observed'].every(id =>
    document.getElementById(id+'-file-status').textContent.includes('불러왔습니다')));
   await page.getByRole('button',{name:'목록 비교',exact:true}).click();
   assert.match(await page.locator('#comparison-status').innerText(),/변경 1개/);
   assert.equal(await page.locator('#changed').innerText(),'문서.txt');
   await page.locator('#observed-file').setInputFiles({
    name:'invalid.txt', mimeType:'text/plain', buffer:Buffer.from([0xff,0xfe])
   });
   await page.waitForFunction(()=>document.querySelector('#observed-file-status').textContent.includes('UTF-8'));
   assert.equal(await page.locator('#observed').inputValue(),observed.replace('\r\n','\n'));
   assert.equal(await page.locator('#comparison').isVisible(),false);
   assert(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'checksum import overflow');
   assert(await page.locator('.checksum-source').evaluateAll(rows =>
    rows.every(row=>row.scrollWidth<=row.clientWidth+2)), 'file control overflow');
   if(width===360){
    await page.setViewportSize({width:320,height:900});
    assert(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'checksum import narrow overflow');
    await page.setViewportSize({width,height:900});
   }
   await go('/guide/backup-checksums.html');
   await go('/table-convert/');
   await page.locator('#source').fill('file,size\n"test,1",20');
   await page.getByRole('button',{name:'변환',exact:true}).click();
   assert.equal(await page.locator('#converted').inputValue(),'file\tsize\ntest,1\t20');
   assert.match(await page.locator('#answer').innerText(),/2행 × 2열/);
   await page.locator('#mode').selectOption('tsv');
   await page.getByRole('button',{name:'예시 불러오기'}).click();
   assert.match(await page.locator('#source').inputValue(),/파일명\t바이트/);
   await page.getByRole('button',{name:'변환',exact:true}).press('Enter');
   assert.match(await page.locator('#converted').inputValue(),/"보고서,최종\.txt",2048/);
   await page.locator('#source').fill('"unfinished');
   await page.locator('#mode').selectOption('csv');
   await page.getByRole('button',{name:'변환',exact:true}).click();
   assert.equal(await page.locator('#answer').getAttribute('data-state'),'error');
   await go('/subnet/');
   await page.getByRole('button',{name:'계산',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/192\.0\.2\.0\/24/);
   await go('/backup-estimate/');
   await page.getByRole('button',{name:'계산',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/여유 공간 포함/);
   assert(await page.locator('.ws-main').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'calculator overflow');
   await go('/list-cleanup/');
   await page.locator('#source').fill(' A \nA\n\nB');
   await page.getByRole('button',{name:'목록 정리',exact:true}).click();
   assert.equal(await page.locator('#output').inputValue(),'A\nB');
   await context.grantPermissions(['clipboard-read','clipboard-write'],{origin});
   await page.getByRole('button',{name:'결과 복사'}).click();
   await page.waitForFunction(()=>document.querySelector('[data-tool-feedback]').dataset.state==='success');
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'A\nB');
   await page.getByRole('button',{name:'지우기',exact:true}).click();
   assert.equal(await page.locator('#source').inputValue(),'');
   assert.equal(await page.locator('#output').inputValue(),'');
   assert.equal(await page.locator('#answer').innerText(),'');
   await page.getByRole('button',{name:'예시 불러오기'}).press('Enter');
   assert.equal(await page.locator('#source').evaluate(el=>el===document.activeElement),true);
   await go('/mac-address/');
   await page.locator('#source').fill('0200.0000.0001');
   await page.getByRole('button',{name:'주소 변환',exact:true}).click();
   assert.match(await page.locator('#output').inputValue(),/02:00:00:00:00:01/);
   await go('/time/');
   await page.locator('#elapsed-start').fill('2026-12-05T23:55');
   await page.locator('#elapsed-end').fill('2026-12-06T00:10:20');
   await page.getByRole('button',{name:'시간 차이 계산'}).click();
   assert.match(await page.locator('#elapsed-result').innerText(),/15분 20초/);
   await page.locator('#elapsed-end').fill('2026-12-05T23:54');
   assert.equal(await page.locator('#elapsed-result').innerText(),'');
   await page.getByRole('button',{name:'시간 차이 계산'}).click();
   assert.match(await page.locator('#elapsed-result').innerText(),/빠름.*1분 0초/);
   assert(await page.locator('#elapsed-form').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'elapsed form overflow');
   await go('/rename-preview/');
   await page.locator('#source').fill('REPORT.txt\nreport.txt');
   await page.getByRole('button',{name:'변경 미리보기',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/충돌 또는 오류 2개/);
   await go('/log-review/');
   await page.locator('#source').fill('2026-12-01T10:00:00Z [WARN] sample\nERROR <img src="https://invalid.example/private">');
   await page.locator('#level').selectOption('ERROR');
   await page.getByRole('button',{name:'로그 분석',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/WARN 1개 · ERROR 1개/);
   assert.equal(await page.locator('#results li').count(),1);
   assert.equal(await page.locator('#results img').count(),0);
   assert.match(await page.locator('#results').innerText(),/<img src=/);
   await page.locator('#keyword').fill('INVALID.EXAMPLE');
   await page.getByRole('button',{name:'로그 분석',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/선택 1줄/);
   await page.locator('#keyword').fill('not in the log');
   await page.getByRole('button',{name:'로그 분석',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/조건에 맞는 줄이 없습니다/);
   assert.equal(await page.locator('#results li').count(),0);
   await go('/windows-error/');
   await page.locator('#source').fill('0x80070005');
   await page.locator('#kind').selectOption('hresult');
   await page.getByRole('button',{name:'코드 확인',exact:true}).click();
   assert.match(await page.locator('#answer').innerText(),/ERROR_ACCESS_DENIED/);
   await go('/guide/windows-work-preflight.html');
   assert.equal(await page.locator('main h1').count(),1);
   assert(await page.locator('.article-container').evaluate(e=>e.scrollWidth<=e.clientWidth+2),'guide overflow');
   const guideRoutes = ['checksum-compare','table-convert','subnet','backup-estimate','list-cleanup',
    'mac-address','rename-preview','log-review','windows-error'];
   await go('/guide/');
   await page.locator('#tool-search').fill('ＭＡＣ');
   assert.equal(await page.locator('main .tool-link:visible').count(),1);
   assert.equal(await page.locator('main .tool-link:visible').getAttribute('href'),'mac-address-guide.html');
   for(const route of guideRoutes){
    const guide = route==='checksum-compare' ? 'backup-checksums.html' : route+'-guide.html';
    await go('/'+route+'/');
    const help = page.locator('.tool-help');
    const tag = await page.locator('main header .tool-identifier').innerText();
    assert.match(tag,/^[A-Z]{3,6}$/,route+' identifier');
    assert(await help.locator('h2').isVisible(),route+' explanation');
    await help.locator('.tool-guide-link').click();
    assert.equal(new URL(page.url()).pathname,'/guide/'+guide);
    assert.equal(await page.locator('main header .tool-identifier').innerText(),tag);
    assert(await page.locator('.article-container').evaluate(e=>e.scrollWidth<=e.clientWidth+2),route+' guide overflow');
    await page.locator('main .tool-guide-link').click();
    assert.equal(new URL(page.url()).pathname,'/'+route+'/');
   }
   assert.deepEqual(errors,[],'Page errors');
   assert.deepEqual(outside,[],'New pages should not load remote resources in local preview');
   console.log('PASS integrated workspace, filters, navigation, theme, routes, preview isolation at '+width+'px');
   await context.close();
  }
  await checkCatalogExamples(browser, origin);
  await checkToolDesign(browser, origin);
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
