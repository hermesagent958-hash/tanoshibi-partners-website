// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // 本番のURL。og:image や canonical を絶対URLにするときに使う（Astro.site）
  site: 'https://tanoshibi-partners.com',
  build: {
    // ファイルの置き方どおりにHTMLを出す（トップは /index.html のまま）
    // src/pages/cases/toho-technology/ai-banso/index.astro → /cases/toho-technology/ai-banso/index.html（= /cases/toho-technology/ai-banso/）
    // src/pages/blog/index.astro → /blog/index.html（= /blog/）
    format: 'preserve',
  },
  // 旧URL /cases/toho-technology.html からの転送は public/cases/toho-technology.html（meta refresh＋canonical の静的HTML）。
  // Astro の redirects は format: 'preserve' だと「.html.html」というファイル名で出てしまうため使っていない
  // 空白は見た目が変わらない範囲でだけ詰める（既定の 'jsx' は要素間の空白を消して見た目が変わることがある）
  compressHTML: true,
});
