import { Controller, Get, Param, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Can } from '@nestjs/authorization';
import { Public } from '../../common/decorators.js';
import { ZodValidationPipe } from '../../common/zod-validation.pipe.js';
import {
  tmdbEpisodeParamsSchema,
  tmdbGenresSchema,
  tmdbIdParamsSchema,
  tmdbPageSchema,
  tmdbSearchSchema,
  tmdbSeasonParamsSchema,
  tmdbTrendingSchema,
} from './tmdb.schemas.js';
import { TmdbService } from './tmdb.service.js';

@Public()
@Can.Anyone()
@Throttle({ default: { limit: 60, ttl: 60_000 } })
@Controller('tmdb')
export class TmdbController {
  constructor(private readonly tmdb: TmdbService) {}

  @Get('movies/popular')
  popularMovies(@Query(new ZodValidationPipe(tmdbPageSchema)) query: { page: number }) {
    return this.tmdb.popularMovies(query);
  }

  @Get('tv/popular')
  popularTv(@Query(new ZodValidationPipe(tmdbPageSchema)) query: { page: number }) {
    return this.tmdb.popularTv(query);
  }

  @Get('trending')
  trending(
    @Query(new ZodValidationPipe(tmdbTrendingSchema))
    query: { window: 'day' | 'week'; mediaType: 'all' | 'movie' | 'tv'; page: number },
  ) {
    return this.tmdb.trending(query);
  }

  @Get('genres')
  genres(@Query(new ZodValidationPipe(tmdbGenresSchema)) query: { mediaType: 'movie' | 'tv' | 'series' }) {
    return this.tmdb.genres(query.mediaType);
  }

  @Get('search')
  search(
    @Query(new ZodValidationPipe(tmdbSearchSchema))
    query: { q: string; type: 'movie' | 'series' | 'multi'; page: number },
  ) {
    return this.tmdb.search(query);
  }

  @Get('movies/:id')
  movieDetails(@Param(new ZodValidationPipe(tmdbIdParamsSchema)) params: { id: number }) {
    return this.tmdb.movieDetails(params.id);
  }

  @Get('tv/:id')
  tvDetails(@Param(new ZodValidationPipe(tmdbIdParamsSchema)) params: { id: number }) {
    return this.tmdb.tvDetails(params.id);
  }

  @Get('tv/:id/seasons/:seasonNumber')
  seasonDetails(
    @Param(new ZodValidationPipe(tmdbSeasonParamsSchema)) params: { id: number; seasonNumber: number },
  ) {
    return this.tmdb.seasonDetails(params.id, params.seasonNumber);
  }

  @Get('tv/:id/seasons/:seasonNumber/episodes/:episodeNumber')
  episodeDetails(
    @Param(new ZodValidationPipe(tmdbEpisodeParamsSchema))
    params: { id: number; seasonNumber: number; episodeNumber: number },
  ) {
    return this.tmdb.episodeDetails(params.id, params.seasonNumber, params.episodeNumber);
  }
}
