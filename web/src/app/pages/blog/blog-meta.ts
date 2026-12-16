/** Frontmatter for one post, without its body. */
export interface BlogMeta {
  slug: string;
  path: string;
  title: string;
  description: string;
  /** ISO date, `2025-08-30`. */
  date: string;
  /** The frontmatter category; equals the `name` of one BlogTopic. */
  category: string;
  /** Slug of the category — the topic's id and its `/blogs#<id>` fragment. */
  topicId: string;
  author: string;
  /** ISO date of the last substantive revision, from the `updated:` front matter; '' when never revised. */
  updated: string;
  /** As written in the frontmatter, `9 min read`. */
  readTime: string;
  /** The number parsed out of `readTime`. */
  minutes: number;
  tags: string[];
  /** The `tools:` front matter: ids of in-browser tools (pages/site/tools-app.data.ts)
   *  or site paths starting with `/`. Checked at build time; [] when the post names none. */
  tools: string[];
  /** `/images/blog/<slug>.jpg` — the post cover and the social card — or null
   *  when no image has been generated. */
  image: string | null;
  /** `/media/blog/<slug>.webp`, the 640px card thumbnail, or null. */
  thumb: string | null;
}

/** One of the topics the blog is browsed by (content/blog/topics.json). */
export interface BlogTopic {
  id: string;
  name: string;
  /** Phosphor icon name. */
  icon: string;
  summary: string;
  /** Number of posts in the topic. */
  count: number;
}

/** One h2 of a post body. */
export interface TocEntry {
  id: string;
  text: string;
}

/** A tool a post links to, as the "Try it now" box shows it. */
export interface PostTool {
  /** The front-matter entry: an app tool id, or a site path. */
  id: string;
  label: string;
  blurb: string;
  /** `/tools/app/<id>`, or the site path itself. */
  href: string;
}

/** What a post's content module holds, and what the route resolves to. */
export interface PostContent {
  /** The whole body, or its first section when the post has tools and `tail` holds the rest. */
  html: string;
  /** The body from the second h2 on; '' when the post is not split. */
  tail: string;
  toc: TocEntry[];
  tools: PostTool[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** `2025-08-30` → `Aug 30, 2025`. Done by hand rather than through Date so the
 *  prerender and the browser cannot disagree across time zones. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return m && d ? `${MONTHS[m - 1]} ${d}, ${y}` : iso;
}

/** `2025-08-30` → `Aug 30`. */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  return m && d ? `${MONTHS[m - 1]} ${d}` : iso;
}
