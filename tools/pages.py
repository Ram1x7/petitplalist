#!/usr/bin/env python3
"""ページごとの入り口（例：info/codes/index.html）と sitemap.xml を作る。

index.html を直したら、かならずこれを動かして作り直す。
  python3 tools/pages.py
"""
import os, re, html, json
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://ram1x7.github.io/petitplalist/'
GAME = 'プチプラネット'

with open(os.path.join(ROOT, 'assets/js/data-guide.js'), encoding='utf-8') as f:
    GUIDE = json.loads(f.read().split('window.DEX_GUIDE=', 1)[1].strip().removesuffix(';'))
ARTICLES = {'guide/' + a['slug']: a for a in GUIDE['articles']}
with open(os.path.join(ROOT, 'tools/guide-articles.json'), encoding='utf-8') as f:
    GUIDE_BODY = json.load(f)
with open(os.path.join(ROOT, 'assets/js/data.js'), encoding='utf-8') as f:
    DEX = json.loads(f.read().split('window.DEX=', 1)[1].strip().removesuffix(';'))
GACHA = {g['id']: g for g in DEX['gacha']}
JST = timezone(timedelta(hours=9))

# ページの名前、見出し、説明文
PAGES = {
    'guide': ('攻略ガイド', '星での暮らしや、図鑑を集めるときのヒントをまとめました。'),
    'zukan/creatures': ('生物図鑑', '魚・虫・沿岸生物など、生き物の一覧です。場所・時間・季節・天気から探して、入手やサイズ3を記録できます。'),
    'zukan/plants': ('植物図鑑', '作物・花・木などの植物の一覧です。手に入れ方や、花のかけあわせ（交配）も見られます。'),
    'zukan/dishes': ('料理', '料理の一覧です。料理の道具・材料・食べたときの効果から探せます。'),
    'zukan/furniture': ('家具', '家具の一覧です。手に入れ方と、作るのに使う材料が見られます。'),
    'zukan/clothes': ('服とコーデ', '服・アクセ・髪型などの一覧です。品質と手に入れ方が見られ、持っている服を記録できます。'),
    'zukan/materials': ('その他', '木片・砕石・鉄鉱石など、家具を作るのに使う素材の一覧です。手に入れ方と使い道が見られます。'),
    'calc': ('材料計算', '作りたい家具と数をえらぶと、必要な素材の数をまとめて出します。'),
    'list/neighbors': ('ご近所さん一覧', 'ご近所さんの一覧です。誕生日や、どの星系から来たかが見られます。住んでいる住民を記録できます。'),
    'list/islets': ('スターランド一覧', '星の海の旅で行ける小島の一覧です。とれるものや、出てくる生き物・住民が見られます。'),
    'list/vignettes': ('ヴィネット一覧', 'ヴィネットの一覧です。置くものと置き方の決まり、もらえるトレイルが見られ、できたものを記録できます。'),
    'list/motions': ('モーション一覧', 'モーションの一覧です。持っているモーションを記録できます。'),
    'list/trail': ('ルミートレイル', 'ルミートレイル（実績）の一覧です。段階ごとの目標ともらえるものが見られ、どこまでクリアしたか記録できます。'),
    'info/events': ('イベント情報', '今やっているイベントと、これからはじまるイベント、キュリオモールの商品です。'),
    'info/gacha': ('星海の呼び舟', 'ガチャ「星海の呼び舟」に今出ているものと、これから出るものです。'),
    'info/codes': ('交換コード', '使える交換コードの一覧です。もらえるものが分かり、コピーしてゲームの中で入力できます。'),
    'info/faq': ('よくある質問', 'サイトの使い方や、いただいたお問い合わせへの答えをのせています。'),
    'record': ('記録とバックアップ', '種類ごとに、どれだけ集めたかを見られます。記録のバックアップもできます。'),
    'about/privacy': ('プライバシーポリシー', 'ぷちぷら図鑑が、みなさんの情報をどうあつかうかについて。'),
    'about/terms': ('利用規約・免責事項', 'ぷちぷら図鑑を使うときの約束です。'),
    'about/contact': ('お問い合わせ', 'まちがいや不具合を見つけたら、ここから教えてください。'),
}
PAGES.update({key: (a['title'], a['summary']) for key, a in ARTICLES.items()})
# まとめのURL（例：zukan/）は、いちばん最初のページと同じ中身にする
GROUPS = {'zukan': 'zukan/creatures', 'list': 'list/neighbors', 'info': 'info/events', 'about': 'about/privacy'}


def esc(s):
    return html.escape(s, quote=True)


def guide_figure(figure, pre):
    if not figure:
        return ''
    if isinstance(figure, list):
        return ''.join(guide_figure(f, pre) for f in figure)
    caption = f'<figcaption>{esc(figure["caption"])}</figcaption>'
    if 'posters' in figure:
        tiles = ''.join(
            f'<li><a href="{pre}assets/img/{esc(full)}">'
            f'<img src="{pre}assets/img/{esc(preview)}" alt="" width="900" height="1200" loading="lazy">'
            f'<span>{esc(label)}</span></a></li>'
            for label, preview, full in figure['posters']
        )
        return (f'<figure class="guide-figure">{caption}'
                f'<ul class="guide-illustrations guide-posters">{tiles}</ul></figure>')
    if figure.get('wide'):
        label, path = figure['images'][0]
        return (f'<figure class="guide-figure guide-banner">'
                f'<img src="{pre}assets/img/{esc(path)}" alt="{esc(label)}" loading="lazy">'
                f'{caption}</figure>')
    tiles = ''.join(
        f'<li><img src="{pre}assets/img/{esc(path)}" alt="" width="76" height="76" loading="lazy">'
        f'<span>{esc(label)}</span></li>'
        for label, path in figure['images']
    )
    return f'<figure class="guide-figure">{caption}<ul class="guide-illustrations">{tiles}</ul></figure>'


def guide_intro(page):
    def deadline(match):
        end = GACHA[match[1]]['to']
        j = datetime.fromisoformat(end['at']).astimezone(JST)
        server = f'（{esc(end["server"])}）' if 'server' in end else ''
        return f'{j.year}年{j.month}月{j.day}日{j.hour}:{j.minute:02}:{j.second:02}{server}'

    return re.sub(r'\{\{gacha:(gc-\d+)\}\}', deadline, page['intro'])


def write_guide_search():
    def text(content):
        return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', content))).strip()

    index = {}
    for slug, page in GUIDE_BODY.items():
        parts = [text(guide_intro(page)), *(text(body) for _, body in page['sections'])]
        for value in page.get('figures', {}).values():
            for figure in value if isinstance(value, list) else [value]:
                tiles = figure.get('posters', figure.get('images', []))
                parts.extend([figure['caption'], *(tile[0] for tile in tiles)])
        if slug == 'flower-breeding':
            for plant in DEX['plants']:
                if plant.get('breed') or plant.get('breedPending'):
                    parts.extend([plant['name'], *plant['colors']])
        index[slug] = ' '.join(filter(None, parts))
    with open(os.path.join(ROOT, 'assets/js/guide-search.json'), 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False, indent=2)
        f.write('\n')


def guide_article(key, pre):
    article = ARTICLES[key]
    category = GUIDE['categories'][article['cat']]
    page = GUIDE_BODY[article['slug']]
    items = list(enumerate(page['sections'], 1))
    date = article['updated']
    body = [f'''<div class="pg pg-guide pg-guide-article">
      <header class="ph" data-sec="guide"><div class="wrap">
        <p class="ph-en">{esc(category)}</p><h1 class="ph-ja">{esc(article['title'])}</h1>
      </div></header>
      <main class="wrap guide-read">
        <p class="guide-back"><a href="{pre}guide/">← 攻略ガイド</a></p>
        <article class="panel guide-copy">
          <p class="note">更新日 <time datetime="{date}">{date.replace("-", "/")}</time></p>''']
    if items:
        body.append('<nav class="guide-toc" aria-label="目次"><h2>目次</h2><ol>')
        body.extend(f'<li><a href="#section-{i}">{esc(title)}</a></li>' for i, (title, _) in items)
        body.append('</ol></nav>')
    body.append(guide_intro(page))
    figures = page.get('figures', {})
    body.append(guide_figure(figures.get('0'), pre))
    for i, (title, content) in items:
        visual = guide_figure(figures.get(str(i)), pre)
        body.append(f'<section id="section-{i}"><h2>{esc(title)}</h2>{visual}{content}</section>')
    body.append('</article>')
    related = [(f'guide/{slug}', ARTICLES[f'guide/{slug}']['title']) for slug in page['related']]
    for heading, links in [('関連する図鑑・ページ', page['links']), ('関連記事', related)]:
        body.append(f'<section class="panel guide-links"><h2 class="sec">{heading}</h2><ul>')
        body.extend(f'<li><a href="{pre}{path}/">{esc(title)}</a></li>' for path, title in links)
        body.append('</ul></section>')
    body.append('</main></div>')
    return '\n'.join(body)


def build(src, key, canon_key):
    name, sub = PAGES[canon_key]
    depth = key.count('/') + 1
    pre = '../' * depth
    title = f'{name} | ぷちぷら図鑑' if GAME in name else f'{name}（{GAME}）| ぷちぷら図鑑'
    desc = sub if key in ARTICLES else f'『{GAME}』の{name}。{sub}'
    url = SITE + canon_key + '/'
    s = src

    def rel(m):
        attr, v = m.group(1), m.group(2)
        if v.startswith(('#', 'http:', 'https:', '/', 'data:', 'mailto:')):
            return m.group(0)
        if v == './':
            v = ''
        return f'{attr}="{pre}{v}"'
    s = re.sub(r'\b(src|href)="([^"]*)"', rel, s)
    s = re.sub(r'<title>.*?</title>', f'<title>{esc(title)}</title>', s, count=1)
    s = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + esc(desc) + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*(")', lambda m: m.group(1) + esc(desc) + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + esc(title) + m.group(2), s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*(")', lambda m: m.group(1) + url + m.group(2), s, count=1)
    # サイト全体の説明（JSON-LD）は、トップページだけにのせる
    s = re.sub(r'<script type="application/ld\+json">.*?</script>\n', '', s, count=1, flags=re.S)
    # 所有権の確認コードは、トップページだけでよい
    s = re.sub(r'<meta name="google-site-verification"[^>]*>\n', '', s, count=1)
    if key in ARTICLES:
        s = s.replace('<div id="page" tabindex="-1"></div>',
                      '<div id="page" tabindex="-1">' + guide_article(key, pre) + '</div>')
        s = s.replace('property="og:type" content="website"', 'property="og:type" content="article"')
        s = s.replace('</head>', f'<meta property="article:modified_time" content="{ARTICLES[key]["updated"]}">\n</head>')
    return s


def main():
    write_guide_search()
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    keys = list(PAGES) + list(GROUPS)
    for key in keys:
        canon = GROUPS.get(key, key)
        out = os.path.join(ROOT, key, 'index.html')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(build(src, key, canon))
    dest = '../zukan/creatures/'
    redirect = f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><title>生物図鑑 | ぷちぷら図鑑</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url={dest}">
<link rel="canonical" href="{SITE}zukan/creatures/">
</head><body><p><a href="{dest}">生物図鑑へ移動</a></p></body></html>
'''
    os.makedirs(os.path.join(ROOT, 'now'), exist_ok=True)
    with open(os.path.join(ROOT, 'now', 'index.html'), 'w', encoding='utf-8') as f:
        f.write(redirect)
    m = re.search(r'\?v=(\d{8})', src)
    day = f'{m.group(1)[:4]}-{m.group(1)[4:6]}-{m.group(1)[6:8]}' if m else ''
    urls = [''] + list(PAGES)
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for k in urls:
        lastmod = ARTICLES.get(k, {}).get('updated', day)
        lines.append(f'  <url>\n    <loc>{SITE}{k + "/" if k else ""}</loc>\n    <lastmod>{lastmod}</lastmod>\n  </url>')
    lines.append('</urlset>')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print(f'{len(keys) + 1} pages, sitemap {len(urls)} urls')


if __name__ == '__main__':
    main()
