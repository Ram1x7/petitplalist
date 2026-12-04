# ぷちぷら図鑑（Petitpla Dex）

ゲーム『プチプラネット』の非公式ファン図鑑です。生き物・植物・料理などを探して、集めた記録を残せます。

公開ページ：https://ram1x7.github.io/petitplalist/

## 構成

ビルドの手順はありません。GitHub Pages でそのまま配信される静的サイトです。

ページごとにURLがあります（例：`info/codes/`）。各フォルダの `index.html` と `sitemap.xml` は、`index.html` をもとに `tools/pages.py` で作ります。`index.html` を直したら、かならず次を動かして作り直してください。

```
python3 tools/pages.py
```

```
index.html             ページ本体（トップページ）
<ページ名>/index.html   ページごとの入り口（tools/pages.py で作る）
sitemap.xml            サイトマップ（tools/pages.py で作る）
tools/pages.py         ページごとの入り口とサイトマップを作る
404.html               見つからないページ
assets/
  css/fonts.css        フォントの読み込み
  css/site.css         見た目
  js/config.js         サイトの設定（アクセス解析の測定ID、お問い合わせフォームのURL）
  js/analytics.js      アクセス解析の読み込みと停止
  js/data.js           掲載データ
  js/data-craft.js     家具・素材・小島のデータ
  js/app.js            画面の動き
  fonts/               フォント（SIL Open Font License 1.1。ライセンスは各フォルダの OFL.txt）
  img/                 画像
    creature/<ID>.webp 生き物
    dish/<ID>.webp     料理
    plant/<ID>.webp    植物・花（-q は品質違い、-c は色違い）
    neighbor/<ID>.webp 住民（-full は立ち絵）
    item/<ID>.webp     アイテム
    banner/            ガチャのバナー
    deco/              トップページなどの装飾
    icon/              サイトアイコン
    ogp.png            SNS で共有したときの画像
```

## 設定

`assets/js/config.js` で設定します。

- `gaId`：Google アナリティクス 4 の測定ID。空のあいだはアクセス解析を読み込みません。
- `formUrl`：お問い合わせフォームのURL。空のあいだは「準備中」と表示します。

## 権利表記

- ゲーム内の画像・名称などの著作権・商標権は HoYoverse に帰属します。
- 公式アートワーク（トップページの月・惑星の画像、サイトアイコン、SNS で共有したときの画像、ガチャのバナー画像）：©COGNOSPHERE
- 当サイト独自の文章・デザイン・プログラムの権利は運営者に帰属します。
- フォント：Zen Maru Gothic、Quicksand（SIL Open Font License 1.1）

当サイトは非公式のファンサイトであり、ゲームの開発・運営会社とは関係ありません。
