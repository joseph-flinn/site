import { getSeries } from '$lib/series.js';

export async function load({ params }) {
  const seriesMap = await getSeries();
  
  const seriesSlug = params.series;
  const seriesName = Object.keys(seriesMap).find(
    key => key.toLowerCase().replace(/\s+/g, '-') === seriesSlug
  );
  
  if (!seriesName) {
    console.error('Series not found:', seriesSlug);
    throw new Error(`Series not found: ${seriesSlug}`);
  }
  
  return {
    posts: seriesMap[seriesName],
    series: seriesName
  };
}

export async function entries() {
  const seriesMap = await getSeries();
  const entries = [];
  
  for (const seriesName in seriesMap) {
    const slug = seriesName.toLowerCase().replace(/\s+/g, '-');
    entries.push({ series: slug });
  }
  
  return entries;
}
