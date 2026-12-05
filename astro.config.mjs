// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // 本番のURL。og:image や canonical を絶対URLにするときに使う（Astro.site）
  site: 'https://tanoshibi-partners.com',
  build: {
    // src/pages/cases/toho-technology.astro → /cases/toho-technology.html（今のURLのまま）
    // src/pages/blog/index.astro → /blog/index.html（= /blog/）
    format: 'preserve',
  },
  // 空白は見た目が変わらない範囲でだけ詰める（既定の 'jsx' は要素間の空白を消して見た目が変わることがある）
  compressHTML: true,
});
