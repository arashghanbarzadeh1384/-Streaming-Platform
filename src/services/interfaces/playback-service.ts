/** A subtitle track advertised by the playback API. `src` is present only when a real WebVTT file is available. */
export interface PlaybackSubtitleTrack {
  language: string;
  label: string;
  default: boolean;
  /** Absolute or relative URL of the WebVTT file, when the backend exposes one. */
  src?: string | null;
}

export interface PlaybackAudioTrack {
  language: string;
  label: string;
  default: boolean;
}

export interface PlaybackPlan {
  id: string;
  quality: string;
  screens: number;
}

export interface PlaybackEpisodeInfo {
  id: string;
  number: number;
  title: string;
  duration: number;
  thumbnail: string;
}

/**
 * Contract of `POST /playback/start` (movie) and `POST /playback/start` with
 * `episodeId` (series episode). Mirrors `PlaybackService.start` on the backend.
 */
export interface PlaybackSession {
  sessionId: string;
  titleId: string;
  episodeId: string | null;
  episode: PlaybackEpisodeInfo | null;
  /** Real playable URL (signed object storage URL or a stored demo asset). `null` means no source is configured. */
  playbackUrl: string | null;
  /** True when the backend served a demo/fallback asset rather than a processed media asset. */
  isDemoAsset: boolean;
  drm: null;
  /** Only qualities that truly exist for this asset. A single `"auto"` entry means quality switching is unavailable. */
  qualities: string[];
  subtitles: PlaybackSubtitleTrack[];
  audioTracks: PlaybackAudioTrack[];
  expiresIn: number;
  plan: PlaybackPlan;
}

export interface StartPlaybackInput {
  profileId: string;
  titleId?: string;
  episodeId?: string;
  deviceId?: string;
}

export interface PlaybackProgressInput {
  positionSeconds: number;
  durationSeconds: number;
  device?: string;
}

export interface PlaybackProgressResult {
  titleId: string;
  episodeId?: string;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

/** Server-side stored watch progress (source of truth for continue-watching). */
export interface WatchProgressEntry {
  titleId: string;
  episodeId?: string;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAt: string;
}

export interface PlaybackService {
  start(input: StartPlaybackInput): Promise<PlaybackSession>;
  progress(sessionId: string, input: PlaybackProgressInput): Promise<PlaybackProgressResult>;
  end(sessionId: string): Promise<{ ended: boolean }>;
}

export interface WatchProgressService {
  list(profileId: string): Promise<WatchProgressEntry[]>;
  remove(profileId: string, titleId: string): Promise<{ removed: boolean }>;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  roles: string[];
  profiles: BackendProfile[];
}

/** Profile payload as returned by the backend (`GET /auth/me`, `/profiles`). */
export interface BackendProfile {
  id: string;
  name: string;
  avatar: string;
  kids: boolean;
  language: string;
  autoplay: boolean;
  quality: string;
  subtitles: boolean;
}

export interface AuthService {
  login(input: { email: string; password: string; rememberMe?: boolean }): Promise<AuthUser>;
  me(): Promise<AuthUser>;
  logout(): Promise<{ loggedOut: boolean }>;
}
