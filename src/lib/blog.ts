import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogPost = CollectionEntry<'blog'>;

/**
 * 公開する記事を新しい順で返す。
 * draft: true の記事は `npm run dev` のときだけ含める。
 * 本番ビルドで下書きも確認したいときは `SHOW_DRAFTS=true npm run build`。
 */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const showDrafts = import.meta.env.DEV || import.meta.env.SHOW_DRAFTS === 'true';
  const posts = await getCollection('blog', ({ data }) => showDrafts || !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** 表示用の日付（例：2026.12.06） */
export function formatDate(date: Date): string {
  return isoDate(date).replaceAll('-', '.');
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}
