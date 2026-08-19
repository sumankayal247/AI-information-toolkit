import { useState, useEffect, useRef, useCallback } from 'react';
import { Sparkles, ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, Brain, Search, GraduationCap, Headphones, Activity, Zap, ExternalLink } from 'lucide-react';
import './index.css';

const SOURCES = [
  'All', 
  'The Neuron', 
  'Google DeepMind', 
  'The Keyword', 
  'Official Google', 
  'Stanford HAI', 
  'Hard Fork'
];

const getIconForSource = (sourceName) => {
  switch(sourceName) {
    case 'The Neuron': return <Zap className="source-neuron" size={24} />;
    case 'Google DeepMind': return <Brain className="source-deepmind" size={24} />;
    case 'The Keyword': return <Search className="source-keyword" size={24} />;
    case 'Official Google': return <Activity className="source-linkedin" size={24} />;
    case 'Stanford HAI': return <GraduationCap className="source-stanford" size={24} />;
    case 'Hard Fork': return <Headphones className="source-hardfork" size={24} />;
    default: return <Search size={24} />;
  }
};

const Starfield = () => {
  const [stars, setStars] = useState([]);
  
  useEffect(() => {
    const newStars = Array.from({ length: 150 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 120, 
      size: Math.random() * 2 + 1,
      duration: Math.random() * 30 + 20,
      delay: Math.random() * -60,
      opacity: Math.random() * 0.5 + 0.5
    }));
    setStars(newStars);
  }, []);

  return (
    <div className="starfield">
      {stars.map(star => (
        <div 
          key={star.id}
          className="star"
          style={{
            left: `${star.x}vw`,
            top: `${star.y}vh`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
            opacity: star.opacity
          }}
        />
      ))}
    </div>
  );
};

function App() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedArticle, setSelectedArticle] = useState(null);
  
  const [articles, setArticles] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const saved = localStorage.getItem('ai-toolkit-bookmarks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('ai-toolkit-bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    if (activeFilter === 'Bookmarks') return;
    
    setArticles([]);
    setPage(1);
    setHasMore(true);
    loadMoreArticles(activeFilter, 1);
  }, [activeFilter]);

  const loadMoreArticles = async (filter, pageNum) => {
    setLoading(true);
    try {
      // If deployed to Vercel, we use the relative path '/api/articles'. 
      // If local dev, we hit the local server.js
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.port !== '';
      const backendUrl = isLocal ? `${window.location.protocol}//${window.location.hostname}:3001` : '';
      
      const res = await fetch(`${backendUrl}/api/articles?filter=${encodeURIComponent(filter)}&page=${pageNum}`);
      if (res.ok) {
        const data = await res.json();
        setArticles(prev => {
          const existingIds = new Set(prev.map(a => a.id));
          const uniqueNew = data.articles.filter(a => !existingIds.has(a.id));
          return [...prev, ...uniqueNew];
        });
        setHasMore(data.hasMore);
      }
    } catch (err) {
      console.error("Failed to load real data, make sure server.js is running:", err);
    }
    setLoading(false);
  };

  const observer = useRef();
  const lastElementRef = useCallback(node => {
    if (loading || !hasMore || activeFilter === 'Bookmarks') return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setPage(prevPage => {
          const nextPage = prevPage + 1;
          loadMoreArticles(activeFilter, nextPage);
          return nextPage;
        });
      }
    });
    
    if (node) observer.current.observe(node);
  }, [loading, hasMore, activeFilter]);

  const toggleBookmark = (article, e) => {
    if (e) e.stopPropagation();
    const baseId = typeof article.id === 'string' ? article.id.split('-')[0] : article.id;
    
    const isBookmarked = bookmarks.some(b => b.baseId == baseId || b.id == baseId);
    if (isBookmarked) {
      setBookmarks(bookmarks.filter(b => b.baseId != baseId && b.id != baseId));
    } else {
      const bookmarkData = { ...article, baseId };
      delete bookmarkData.icon; 
      setBookmarks([...bookmarks, bookmarkData]);
    }
  };

  const getFilteredData = () => {
    if (activeFilter === 'Bookmarks') return bookmarks;
    return articles;
  };

  const filteredData = getFilteredData();
  const isBookmarked = (id) => {
    const baseId = typeof id === 'string' ? id.split('-')[0] : id;
    return bookmarks.some(b => b.baseId == baseId || b.id == baseId);
  }

  if (selectedArticle) {
    const bookmarked = isBookmarked(selectedArticle.id);
    return (
      <>
        <Starfield />
        <div className="app-container">
          <button 
            className="back-btn"
            onClick={() => setSelectedArticle(null)}
          >
            <ArrowLeft size={20} /> Back to Dashboard
          </button>
          
          <article className="article-detail">
            <div className="article-header">
              <div className="source-badge">
                {selectedArticle.icon || getIconForSource(selectedArticle.source)}
                <span>{selectedArticle.source}</span>
              </div>
              <div className="flex-row-center" style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
                <span className="article-date">{selectedArticle.date}</span>
                <button 
                  onClick={(e) => toggleBookmark(selectedArticle, e)}
                  style={{background: 'none', border: 'none', cursor: 'pointer', color: bookmarked ? 'var(--accent-color)' : 'var(--text-secondary)'}}
                  title={bookmarked ? "Remove Bookmark" : "Add Bookmark"}
                >
                  {bookmarked ? <BookmarkCheck size={28} /> : <Bookmark size={28} />}
                </button>
              </div>
            </div>
            
            <h1 className="article-title">{selectedArticle.title}</h1>
            
            <div className="article-content" dangerouslySetInnerHTML={{ __html: selectedArticle.fullContent }}></div>

            <div style={{marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid var(--surface-border)', textAlign: 'center'}}>
              <a href={selectedArticle.link} target="_blank" rel="noreferrer" style={{
                display: 'inline-flex', alignItems: 'center', gap: '0.5rem',
                padding: '1rem 2rem', background: 'var(--accent-color)', color: '#fff',
                textDecoration: 'none', borderRadius: '3rem', fontWeight: 600, fontSize: '1.1rem'
              }}>
                Read Original on {selectedArticle.source} <ExternalLink size={20}/>
              </a>
            </div>
          </article>
        </div>
      </>
    );
  }

  return (
    <>
      <Starfield />
      <div className="app-container">
        <header className="header" style={{ position: 'relative' }}>
          <button 
            onClick={() => setActiveFilter('Bookmarks')}
            style={{ 
              position: 'fixed', 
              top: '1.5rem', 
              right: '1.5rem', 
              zIndex: 100,
              display: 'flex', 
              alignItems: 'center',
              justifyContent: 'center',
              background: activeFilter === 'Bookmarks' ? 'rgba(249, 115, 22, 0.15)' : 'var(--surface-color)', 
              padding: '0.75rem', 
              borderRadius: '50%', 
              border: activeFilter === 'Bookmarks' ? '1px solid var(--accent-color)' : '1px solid var(--surface-border)', 
              color: activeFilter === 'Bookmarks' ? 'var(--accent-color)' : 'var(--text-primary)', 
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.6)'
            }}
            title={`View Bookmarks (${bookmarks.length})`}
          >
            {activeFilter === 'Bookmarks' ? <BookmarkCheck size={22} /> : <Bookmark size={22} />}
          </button>
          <h1><Sparkles size={36} className="inline-block mr-2 text-orange-400" style={{verticalAlign: 'text-bottom'}} /> AI Knowledge Nexus</h1>
          <p>Your premium dashboard for the latest intelligence in Artificial Intelligence</p>
        </header>

        <div className="filters">
          {SOURCES.map(source => (
            <button
              key={source}
              className={`filter-btn ${activeFilter === source ? 'active' : ''}`}
              onClick={() => setActiveFilter(source)}
            >
              {source}
            </button>
          ))}
        </div>

        <div className="grid">
          {filteredData.length === 0 && activeFilter === 'Bookmarks' ? (
            <div style={{gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)'}}>
              <Bookmark size={48} style={{margin: '0 auto 1rem', opacity: 0.5}} />
              <p>You haven't bookmarked any articles yet.</p>
            </div>
          ) : (
            filteredData.map((item, index) => {
              const bookmarked = isBookmarked(item.id);
              const isLastElement = index === filteredData.length - 1;
              
              return (
                <article 
                  key={item.id} 
                  ref={isLastElement ? lastElementRef : null}
                  className="card"
                  style={{ animationDelay: `${(index % 10) * 0.05}s` }}
                >
                  <div className="card-header">
                    <div className="source-icon">
                      {item.icon || getIconForSource(item.source)}
                    </div>
                    <div className="source-info">
                      <span className="source-name">{item.source}</span>
                      <span className="article-date">{item.date} • {item.sourceType}</span>
                    </div>
                    <button 
                      onClick={(e) => toggleBookmark(item, e)}
                      style={{marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: bookmarked ? 'var(--accent-color)' : 'var(--text-secondary)'}}
                      title={bookmarked ? "Remove Bookmark" : "Add Bookmark"}
                    >
                      {bookmarked ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                    </button>
                  </div>
                  
                  <h2 className="card-title">
                    <span className="clickable-title" onClick={() => setSelectedArticle(item)}>
                      {item.title}
                    </span>
                  </h2>
                  
                  <p className="card-excerpt">
                    {item.excerpt}
                  </p>
                  
                  <div className="card-footer">
                    <span className="tag" style={{display: 'none'}}></span>
                    <a 
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="read-more"
                    >
                      Read Full <ArrowRight size={16} />
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </div>
        
        {loading && hasMore && (
          <div className="loader-container">
            <div className="space-loader"></div>
          </div>
        )}
        
        {!hasMore && activeFilter !== 'Bookmarks' && (
          <div style={{textAlign: 'center', padding: '3rem', color: 'var(--text-muted)'}}>
            <p>You've reached the end of the universe. No more articles to load.</p>
          </div>
        )}
      </div>
    </>
  );
}

export default App;
