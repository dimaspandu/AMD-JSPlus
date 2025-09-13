import articles from "../models/articles.js";

// RPC layer for fetching articles
export function getArticles() {
  return articles;
}