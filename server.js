import express from 'express';
import cors from 'cors';
import Parser from 'rss-parser';

const app = express();
app.use(cors());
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

const MOCK_SOURCES = ['The Neuron', 'Official Google'];

// Memory cache to avoid hitting RSS endpoints constantly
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
        // Find best content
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
  
  // 1. Attempt to scrape The Neuron (Best Effort)
  try {
    const { default: axios } = await import('axios');
    const cheerio = await import('cheerio');
    
    const res = await axios.get('https://www.theneurondaily.com/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
      timeout: 5000
    });
    const $ = cheerio.load(res.data);
    let count = 0;
    
    // Look for common blog post links
    $('a').each((i, el) => {
      if (count >= 10) return;
      const title = $(el).text().trim();
      const href = $(el).attr('href');
      
      // Basic heuristic to find real article links (e.g., contains dates or long titles)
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
    
    if (count === 0) throw new Error("No articles found via scraper, using fallback.");
  } catch (err) {
    console.error('The Neuron scrape failed:', err.message);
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

  // 2. Attempt to scrape Official Google (Since LinkedIn blocks bots, we'll scrape Google's AI newsroom)
  try {
    const { default: axios } = await import('axios');
    const cheerio = await import('cheerio');
    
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
    
    if (count === 0) throw new Error("No articles found via scraper, using fallback.");
  } catch (err) {
    console.error('Official Google scrape failed:', err.message);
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

  // Shuffle data just for a visual mix
  return allArticles.sort(() => Math.random() - 0.5);
};

app.get('/api/articles', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const filter = req.query.filter || 'All';
    const limit = 9;
    
    // Refresh cache if needed
    if (Date.now() - lastFetchTime > CACHE_DURATION || cachedArticles.length === 0) {
      console.log('Fetching fresh RSS data...');
      cachedArticles = await fetchAllFeeds();
      lastFetchTime = Date.now();
    }
    
    // Filter
    let filteredData = cachedArticles;
    if (filter !== 'All') {
      filteredData = cachedArticles.filter(item => item.source === filter);
    }
    
    // Paginate
    const startIndex = (page - 1) * limit;
    const paginatedItems = filteredData.slice(startIndex, startIndex + limit);
    
    // We send back 'hasMore' so the front end knows when to stop infinite scrolling
    res.json({ 
      articles: paginatedItems,
      hasMore: startIndex + limit < filteredData.length
    });
    
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch feeds' });
  }
});

const PORT = 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
