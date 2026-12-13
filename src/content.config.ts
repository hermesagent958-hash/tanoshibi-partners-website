import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// ブログ記事：src/content/blog/<slug>.md（1記事1ファイル。ファイル名が URL の /blog/<slug>/ になる）
// 先頭の title・date・tags・description は必須。足りないと `npm run build` がエラーで止まる
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.coerce.date(),
    tags: z.array(z.string()).min(1),
    description: z.string().min(1),
    // true の記事は本番ビルドに出さない（`npm run dev` では表示する）
    draft: z.boolean().default(false),
    // アイキャッチ画像（任意）。ルートからのパス（例：/static/images/blog/<slug>/eyecatch.jpg）。記事の先頭と og:image に使う
    image: z.string().optional(),
    // アイキャッチの説明文（img の alt）
    imageAlt: z.string().optional(),
  }),
});

export const collections = { blog };
