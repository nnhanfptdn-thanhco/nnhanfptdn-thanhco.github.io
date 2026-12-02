import { getCollection } from 'astro:content';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function GET(context: { site?: URL }) {
  const posts = (await getCollection('blog')).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  );

  const siteUrl = (context.site?.toString() || 'https://nnhanfptdn-thanhco.github.io').replace(/\/$/, '');
  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const rootUrl = `${siteUrl}${basePath}`;

  const itemsXml = posts
    .map((post) => {
      const link = `${rootUrl}/blog/${post.id}`;
      return `    <item>
      <title>${escapeXml(post.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${post.data.pubDate.toUTCString()}</pubDate>
      <category>${escapeXml(post.data.category)}</category>
      <description>${escapeXml(post.data.description)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>Blog Kỹ Thuật - Trương Nam Nhân</title>
    <link>${escapeXml(rootUrl)}</link>
    <description>Bài viết kỹ thuật về Next.js, TypeScript, Firebase Security Rules và SQL Server của Trương Nam Nhân.</description>
    <language>vi</language>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
}
