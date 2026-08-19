import { Brain, Search, GraduationCap, Headphones, Activity, Zap } from 'lucide-react';

const sourcesInfo = {
  'The Neuron': { type: 'Newsletter', icon: <Zap className="source-neuron" size={24} />, tag: 'Newsletter' },
  'Google DeepMind': { type: 'Blog', icon: <Brain className="source-deepmind" size={24} />, tag: 'Research' },
  'The Keyword': { type: 'Blog', icon: <Search className="source-keyword" size={24} />, tag: 'Product' },
  'Official Google': { type: 'LinkedIn', icon: <Activity className="source-linkedin" size={24} />, tag: 'Social' },
  'Stanford HAI': { type: 'Institute', icon: <GraduationCap className="source-stanford" size={24} />, tag: 'Report' },
  'Hard Fork': { type: 'Podcast', icon: <Headphones className="source-hardfork" size={24} />, tag: 'Audio' }
};

const topics = [
  "New AI reasoning models unveiled",
  "The shift towards edge AI computing",
  "AI breakthrough in protein folding",
  "Next-generation AI voice synthesis",
  "AI ethics and global regulatory updates",
  "Cost optimization for large AI models",
  "Multimodal AI agents enter the physical world",
  "Advancements in quantum machine learning",
  "The impact of AI on knowledge work",
  "AI hardware acceleration limits and beyond"
];

const paragraphs = [
  "The pace of AI development continues to accelerate, bringing capabilities that seemed years away into the present. Experts note that efficient architectures are driving much of this recent surge.",
  "Cost and compute constraints have historically been the biggest bottlenecks. However, novel approaches in sparsification and model distillation are changing the paradigm.",
  "Regulators around the globe are closely monitoring these advancements, attempting to balance innovation with necessary safety guardrails. Industry leaders are increasingly involved in these discussions.",
  "We're seeing a massive transition from passive tools to active, agentic systems that can plan and execute complex tasks across multiple applications.",
  "Ultimately, the goal remains to augment human capabilities. By automating repetitive cognitive tasks, these systems free up time for creative and strategic thinking."
];

let allData = [];
let idCounter = 1;

Object.entries(sourcesInfo).forEach(([sourceName, info]) => {
  for (let i = 1; i <= 20; i++) {
    const topic = topics[(i - 1 + idCounter) % topics.length];
    
    allData.push({
      id: idCounter++,
      source: sourceName,
      sourceType: info.type,
      title: topic,
      excerpt: `Dive into our latest analysis on ${topic.toLowerCase()}. We cover what this means for the industry and how you can prepare for the changes ahead.`,
      fullContent: `Welcome to today's update on "${topic}".\n\n${paragraphs[(i) % paragraphs.length]}\n\n${paragraphs[(i+1) % paragraphs.length]}\n\n${paragraphs[(i+2) % paragraphs.length]}\n\nStay connected for more updates from ${sourceName} as this story develops.`,
      date: `${i} day${i > 1 ? 's' : ''} ago`,
      icon: info.icon,
      tag: info.tag
    });
  }
});

// Simulated API function with pagination and infinite procedural generation
export const fetchArticles = async (filter, page, limit = 9) => {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  const results = [];
  const startIndex = (page - 1) * limit;
  const sourceKeys = Object.keys(sourcesInfo);
  
  for(let i = 0; i < limit; i++) {
    const absoluteIndex = startIndex + i;
    
    let sourceKey;
    if (filter === 'All') {
      // Pseudo-random source selection based on index
      sourceKey = sourceKeys[(absoluteIndex * 7 + page) % sourceKeys.length]; 
    } else {
      sourceKey = filter;
    }
    
    const info = sourcesInfo[sourceKey];
    const topic = topics[(absoluteIndex * 13 + page) % topics.length];
    
    results.push({
      id: `gen-${filter}-${absoluteIndex}`,
      source: sourceKey,
      sourceType: info.type,
      title: `${topic} (Vol. ${absoluteIndex + 1})`,
      excerpt: `Dive into our latest analysis on ${topic.toLowerCase()}. We cover what this means for the industry and how you can prepare for the changes ahead.`,
      fullContent: `Welcome to volume ${absoluteIndex + 1} of our coverage on "${topic}".\n\n${paragraphs[(absoluteIndex) % paragraphs.length]}\n\n${paragraphs[(absoluteIndex+1) % paragraphs.length]}\n\n${paragraphs[(absoluteIndex+2) % paragraphs.length]}\n\nStay connected for more updates from ${sourceKey} as this story develops.`,
      date: `${absoluteIndex + 1} day${absoluteIndex + 1 > 1 ? 's' : ''} ago`,
      icon: info.icon,
      tag: info.tag
    });
  }
  
  return results;
};
