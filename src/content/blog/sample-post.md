---
title: "動作確認用のサンプル記事"
date: 2026-12-05
tags: ["お知らせ"]
description: "ブログの土台の動作確認用です。本番では表示されません（draft: true）。"
draft: true
---

これはブログの土台（Astro のコンテンツコレクション）の動作確認用の記事です。
`draft: true` なので `npm run dev` でだけ表示され、本番ビルドには出ません。最初の本物の記事を入れるときに、このファイルは消してください。

## 記事の書き方

`src/content/blog/<slug>.md` に1記事1ファイルで置きます。ファイル名が URL（`/blog/<slug>/`）になります。

先頭には次の4項目が必須です。足りないと `npm run build` がエラーで止まります。

- `title`：記事タイトル
- `date`：日付（例：2026-12-05）
- `tags`：タグ（1つ以上）
- `description`：一覧に出す概要

## 画像

記事の画像は `public/static/images/blog/<slug>/` に置き、本文からはルートからのパスで参照します。

```md
![説明文](/static/images/blog/<slug>/xxx.jpg)
```

## コードの例

```bash
npm run build
npm run preview
```
