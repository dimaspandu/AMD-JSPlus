// Article dataset
define("&/articles.model", [
  {
    id: 1,
    slug: 'ai-introduction',
    title: 'Introduction to Artificial Intelligence',
    content:
      'Artificial Intelligence (AI) is a field of computer science that focuses on building smart machines capable of performing tasks that normally require human intelligence.',
    featuredImage: 'https://picsum.photos/seed/ai1/400/250',
  },
  {
    id: 2,
    slug: 'machine-learning-basics',
    title: 'Machine Learning Basics',
    content:
      'Machine learning is a subset of AI that allows computers to learn from data and improve their performance without explicit programming.',
    featuredImage: 'https://picsum.photos/seed/ai2/400/250',
  },
  {
    id: 3,
    slug: 'deep-learning-explained',
    title: 'Deep Learning Explained',
    content:
      'Deep learning uses neural networks with many layers to process complex patterns and achieve state-of-the-art performance in vision, speech, and text tasks.',
    featuredImage: 'https://picsum.photos/seed/ai3/400/250',
  },
  {
    id: 4,
    slug: 'nlp-overview',
    title: 'Natural Language Processing Overview',
    content:
      'Natural Language Processing (NLP) is the branch of AI that enables machines to understand, interpret, and generate human language.',
    featuredImage: 'https://picsum.photos/seed/ai4/400/250',
  },
  {
    id: 5,
    slug: 'computer-vision-fundamentals',
    title: 'Computer Vision Fundamentals',
    content:
      'Computer vision allows machines to analyze and understand images and videos, enabling applications like facial recognition and autonomous driving.',
    featuredImage: 'https://picsum.photos/seed/ai5/400/250',
  },
  {
    id: 6,
    slug: 'ai-in-healthcare',
    title: 'AI in Healthcare',
    content:
      'AI is transforming healthcare by enabling faster diagnosis, personalized treatment, and advanced medical research.',
    featuredImage: 'https://picsum.photos/seed/ai6/400/250',
  },
  {
    id: 7,
    slug: 'ai-ethics',
    title: 'The Importance of AI Ethics',
    content:
      'As AI becomes more powerful, ethical considerations like bias, fairness, and transparency are crucial to ensure its responsible use.',
    featuredImage: 'https://picsum.photos/seed/ai7/400/250',
  },
  {
    id: 8,
    slug: 'ai-in-business',
    title: 'AI in Business and Industry',
    content:
      'From predictive analytics to automation, AI is helping businesses optimize processes, reduce costs, and innovate faster.',
    featuredImage: 'https://picsum.photos/seed/ai8/400/250',
  },
  {
    id: 9,
    slug: 'future-of-ai',
    title: 'The Future of AI',
    content:
      'The future of AI includes advancements in general intelligence, creative collaboration with humans, and new applications we cannot yet imagine.',
    featuredImage: 'https://picsum.photos/seed/ai9/400/250',
  },
  {
    id: 10,
    slug: 'ai-for-everyday-life',
    title: 'AI for Everyday Life',
    content:
      'AI already impacts our daily lives through virtual assistants, recommendation systems, and smart home devices.',
    featuredImage: 'https://picsum.photos/seed/ai10/400/250',
  },
]);

// RPC layer for fetching articles
define("&/rpc.resources", function(require, exports) {
  const articles = require("&/articles.model");

  exports.getArticles = function() {
    return articles;
  }
});
