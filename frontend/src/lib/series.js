import { getPosts } from '$lib/posts.js';

export async function getSeries() {
  const posts = await getPosts();
  
  const seriesMap = {};
  
  for (const post of posts) {
    if (post.series) {
      if (!seriesMap[post.series]) {
        seriesMap[post.series] = [];
      }
      seriesMap[post.series].push(post);
    }
  }
  
  for (const series in seriesMap) {
    seriesMap[series].sort((a, b) => new Date(b.published) - new Date(a.published));
  }
  
  return seriesMap;
}
