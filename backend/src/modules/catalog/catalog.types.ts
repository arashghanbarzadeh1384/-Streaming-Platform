export type ListInput = {
  q?: string;
  type?: 'movie' | 'series' | 'all';
  genre?: string;
  category?: string;
  year?: number;
  minRating?: number;
  maxRating?: number;
  sort?: 'popular' | 'rating' | 'newest' | 'title' | 'trending';
  page?: number;
  pageSize?: number;
  status?: 'draft' | 'scheduled' | 'published' | 'archived';
  featured?: boolean;
};
