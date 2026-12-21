(() => {
  // App Store Connect のキャンペーンリンクで確認した pt を設定する。
  const providerToken = '126753202';
  if (!/^[1-9]\d*$/.test(providerToken)) return;

  const params = new URLSearchParams(location.search);
  const sources = params.getAll('utm_source');
  const campaigns = params.getAll('utm_campaign');
  if (sources.length !== 1 || sources[0] !== 'instagram' || campaigns.length !== 1) return;

  const token = new Map([
    ['ad_b', 'pn110_ig_b'],
    ['ad_c', 'pn110_ig_c'],
    ['video_note', 'pn110_ig_video_note'],
    ['video_shelf', 'pn110_ig_video_shelf'],
  ]).get(campaigns[0]);
  if (!token) return;

  const store = 'https://apps.apple.com/jp/app/id6847104885';
  const query = new URLSearchParams({ pt: providerToken, ct: token, mt: '8' });
  for (const link of document.querySelectorAll(`a[href="${store}"]`)) {
    link.referrerPolicy = 'no-referrer';
    link.href = `https://apps.apple.com/app/apple-store/id6847104885?${query}`;
  }

  // 別ページからストアへ進む場合も、確認済みの広告名と流入元だけを引き継ぐ。
  const source = new URLSearchParams({ utm_source: 'instagram', utm_campaign: campaigns[0] });
  for (const path of ['./', 'privacy.html', 'support.html', 'terms.html']) {
    for (const link of document.querySelectorAll(`a[href="${path}"]`)) {
      link.href = `${path}?${source}`;
    }
  }
})();
