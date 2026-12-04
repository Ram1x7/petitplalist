#!/usr/bin/env python3
"""ページごとの入り口（例：info/codes/index.html）と sitemap.xml を作る。

index.html を直したら、かならずこれを動かして作り直す。
  python3 tools/pages.py
"""
import os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://ram1x7.github.io/petitplalist/'
GAME = 'プチプラネット'

# ページの名前、見出し、説明文
PAGES = {
    'now': ('いまとれる生き物', 'ゲームの中の時間や天気、季節をえらぶと、今とれる生き物だけが出ます。'),
    'zukan/creatures': ('生物図鑑', '魚・虫・沿岸生物など、生き物の一覧です。場所・時間・季節・天気から探して、入手や大きさMAXを記録できます。'),
    'zukan/plants': ('植物図鑑', '作物・花・木などの植物の一覧です。手に入れ方や、花のかけあわせ（交配）も見られます。'),
    'zukan/dishes': ('料理', '料理の一覧です。料理の道具・材料・食べたときの効果から探せます。'),
    'zukan/furniture': ('家具', '家具の一覧です。手に入れ方と、作るのに使う材料が見られます。'),
    'zukan/materials': ('その他', '木片・砕石・鉄鉱石など、家具を作るのに使う素材の一覧です。手に入れ方と使い道が見られます。'),
    'calc': ('材料計算', '作りたい家具と数をえらぶと、必要な素材の数をまとめて出します。'),
    'list/neighbors': ('住民一覧', '住民の一覧です。誕生日や、どの銀河から来たかが見られます。住んでいる住民を記録できます。'),
    'list/islets': ('小島', '星の海の旅で行ける小島の一覧です。とれるものや、出てくる生き物・住民が見られます。'),
    'list/motions': ('モーション一覧', 'モーションの一覧です。持っているモーションを記録できます。'),
    'list/trail': ('ルミートレイル', 'ルミートレイル（実績）の一覧です。段階ごとの目標ともらえるものが見られ、どこまでクリアしたか記録できます。'),
    'info/events': ('イベント情報', '今やっているイベントと、これからはじまるイベント、キュリオモールの商品です。'),
    'info/gacha': ('ガチャ情報', 'ガチャ「星海の呼び舟」に今出ているものと、これから出るものです。'),
    'info/codes': ('ギフトコード', '使えるギフトコードの一覧です。もらえるものが分かり、コピーしてゲームの中で入力できます。'),
    'info/faq': ('よくある質問', 'サイトの使い方や、いただいたお問い合わせへの答えをのせています。'),
    'record': ('記録とバックアップ', '種類ごとに、どれだけ集めたかを見られます。記録のバックアップもできます。'),
    'about/privacy': ('プライバシーポリシー', 'ぷちぷら図鑑が、みなさんの情報をどうあつかうかについて。'),
    'about/terms': ('利用規約・免責事項', 'ぷちぷら図鑑を使うときの約束です。'),
    'about/contact': ('お問い合わせ', 'まちがいや不具合を見つけたら、ここから教えてください。'),
}
# まとめのURL（例：zukan/）は、いちばん最初のページと同じ中身にする
GROUPS = {'zukan': 'zukan/creatures', 'list': 'list/neighbors', 'info': 'info/events', 'about': 'about/privacy'}
# サイトマップにのせないページ
NO_MAP = set()


def esc(s):
    return html.escape(s, quote=True)


def build(src, key, canon_key):
    name, sub = PAGES[canon_key]
    depth = key.count('/') + 1
    pre = '../' * depth
    title = f'{name}（{GAME}）| ぷちぷら図鑑'
    desc = f'『{GAME}』の{name}。{sub}'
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
    return s


def main():
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    keys = list(PAGES) + list(GROUPS)
    for key in keys:
        canon = GROUPS.get(key, key)
        out = os.path.join(ROOT, key, 'index.html')
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            f.write(build(src, key, canon))
    m = re.search(r'\?v=(\d{8})', src)
    day = f'{m.group(1)[:4]}-{m.group(1)[4:6]}-{m.group(1)[6:8]}' if m else ''
    urls = [''] + [k for k in PAGES if k not in NO_MAP]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for k in urls:
        lines.append(f'  <url>\n    <loc>{SITE}{k + "/" if k else ""}</loc>\n    <lastmod>{day}</lastmod>\n  </url>')
    lines.append('</urlset>')
    with open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print(f'{len(keys)} pages, sitemap {len(urls)} urls')


if __name__ == '__main__':
    main()
