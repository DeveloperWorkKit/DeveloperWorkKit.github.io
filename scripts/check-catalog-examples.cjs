'use strict';
const assert = require('node:assert/strict');

const order = ['text','data','util'];
const catalogPaths = ['/','/tools/','/guide/'];
const example = (page, parent = page) => parent.getByRole('button', { name: '예시 불러오기', exact: true });

async function checkCatalog(page, origin, width) {
  let tools;
  for (const route of catalogPaths) {
    assert.equal((await page.goto(origin + route)).status(), 200);
    const grid = page.locator('#card-grid');
    const cards = grid.locator('.tool-link');
    const categories = await cards.evaluateAll(links => links.map(link => link.dataset.category));
    assert.deepEqual(categories, [...categories].sort((a,b) => order.indexOf(a) - order.indexOf(b)), route);
    assert.equal(categories.length, route === '/guide/' ? 23 : 22);
    if (route !== '/guide/') {
      const routes = await cards.evaluateAll(links => links.map(link => new URL(link.href).pathname));
      if (tools) assert.deepEqual(routes, tools);
      tools = routes;
    }
    const columns = width > 720 ? 3 : width > 480 ? 2 : 1;
    for (const query of ['', 'ＭＡＣ']) {
      await page.locator('#tool-search').fill(query);
      const metrics = await grid.evaluate(node => {
        const rects = [...node.querySelectorAll('.tool-link')].filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect());
        const lastRow = rects.filter(rect => Math.abs(rect.top - rects.at(-1).top) <= 1);
        return { left: node.getBoundingClientRect().left, first: lastRow[0]?.left,
          columns: getComputedStyle(node).gridTemplateColumns.split(' ').length, count: rects.length };
      });
      assert.equal(metrics.columns, columns, route);
      assert.equal(metrics.count, query ? 1 : categories.length, route);
      assert(Math.abs(metrics.first - metrics.left) <= 1, route + ' row must start at the left');
    }
  }
  return tools;
}

async function checkGuideFormat(page, origin, guides, width) {
  await page.goto(origin + '/guide/strcmp-guide.html');
  const reference = await page.locator('.article-card').evaluate(el => ({
    width: el.getBoundingClientRect().width, left: el.getBoundingClientRect().left, padding: getComputedStyle(el).padding
  }));
  for (const guide of guides) {
    await page.goto(origin + guide);
    const card = page.locator('.article-container .article-card');
    assert.equal(await card.locator('h1.article-title').count(),1,guide);
    assert(await card.locator('.article-section').count() >= 2,guide);
    assert.equal(await card.locator('.tool-banner-btn').count(),1,guide);
    assert(await page.locator('.back-link').isVisible(),guide);
    const layout = await card.evaluate(el => ({ width: el.getBoundingClientRect().width,
      left: el.getBoundingClientRect().left, padding:getComputedStyle(el).padding }));
    assert.deepEqual(layout,reference,guide);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), guide + ' overflow at ' + width);
  }
}

async function checkSamples(page, origin) {
  const open = route => page.goto(origin + route);
  for (const [route,submit,expected] of [
    ['/subnet/','계산',/198\.51\.100\.32\/27/], ['/backup-estimate/','계산',/0시간 34분 8초[\s\S]*80 GiB/],
    ['/mac-address/','주소 변환',/로컬 관리 비트 1/], ['/log-review/','로그 분석',/선택 1줄/],
    ['/windows-error/','코드 확인',/ERROR_ACCESS_DENIED/]
  ]) {
    await open(route);
    await example(page).press('Enter');
    await page.getByRole('button',{name:submit,exact:true}).click();
    assert.match(await page.locator('#answer').innerText(),expected,route);
    if (route === '/log-review/') assert.match(await page.locator('#results').innerText(),/2행 · WARN · .*Copy cancelled/);
  }
  await open('/time/');
  const panels = page.locator('.converter-grid .tool-panel');
  await example(page, panels.nth(0)).click();
  await panels.nth(0).getByRole('button',{name:'날짜로 변환 실행',exact:false}).click();
  assert.equal(await page.locator('#res-iso').innerText(),'2024-01-01T00:00:00.000Z');
  await example(page, panels.nth(1)).click();
  await panels.nth(1).getByRole('button',{name:'타임스탬프로 변환 실행',exact:false}).click();
  assert.equal(await page.locator('#res-sec').innerText(),'1704067200');
  const elapsed = page.locator('#elapsed-form');
  await example(page, elapsed).click();
  await elapsed.getByRole('button',{name:'시간 차이 계산',exact:true}).click();
  assert.match(await page.locator('#elapsed-result').innerText(),/30분/);
  await open('/cron/');
  await example(page).click();
  assert.equal(await page.locator('#cron-val').innerText(),'30 8 * * 1-5');
  await open('/color/');
  const previous = await page.locator('#input-hex').inputValue();
  await example(page).click();
  assert.equal((await page.locator('#input-hex').inputValue()).toLowerCase(),'#0f766e');
  await page.locator('#btn-undo').click();
  assert.equal((await page.locator('#input-hex').inputValue()).toLowerCase(),previous.toLowerCase());
  await open('/fsee/');
  await example(page).click();
  assert.equal((await page.locator('#fsee-example-paths').innerText()).split('\n').length,4);
  await page.locator('#fsee-export-example').click();
  const sheet = await page.evaluate(() => window.fixtureSheet);
  assert.equal(sheet.name,'폴더구조_예시.xlsx');
  assert.equal(sheet.cells.filter(value => value === '(빈 폴더)').length,1);
  await open('/qr/');
  await example(page).click();
  assert.equal(await page.locator('#qr-input-text').inputValue(),'https://developerworkkit.github.io/');
  assert.equal(await page.evaluate(() => window.fixtureQr),'https://developerworkkit.github.io/');
  await open('/markdown/');
  await page.evaluate(() => localStorage.setItem('dwk_markdown_content','보관한 업무 초안'));
  await page.reload();
  const markdown = page.locator('#md-input');
  assert.equal(await markdown.inputValue(),'보관한 업무 초안');
  await example(page).click();
  assert.match(await markdown.inputValue(),/DevWorKit 마크다운 에디터/);
  await page.locator('#btn-undo').click();
  assert.equal(await markdown.inputValue(),'보관한 업무 초안');
}

async function checkCatalogExamples(browser, origin) {
  const guides = ['/guide/windows-work-preflight.html','/guide/pc-memory-guide.html', '/guide/backup-checksums.html',
    ...['table-convert','subnet','backup-estimate','list-cleanup','mac-address','rename-preview','log-review','windows-error'].map(x=>`/guide/${x}-guide.html`)];
  for (const width of [1280,768,390]) {
    const context = await browser.newContext({viewport:{width,height:900}});
    const page = await context.newPage();
    try {
      await context.route('**/*', route => {
        const url = route.request().url();
        if (url.startsWith(origin + '/')) return route.continue();
        if (url.startsWith('https://cdn.jsdelivr.net/npm/xlsx@')) return route.fulfill({contentType:'application/javascript',body:`
          window.XLSX={utils:{book_new:()=>({}),encode_cell:({r,c})=>r+':'+c,encode_range:()=>'',book_append_sheet:(book,ws)=>{book.ws=ws;}},writeFile:(book,name)=>{window.fixtureSheet={name,cells:Object.values(book.ws).map(x=>x.v)};}};`});
        if (url.includes('/davidshimjs-qrcodejs@')) return route.fulfill({contentType:'application/javascript',body:`
          window.QRCode=function(output,options){window.fixtureQr=options.text;output.append(document.createElement('canvas'));};window.QRCode.CorrectLevel={H:2};`});
        return route.abort();
      });
      const tools = await checkCatalog(page,origin,width);
      await checkGuideFormat(page,origin,guides,width);
      if (width === 1280) {
        for (const route of tools) {
          await page.goto(origin + route);
          assert(await example(page).count() >= 1, 'missing sample '+route);
        }
        await checkSamples(page,origin);
      }
      console.log('PASS catalog category order, left alignment and original guide layout at '+width+'px');
    } finally { await context.close(); }
  }
  console.log('PASS sample buttons on all 22 tools and new sample flows');
}

module.exports = checkCatalogExamples;
