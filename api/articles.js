import Parser from 'rss-parser';
import axios from 'axios';
import * as cheerio from 'cheerio';

const parser = new Parser({
  customFields: {
    item: ['description', 'content:encoded', 'itunes:summary']
  }
});

const RSS_FEEDS = {
  'Google DeepMind': 'https://deepmind.google/blog/feed/basic/',
  'The Keyword': 'https://www.blog.google/rss/',
  'Stanford HAI': 'https://hai.stanford.edu/rss.xml',
  'Hard Fork': 'https://feeds.simplecast.com/7gK1aT2O'
};

// Memory cache
let cachedArticles = [];
let lastFetchTime = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const fetchAllFeeds = async () => {
  let allArticles = [];
  
  // Fetch real RSS feeds concurrently
  const feedPromises = Object.entries(RSS_FEEDS).map(async ([source, url]) => {
    try {
      const feed = await parser.parseURL(url);
      return feed.items.map((item, index) => {
        let content = item['content:encoded'] || item.content || item.description || item['itunes:summary'] || '';
        let snippet = item.contentSnippet || content.replace(/<[^>]*>?/gm, '').slice(0, 150) + '...';
        
        return {
          id: `${source.replace(/\s+/g, '-')}-${index}`,
          source: source,
          sourceType: source === 'Hard Fork' ? 'Podcast' : 'Blog',
          title: item.title,
          excerpt: snippet,
          fullContent: content,
          date: new Date(item.pubDate).toLocaleDateString(),
          link: item.link
        };
      });
    } catch (err) {
      console.error(`Error fetching ${source}:`, err.message);
      return [];
    }
  });

  const results = await Promise.all(feedPromises);
  results.forEach(articles => allArticles.push(...articles));
  
  // Scrape The Neuron
  try {
    const res = await axios.get('https://www.theneurondaily.com/', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 5000
    });
    const $ = cheerio.load(res.data);
    let count = 0;
    
    $('a').each((i, el) => {
      if (count >= 10) return;
      const title = $(el).text().trim();
      const href = $(el).attr('href');
      
      if (title.length > 25 && href && !href.includes('login') && !href.includes('subscribe')) {
        const fullLink = href.startsWith('http') ? href : `https://www.theneurondaily.com${href}`;
        allArticles.push({
          id: `neuron-scrape-${count}`,
          source: 'The Neuron',
          sourceType: 'Newsletter',
          title: title,
          excerpt: 'Read the latest AI insights directly from The Neuron.',
          fullContent: 'To read the full newsletter issue, please visit their official website by clicking the link below.',
          date: new Date().toLocaleDateString(),
          link: fullLink
        });
        count++;
      }
    });
    
    if (count === 0) throw new Error("Fallback");
  } catch (err) {
    allArticles.push({
      id: `neuron-fallback`,
      source: 'The Neuron',
      sourceType: 'Newsletter',
      title: 'The Neuron Daily Newsletter',
      excerpt: 'Get the smartest AI news, directly to your inbox.',
      fullContent: 'We were unable to scrape the latest issues automatically. Visit their website to read the latest updates.',
      date: new Date().toLocaleDateString(),
      link: 'https://www.theneurondaily.com/'
    });
  }

  // Scrape Official Google
  try {
    const res = await axios.get('https://blog.google/technology/ai/', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      timeout: 5000
    });
    const $ = cheerio.load(res.data);
    let count = 0;
    
    $('a').each((i, el) => {
      if (count >= 10) return;
      const title = $(el).text().trim();
      const href = $(el).attr('href');
      
      if (title.length > 25 && href && href.includes('/technology/ai/')) {
        const fullLink = href.startsWith('http') ? href : `https://blog.google${href}`;
        allArticles.push({
          id: `google-scrape-${count}`,
          source: 'Official Google',
          sourceType: 'Social/Blog',
          title: title,
          excerpt: 'Latest AI announcements and research directly from Google.',
          fullContent: 'Click below to read the official announcement from Google.',
          date: new Date().toLocaleDateString(),
          link: fullLink
        });
        count++;
      }
    });
    
    if (count === 0) throw new Error("Fallback");
  } catch (err) {
    allArticles.push({
      id: `google-fallback`,
      source: 'Official Google',
      sourceType: 'Social/Blog',
      title: 'Official Google Updates',
      excerpt: 'Latest announcements from Google.',
      fullContent: 'We were unable to fetch the latest social posts automatically.',
      date: new Date().toLocaleDateString(),
      link: 'https://blog.google/technology/ai/'
    });
  }

  return allArticles.sort(() => Math.random() - 0.5);
};

export default async function handler(req, res) {
  // Setup CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const page = parseInt(req.query.page) || 1;
    const filter = req.query.filter || 'All';
    const limit = 9;
    
    if (Date.now() - lastFetchTime > CACHE_DURATION || cachedArticles.length === 0) {
      cachedArticles = await fetchAllFeeds();
      lastFetchTime = Date.now();
    }
    
    let filteredData = cachedArticles;
    if (filter !== 'All') {
      filteredData = cachedArticles.filter(item => item.source === filter);
    }
    
    const startIndex = (page - 1) * limit;
    const paginatedItems = filteredData.slice(startIndex, startIndex + limit);
    
    return res.status(200).json({ 
      articles: paginatedItems,
      hasMore: startIndex + limit < filteredData.length
    });
    
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch feeds' });
  }
}
