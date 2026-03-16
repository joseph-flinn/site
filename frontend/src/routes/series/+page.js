import { getSeries } from '$lib/series.js';

export const load = async () => {
  return {
    series: await getSeries()
  };
}
