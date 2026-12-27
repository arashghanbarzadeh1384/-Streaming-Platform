import type { Prisma } from '../../generated/prisma/client.js';

export const titleInclude = {
  genres: { include: { genre: true } },
  categories: { include: { category: true } },
  credits: { include: { person: true }, orderBy: { order: 'asc' } },
  subtitles: true,
  audioTracks: true,
  movie: true,
  series: {
    include: {
      seasons: {
        orderBy: { number: 'asc' },
        include: { episodes: { orderBy: { number: 'asc' } } },
      },
    },
  },
  reviews: {
    where: { status: 'APPROVED', deletedAt: null },
    include: { user: { select: { id: true, name: true, avatar: true } } },
    orderBy: { createdAt: 'desc' },
    take: 12,
  },
} satisfies Prisma.TitleInclude;

export type TitleWithRelations = Prisma.TitleGetPayload<{ include: typeof titleInclude }>;

export function mapTitle(title: TitleWithRelations, includeAdminFields = false) {
  const movie = title.movie;
  const series = title.series;
  const cast = title.credits.filter((credit) => credit.role === 'ACTOR').map((credit) => credit.person.name);
  const directors = title.credits.filter((credit) => credit.role === 'DIRECTOR').map((credit) => credit.person.name);
  const creators = title.credits
    .filter((credit) => credit.role === 'WRITER' || credit.role === 'PRODUCER')
    .map((credit) => credit.person.name);
  const subtitles = title.subtitles.length
    ? [...new Set(title.subtitles.map((track) => track.label))]
    : ['فارسی'];
  const languages = [...new Set([title.language, ...title.audioTracks.map((track) => track.label)])];
  const seasons = series?.seasons.map((season) => ({
    id: season.id,
    number: season.number,
    title: season.title,
    year: season.year,
    episodes: season.episodes.map((episode) => ({
      id: episode.id,
      number: episode.number,
      title: episode.title,
      description: episode.description,
      duration: episode.duration,
      thumbnail: episode.thumbnail,
      releaseDate: episode.releaseDate.toISOString(),
      sourceUrl: episode.sourceUrl ?? '',
    })),
  }));

  const base = {
    id: title.id,
    slug: title.slug,
    title: title.title,
    originalTitle: title.originalTitle,
    type: title.type === 'MOVIE' ? ('movie' as const) : ('series' as const),
    description: title.description,
    shortDescription: title.shortDescription,
    poster: title.poster,
    backdrop: title.backdrop,
    trailerUrl: title.trailerUrl ?? '',
    releaseDate: title.releaseDate.toISOString(),
    releaseYear: title.releaseYear,
    runtime: movie?.runtime ?? title.runtime,
    ageRating: title.ageRating,
    rating: title.rating,
    genres: title.genres.map((item) => item.genre.id),
    categories: title.categories.map((item) => item.category.id),
    cast,
    director: directors[0] ?? '',
    creators,
    productionCompany: title.productionCompany ?? '',
    country: title.country ?? '',
    languages,
    subtitles,
    quality: title.quality,
    status: title.status.toLowerCase(),
    featured: title.featured,
    exclusive: title.exclusive,
    trendingScore: title.trendingScore,
    popularity: title.popularity,
    views: title.views,
    watchHours: title.watchHours,
    createdAt: title.createdAt.toISOString(),
    seoTitle: title.seoTitle ?? '',
    seoDescription: title.seoDescription ?? '',
    seasons,
    reviews: title.reviews.map((review) => ({
      id: review.id,
      titleId: review.titleId,
      userId: review.userId,
      userName: review.user.name,
      userAvatar: review.user.avatar,
      rating: review.rating,
      text: review.text,
      status: review.status.toLowerCase(),
      createdAt: review.createdAt.toISOString(),
    })),
  };

  if (!includeAdminFields) return base;
  return {
    ...base,
    publishedAt: title.publishedAt?.toISOString() ?? null,
    scheduledAt: title.scheduledAt?.toISOString() ?? null,
    updatedAt: title.updatedAt.toISOString(),
    deletedAt: title.deletedAt?.toISOString() ?? null,
    movie: movie ? { id: movie.id, runtime: movie.runtime } : null,
    series: series ? { id: series.id, seasonCount: seasons?.length ?? 0 } : null,
  };
}

export function mapGenre(genre: {
  id: string;
  name: string;
  slug: string;
  description: string;
  artwork: string | null;
  color: string;
  _count?: { titles: number };
}) {
  return {
    id: genre.id,
    name: genre.name,
    slug: genre.slug,
    description: genre.description,
    artwork: genre.artwork ?? '',
    color: genre.color,
    ...(genre._count ? { contentCount: genre._count.titles } : {}),
  };
}

export function mapCategory(category: {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  order: number;
  active: boolean;
  featured: boolean;
  _count?: { titles: number };
}) {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image ?? '',
    order: category.order,
    active: category.active,
    featured: category.featured,
    ...(category._count ? { contentCount: category._count.titles } : {}),
  };
}
