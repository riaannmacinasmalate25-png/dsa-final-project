import cycloneImage from '../../assets/dashboard/news-cyclone.jpg';
import volcanicImage from '../../assets/dashboard/news-volcanic.jpg';
import weatherPhoto from '../../assets/dashboard/weather-photo.jpg';
import { NEWS_SLIDES } from '../../data/dashboard';
import { useNewsSlides, type NewsAdvisory } from '../../services/news';
import type { NewsSlide } from '../../types/dashboard';

/** Category line and photo per scraped category; anything else uses the weather photo and its source name. */
const LOOK: Record<string, { category: string; image: string }> = {
  WEATHER: { category: 'Weather update', image: weatherPhoto },
  VOLCANO: { category: 'Volcanic activity', image: volcanicImage },
  ADVISORY: { category: 'Philippine tropical cyclones', image: cycloneImage },
};

function toSlide(item: NewsAdvisory): NewsSlide {
  const known = LOOK[item.category.toUpperCase()];
  const look = known ?? { category: item.source, image: weatherPhoto };
  return {
    id: item.id,
    category: look.category,
    // The scraped summary is the news itself; the title ("Daily Weather") only names the bulletin.
    headline: item.summary?.trim() || item.title,
    // An unknown category already shows the source as its category line.
    source: known ? item.source : undefined,
    url: item.url,
    image: look.image,
  };
}

/** Dashboard news slides from the scraper (GET /api/news), after the weather slide; the built-in slides until then. */
export function useDashboardNews(): readonly NewsSlide[] {
  return useNewsSlides(toSlide, NEWS_SLIDES);
}
