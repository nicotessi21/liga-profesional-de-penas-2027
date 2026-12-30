import { NextResponse } from "next/server";

export const revalidate = 300;

function clean(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tag(xml: string, name: string) {
  const match = xml.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">", "i"));
  return match ? clean(match[1]) : "";
}

async function getFeed(query: string) {
  const url = "https://news.google.com/rss/search?" + new URLSearchParams({
    q: query,
    hl: "es-419",
    gl: "AR",
    ceid: "AR:es-419"
  });
  const response = await fetch(url, { next: { revalidate: 300 }, headers: { "User-Agent": "LPDP27-News/1.0" } });
  if (!response.ok) throw new Error("RSS no disponible");
  const xml = await response.text();
  return [...xml.matchAll(/<item>([\\s\\S]*?)<\\/item>/gi)].map(([ , item ]) => {
    const title = tag(item, "title");
    const link = tag(item, "link");
    const source = tag(item, "source");
    const pubDate = tag(item, "pubDate");
    return { title, url: link, source, publishedAt: pubDate ? new Date(pubDate).toISOString() : "" };
  }).filter(item => item.title && item.url);
}

export async function GET() {
  const queries = [
    '"fútbol argentino" OR "Liga Profesional" when:2d',
    'Boca OR River OR Racing OR Independiente OR "San Lorenzo" fútbol when:2d',
    '"Rosario Central" OR Newells OR "mercado de pases" fútbol argentino when:2d',
    '"Primera Nacional" OR ascenso argentino fútbol when:3d'
  ];
  const feeds = await Promise.allSettled(queries.map(getFeed));
  const all = feeds.flatMap(result => result.status === "fulfilled" ? result.value : []);
  const unique = new Map<string, typeof all[number]>();
  for (const item of all) {
    const key = item.title.toLocaleLowerCase("es").replace(/[^a-z0-9]+/g, "");
    if (!unique.has(key)) unique.set(key, item);
  }
  const items = [...unique.values()]
    .sort((a, b) => new Date(b.publishedAt || 0).getTime() - new Date(a.publishedAt || 0).getTime())
    .slice(0, 10);
  return NextResponse.json({ items, updatedAt: new Date().toISOString() }, {
    headers: { "Cache-Control": "s-maxage=300, stale-while-revalidate=600" }
  });
}
