'use strict';
const assert = require('node:assert/strict');

const widths = [1920, 1440, 1280, 768, 390, 360];
const palettes = {
  text: { badge:'rgb(224, 242, 254)', accent:'#0284c7' },
  data: { badge:'rgb(237, 233, 254)', accent:'#7c3aed' },
  util: { badge:'rgb(236, 253, 245)', homeBadge:'rgb(204, 251, 241)', accent:'#059669' }
};

async function measureTool(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const find = selector => document.querySelector(selector);
    const box = element => {
      const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
      return { left, right, top, bottom, width, height };
    };
    const elements = ['.page-wrapper', '.intro-section', '.intro-title', '.tool-tag-badge',
      '.guide-box', '.seo-article-box', '.guide-nav-banner', '.guide-nav-btn',
      '.dwk-global-nav', '.dwk-global-footer'];
    const [wrapper, intro, title, tag, guide, article, banner, link, nav, footer] = elements.map(find);
    const missing = elements.filter(selector => !find(selector));
    if (missing.length) return { missing };
    const titleStyle = getComputedStyle(title), tagStyle = getComputedStyle(tag);
    const guideStyle = getComputedStyle(guide), wrapperStyle = getComputedStyle(wrapper);
    const articleStyle = getComputedStyle(article), bannerStyle = getComputedStyle(banner);
    const split = find('.tool-split');
    const action = find('.tool-primary');
    const canvas = document.createElement('canvas');
    const colorSample = canvas.getContext('2d', { willReadFrequently: true });
    const asRgb = color => {
      colorSample.clearRect(0, 0, 1, 1);
      colorSample.fillStyle = color;
      colorSample.fillRect(0, 0, 1, 1);
      const [red, green, blue] = colorSample.getImageData(0, 0, 1, 1).data;
      return `rgb(${red}, ${green}, ${blue})`;
    };
    return {
      width: innerWidth, scrollWidth: root.scrollWidth,
      theme: root.dataset.toolTheme, dark: root.classList.contains('dark-theme'),
      accent: getComputedStyle(root).getPropertyValue('--tool-accent').trim(), modern: root.classList.contains('workspace-site'),
      wrapper: box(wrapper), intro: box(intro), title: box(title), tag: box(tag), guide: box(guide), article: box(article),
      work: box(intro.nextElementSibling),
      banner: box(banner), link: box(link), nav: box(nav), footer: box(footer),
      padding: wrapperStyle.paddingLeft, margin: wrapperStyle.marginTop,
      font: titleStyle.fontSize, weight: titleStyle.fontWeight, tracking: titleStyle.letterSpacing,
      badge: asRgb(tagStyle.backgroundColor), badgeText: asRgb(tagStyle.color), badgeSize: tagStyle.fontSize, badgePadding: tagStyle.padding,
      guidePadding: guideStyle.padding, guideFont: guideStyle.fontSize,
      numbered: guide.querySelectorAll('ol > li').length, faqs: article.querySelectorAll('.faq-item').length,
      articlePadding: articleStyle.padding, bannerDirection: bannerStyle.flexDirection,
      split: split && getComputedStyle(split).gridTemplateColumns.split(' ').length,
      actionColor: action && getComputedStyle(action).color,
      actionBackground: action && getComputedStyle(action).backgroundColor,
      workbenchColor: getComputedStyle(article).color,
      workbenchBackground: getComputedStyle(article).backgroundColor
    };
  });
}

function contrast(foreground, background) {
  const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(value => {
    const channel = Number(value) / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  }).reduce((total, channel, i) => total + channel * [.2126, .7152, .0722][i], 0);
  if (!foreground.startsWith('rgb(') || !background.startsWith('rgb(')) return null;
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + .05) / (values[1] + .05);
}

async function checkToolDesign(browser, origin) {
  const problems = [];
  const closeTo = (left, right) => Math.abs(left - right) <= 1;
  for (const width of widths) {
    for (const dark of [false, true]) {
      const context = await browser.newContext({ viewport: { width, height: 880 } });
      const page = await context.newPage();
      await context.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
      await context.addInitScript(mode => localStorage.setItem('dwk_theme', mode), dark ? 'dark' : 'light');
      try {
        await page.goto(origin + '/tools/');
        const tools = await page.locator('main .tool-link[data-category]').evaluateAll(links => links.map(link =>
          ({ href: new URL(link.href).pathname, category: link.dataset.category, tag: link.querySelector('.card-badge').textContent.trim() })));
        assert.equal(tools.length, 22);
        let top;
        for (const { href, category, tag } of tools) {
          try {
            const response = await page.goto(origin + href, { waitUntil: 'load' });
            assert.equal(response.status(), 200);
            const m = await measureTool(page);
            assert(!m.missing, `missing ${m.missing}`);
            assert.equal(m.theme, category);
            assert.equal(m.dark, dark);
            assert.equal(m.accent, palettes[category].accent);
            assert.equal(await page.locator('.intro-header-row .tool-tag-badge').innerText(), tag);
            assert(closeTo(m.wrapper.width, Math.min(width, 1100)), `wrapper width ${m.wrapper.width}`);
            assert(closeTo(m.wrapper.left, (width - m.wrapper.width) / 2), `wrapper offset ${m.wrapper.left}`);
            assert.equal(m.padding, '20px');
            assert.equal(m.margin, '30px');
            top ??= m.intro.top;
            assert(closeTo(m.intro.top, top), `intro top ${m.intro.top}; reference ${top}`);
            for (const [name, item] of [['guide',m.guide],['work',m.work],['article',m.article]]) {
              assert(closeTo(item.left, m.wrapper.left + 20), `${name} left ${item.left}`);
              assert(closeTo(item.right, m.wrapper.right - 20), `${name} right ${item.right}`);
            }
            assert(closeTo(m.tag.left, m.wrapper.left + 20));
            assert(closeTo(m.title.left, m.tag.right + 10));
            assert.equal(m.font, '24px');
            assert.equal(m.weight, '800');
            assert.equal(m.tracking, '-0.5px');
            assert.equal(m.badgeSize, '11.5px');
            assert.equal(m.badgePadding, '4px 8px');
            assert.equal(m.guidePadding, '18px 22px');
            assert.equal(m.guideFont, '13.5px');
            assert.equal(m.articlePadding, width <= 640 ? '22px 18px' : '36px 40px');
            assert.equal(m.bannerDirection, width <= 640 ? 'column' : 'row');
            if (width <= 640) {
              assert(closeTo(m.link.left, m.banner.left + 21), 'mobile guide button left');
              assert(closeTo(m.link.right, m.banner.right - 21), 'mobile guide button right');
            }
            assert(m.numbered >= 2, 'missing step-by-step help');
            assert(m.faqs >= 2, 'missing FAQ cards');
            assert(m.nav.height > 0 && m.footer.height > 0, 'missing navigation/footer');
            assert(m.scrollWidth <= width + 1, `page overflow ${m.scrollWidth}px`);
            if (!dark || !m.modern) assert.equal(m.badge, (m.modern && palettes[category].homeBadge) || palettes[category].badge);
            if (m.modern) {
              assert(contrast(m.workbenchColor, m.workbenchBackground) >= 4.5, 'text contrast');
              assert(contrast(m.actionColor, m.actionBackground) >= 4.5, 'primary action contrast');
              assert(contrast(m.badgeText, m.badge) >= 4.5, 'badge contrast');
              assert.equal(m.split, ['/list-cleanup/','/table-convert/','/rename-preview/'].includes(href) ? (width > 900 ? 2 : 1) : null);
            }
          } catch (error) { problems.push(`${width}px ${dark ? 'dark' : 'light'} ${href} ${error.message}`); }
        }
        if (!problems.length) console.log(`PASS 22 tool layouts at ${width}px (${dark ? 'dark' : 'light'})`);
      } finally { await context.close(); }
    }
  }
  assert.equal(problems.length, 0, '\n' + problems.join('\n'));
}

module.exports = checkToolDesign;
