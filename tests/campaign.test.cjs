const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const read = file => readFileSync(join(__dirname, '..', file), 'utf8');
const script = read('campaign.js');
const store = 'https://apps.apple.com/jp/app/id6847104885';
const pages = ['index.html', 'privacy.html', 'support.html', 'terms.html'].map(read);

function check(search, expected, pt) {
  const code = pt === undefined ? script : script.replace(/const providerToken = '[^']*';/, `const providerToken = '${pt}';`);
  for (const html of pages) {
    const links = Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g), m => ({ href: m[1] }));
    const original = structuredClone(links);
    const document = {
      querySelectorAll(selector) {
        return links.filter(link => selector === `a[href="${link.href}"]`);
      },
    };
    runInNewContext(code, { URLSearchParams, location: { search }, document });
    assert.deepEqual(links, original.map(link => {
      if (!expected) return link;
      if (link.href === store) return {
        href: 'https://apps.apple.com/app/apple-store/id6847104885?pt=126753202&ct=' + expected + '&mt=8',
        referrerPolicy: 'no-referrer',
      };
      if (['./', 'privacy.html', 'support.html', 'terms.html'].includes(link.href)) {
        return { href: link.href + prefix + new URLSearchParams(search).get('utm_campaign') };
      }
      return link;
    }));
  }
}

test('全4ページの通常リンク6個とスクリプトの読み込み', () => {
  for (const [i, html] of pages.entries()) {
    assert.equal(html.split('<script defer src="campaign.js"></script>').length - 1, 1);
    assert.equal(html.split('href="' + store + '"').length - 1, i === 0 ? 3 : 1);
  }
});

const prefix = '?utm_source=instagram&utm_campaign=';
for (const [campaign, token] of Object.entries({
  ad_b: 'pn110_ig_b', ad_c: 'pn110_ig_c',
  video_note: 'pn110_ig_video_note', video_shelf: 'pn110_ig_video_shelf',
})) {
  test(campaign + ' のみを識別し、余分な値を転送しない', () => {
    check(prefix + campaign + '&fbclid=dummy&pt=999&ct=other&mt=1&u=test', token);
    check(prefix + campaign, null, '');
  });
}

test('対象外の流入、重複、無効なptは元のリンクを維持', () => {
  for (const query of ['', '?utm_source=instagram', '?utm_campaign=ad_b',
    '?utm_source=other&utm_campaign=ad_b', prefix + 'ad_a', prefix + 'ad_d',
    prefix + 'carousel', prefix + 'constructor', prefix + 'ad_b&utm_campaign=ad_c',
    prefix + 'ad_b&utm_source=other', prefix + 'AD_B']) check(query, null);
  check(prefix + 'ad_b', null, 'invalid');
});
