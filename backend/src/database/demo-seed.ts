import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as argon2 from 'argon2';
import type { Prisma, PrismaClient } from '../generated/prisma/client.js';

interface SnapshotEpisode {
  id: string;
  number: number;
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  releaseDate: string;
  sourceUrl: string;
}

interface SnapshotSeason {
  id: string;
  number: number;
  title: string;
  year: number;
  episodes: SnapshotEpisode[];
}

interface SnapshotTitle {
  id: string;
  slug: string;
  title: string;
  originalTitle: string;
  type: 'movie' | 'series';
  description: string;
  shortDescription: string;
  poster: string;
  backdrop: string;
  trailerUrl: string;
  releaseDate: string;
  releaseYear: number;
  runtime: number;
  ageRating: string;
  rating: number;
  genres: string[];
  categories: string[];
  cast: string[];
  director: string;
  creators: string[];
  productionCompany: string;
  country: string;
  languages: string[];
  subtitles: string[];
  quality: string;
  status: 'published' | 'draft' | 'scheduled';
  featured: boolean;
  exclusive: boolean;
  trendingScore: number;
  popularity: number;
  views: number;
  watchHours: number;
  createdAt: string;
  seoTitle: string;
  seoDescription: string;
  seasons?: SnapshotSeason[];
}

interface SnapshotGenre {
  id: string;
  name: string;
  slug: string;
  description: string;
  artwork: string;
  color: string;
}

interface SnapshotCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  order: number;
  active: boolean;
  featured: boolean;
}

interface SnapshotCollection {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  titleIds: string[];
  order: number;
  visible: boolean;
  featured: boolean;
  startsAt: string;
  endsAt: string;
}

interface SnapshotPerson {
  id: string;
  name: string;
  role: 'actor' | 'director' | 'writer' | 'producer';
  biography: string;
  image: string;
  birthYear: number;
  contentIds: string[];
}

interface SnapshotProfile {
  id: string;
  name: string;
  avatar: string;
  kids: boolean;
  language: 'fa' | 'en';
  autoplay: boolean;
  quality: string;
  subtitles: boolean;
}

interface SnapshotUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  status: 'active' | 'suspended';
  joinedAt: string;
  profiles: SnapshotProfile[];
  lastActive: string;
}

interface SnapshotPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: 'monthly' | 'yearly';
  quality: string;
  screens: number;
  downloads: boolean;
  features: string[];
  popular: boolean;
  accent: string;
}

interface SnapshotSubscription {
  id: string;
  userId: string;
  planId: string;
  status: 'active' | 'expired' | 'cancelled' | 'trial';
  startedAt: string;
  expiresAt: string;
  autoRenew: boolean;
}

interface SnapshotReview {
  id: string;
  titleId: string;
  userId: string;
  rating: number;
  text: string;
  status: 'pending' | 'approved' | 'rejected' | 'hidden';
  createdAt: string;
}

interface SnapshotNotification {
  id: string;
  title: string;
  description: string;
  audience: 'all' | 'subscribers' | 'new-users' | 'kids';
  status: 'draft' | 'scheduled' | 'sent';
  scheduledAt: string;
  createdAt: string;
}

interface SnapshotSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  defaultLanguage: string;
  defaultTheme: string;
  adminName: string;
  adminEmail: string;
  defaultQuality: string;
  autoplay: boolean;
  subtitles: boolean;
  seoTitle: string;
  seoDescription: string;
  homepageSections: Array<{ id: string; label: string; visible: boolean }>;
  notifications: { email: boolean; push: boolean; product: boolean };
}

interface DemoSnapshot {
  titles: SnapshotTitle[];
  genres: SnapshotGenre[];
  categories: SnapshotCategory[];
  collections: SnapshotCollection[];
  people: SnapshotPerson[];
  users: SnapshotUser[];
  reviews: SnapshotReview[];
  plans: SnapshotPlan[];
  subscriptions: SnapshotSubscription[];
  notifications: SnapshotNotification[];
  settings: SnapshotSettings;
}

export interface SeedOptions {
  adminEmail?: string;
  adminPassword?: string;
  demoPassword?: string;
}

const permissionKeys = [
  'users.read',
  'users.create',
  'users.update',
  'users.delete',
  'titles.read',
  'titles.create',
  'titles.update',
  'titles.delete',
  'titles.publish',
  'series.manage',
  'episodes.manage',
  'categories.manage',
  'genres.manage',
  'collections.manage',
  'subscriptions.read',
  'subscriptions.manage',
  'reviews.moderate',
  'notifications.manage',
  'analytics.read',
  'settings.manage',
  'audit_logs.read',
] as const;

const rolePermissions: Record<string, readonly string[]> = {
  SUPER_ADMIN: permissionKeys,
  ADMIN: permissionKeys,
  CONTENT_MANAGER: [
    'titles.read',
    'titles.create',
    'titles.update',
    'titles.delete',
    'titles.publish',
    'series.manage',
    'episodes.manage',
    'categories.manage',
    'genres.manage',
    'collections.manage',
    'analytics.read',
  ],
  MODERATOR: ['titles.read', 'reviews.moderate', 'analytics.read'],
  SUPPORT: ['users.read', 'subscriptions.read', 'reviews.moderate', 'titles.read'],
  USER: [],
};

const roleDescriptions: Record<string, string> = {
  SUPER_ADMIN: 'دسترسی کامل به تمام بخش‌های پلتفرم',
  ADMIN: 'مدیریت عملیاتی محتوا، کاربران و اشتراک‌ها',
  CONTENT_MANAGER: 'مدیریت کاتالوگ، فصل‌ها و قسمت‌ها',
  MODERATOR: 'بررسی و مدیریت نظرات کاربران',
  SUPPORT: 'پشتیبانی کاربران و اشتراک‌ها',
  USER: 'کاربر عادی پلتفرم',
};

function loadSnapshot(): DemoSnapshot {
  const path = fileURLToPath(new URL('../../prisma/demo-data.json', import.meta.url));
  return JSON.parse(readFileSync(path, 'utf8')) as DemoSnapshot;
}

function personIdFor(name: string): string {
  return `person-${createHash('sha1').update(name).digest('hex').slice(0, 10)}`;
}

function dateOrNull(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function seededNumber(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

async function clearAll(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction([
    prisma.paymentWebhook.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.paymentTransaction.deleteMany(),
    prisma.entitlement.deleteMany(),
    prisma.subscriptionEvent.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.subscriptionPlanFeature.deleteMany(),
    prisma.subscriptionPlan.deleteMany(),
    prisma.userNotification.deleteMany(),
    prisma.notificationDeliveryLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.notificationTemplate.deleteMany(),
    prisma.reviewModerationLog.deleteMany(),
    prisma.reviewReport.deleteMany(),
    prisma.review.deleteMany(),
    prisma.contentReaction.deleteMany(),
    prisma.watchlistItem.deleteMany(),
    prisma.watchlist.deleteMany(),
    prisma.playbackAccessLog.deleteMany(),
    prisma.watchEvent.deleteMany(),
    prisma.playbackSession.deleteMany(),
    prisma.watchProgress.deleteMany(),
    prisma.mediaProcessingJob.deleteMany(),
    prisma.mediaUpload.deleteMany(),
    prisma.mediaRendition.deleteMany(),
    prisma.mediaFile.deleteMany(),
    prisma.mediaAsset.deleteMany(),
    prisma.subtitleTrack.deleteMany(),
    prisma.audioTrack.deleteMany(),
    prisma.contentAvailability.deleteMany(),
    prisma.titleCredit.deleteMany(),
    prisma.homepageSectionItem.deleteMany(),
    prisma.homepageSection.deleteMany(),
    prisma.collectionItem.deleteMany(),
    prisma.collection.deleteMany(),
    prisma.titleCategory.deleteMany(),
    prisma.category.deleteMany(),
    prisma.titleGenre.deleteMany(),
    prisma.genre.deleteMany(),
    prisma.episode.deleteMany(),
    prisma.season.deleteMany(),
    prisma.series.deleteMany(),
    prisma.movie.deleteMany(),
    prisma.titleTranslation.deleteMany(),
    prisma.title.deleteMany(),
    prisma.person.deleteMany(),
    prisma.featureFlag.deleteMany(),
    prisma.systemSetting.deleteMany(),
    prisma.adminActivityLog.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.emailVerificationToken.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.refreshTokenFamily.deleteMany(),
    prisma.userSession.deleteMany(),
    prisma.userCredential.deleteMany(),
    prisma.userRole.deleteMany(),
    prisma.rolePermission.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.role.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

export async function seedDemoData(
  prisma: PrismaClient,
  options: SeedOptions = {},
): Promise<{ reset: boolean; counts: Record<string, number>; adminEmail: string }> {
  const snapshot = loadSnapshot();
  const demoPassword = options.demoPassword ?? process.env.SEED_DEMO_PASSWORD ?? 'Pardeh@1234';
  const adminEmail = (options.adminEmail ?? process.env.ADMIN_BOOTSTRAP_EMAIL ?? 'admin@pardeh.example').toLowerCase();
  const adminPassword =
    options.adminPassword ??
    process.env.ADMIN_BOOTSTRAP_PASSWORD ??
    process.env.SEED_DEMO_PASSWORD ??
    'Pardeh@1234';

  const [demoHash, adminHash] = await Promise.all([
    argon2.hash(demoPassword, { type: argon2.argon2id }),
    argon2.hash(adminPassword, { type: argon2.argon2id }),
  ]);

  for (const key of permissionKeys) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, description: key },
      update: {},
    });
  }
  const permissions = await prisma.permission.findMany();
  const permissionMap = new Map(permissions.map((permission) => [permission.key, permission.id]));

  for (const [name, keys] of Object.entries(rolePermissions)) {
    const role = await prisma.role.upsert({
      where: { name: name as Prisma.RoleCreateInput['name'] },
      create: { name: name as Prisma.RoleCreateInput['name'], description: roleDescriptions[name] },
      update: { description: roleDescriptions[name] },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: keys
        .map((key) => permissionMap.get(key))
        .filter((id): id is string => Boolean(id))
        .map((permissionId) => ({ roleId: role.id, permissionId })),
      skipDuplicates: true,
    });
  }
  const roles = await prisma.role.findMany();
  const roleMap = new Map(roles.map((role) => [role.name, role.id]));

  for (const plan of snapshot.plans) {
    await prisma.subscriptionPlan.upsert({
      where: { id: plan.id },
      create: {
        id: plan.id,
        name: plan.name,
        description: plan.description,
        price: plan.price,
        currency: 'IRR',
        interval: plan.period === 'yearly' ? 'YEARLY' : 'MONTHLY',
        quality: plan.quality,
        screens: plan.screens,
        downloads: plan.downloads,
        popular: plan.popular,
        accent: plan.accent,
        active: true,
      },
      update: {
        name: plan.name,
        description: plan.description,
        price: plan.price,
        interval: plan.period === 'yearly' ? 'YEARLY' : 'MONTHLY',
        quality: plan.quality,
        screens: plan.screens,
        downloads: plan.downloads,
        popular: plan.popular,
        accent: plan.accent,
        active: true,
      },
    });
    await prisma.subscriptionPlanFeature.deleteMany({ where: { planId: plan.id } });
    await prisma.subscriptionPlanFeature.createMany({
      data: plan.features.map((label, order) => ({ planId: plan.id, label, order })),
    });
  }

  for (const genre of snapshot.genres) {
    await prisma.genre.upsert({
      where: { id: genre.id },
      create: genre,
      update: {
        name: genre.name,
        slug: genre.slug,
        description: genre.description,
        artwork: genre.artwork,
        color: genre.color,
      },
    });
  }
  for (const category of snapshot.categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      create: category,
      update: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        image: category.image,
        order: category.order,
        active: category.active,
        featured: category.featured,
      },
    });
  }

  const personMap = new Map<string, string>();
  for (const person of snapshot.people) {
    personMap.set(person.name, person.id);
    await prisma.person.upsert({
      where: { id: person.id },
      create: {
        id: person.id,
        name: person.name,
        biography: person.biography,
        image: person.image,
        birthYear: person.birthYear,
      },
      update: {
        name: person.name,
        biography: person.biography,
        image: person.image,
        birthYear: person.birthYear,
      },
    });
  }
  for (const title of snapshot.titles) {
    for (const name of [...title.cast, title.director, ...title.creators].filter(Boolean)) {
      if (!personMap.has(name)) {
        const id = personIdFor(name);
        personMap.set(name, id);
        await prisma.person.upsert({
          where: { id },
          create: {
            id,
            name,
            biography: `${name} از هنرمندان شناخته‌شده پلتفرم پرده است.`,
            image: `/images/avatars/avatar-${(id.charCodeAt(id.length - 1) % 8) + 1}.svg`,
          },
          update: {},
        });
      }
    }
  }

  for (const title of snapshot.titles) {
    const status = title.status.toUpperCase() as 'PUBLISHED' | 'DRAFT' | 'SCHEDULED';
    const releaseDate = new Date(title.releaseDate);
    const createdAt = new Date(title.createdAt);
    await prisma.title.upsert({
      where: { id: title.id },
      create: {
        id: title.id,
        slug: title.slug,
        type: title.type === 'movie' ? 'MOVIE' : 'SERIES',
        title: title.title,
        originalTitle: title.originalTitle,
        description: title.description,
        shortDescription: title.shortDescription,
        poster: title.poster,
        backdrop: title.backdrop,
        trailerUrl: title.trailerUrl,
        releaseDate,
        releaseYear: title.releaseYear,
        runtime: title.runtime,
        ageRating: title.ageRating,
        rating: title.rating,
        popularity: title.popularity,
        trendingScore: title.trendingScore,
        views: title.views,
        watchHours: title.watchHours,
        productionCompany: title.productionCompany,
        country: title.country,
        language: title.languages[0] ?? 'fa',
        quality: title.quality,
        status,
        featured: title.featured,
        exclusive: title.exclusive,
        seoTitle: title.seoTitle,
        seoDescription: title.seoDescription,
        publishedAt: status === 'PUBLISHED' ? createdAt : null,
        scheduledAt: status === 'SCHEDULED' ? releaseDate : null,
        createdAt,
      },
      update: {
        slug: title.slug,
        type: title.type === 'movie' ? 'MOVIE' : 'SERIES',
        title: title.title,
        originalTitle: title.originalTitle,
        description: title.description,
        shortDescription: title.shortDescription,
        poster: title.poster,
        backdrop: title.backdrop,
        trailerUrl: title.trailerUrl,
        releaseDate,
        releaseYear: title.releaseYear,
        runtime: title.runtime,
        ageRating: title.ageRating,
        rating: title.rating,
        popularity: title.popularity,
        trendingScore: title.trendingScore,
        views: title.views,
        watchHours: title.watchHours,
        productionCompany: title.productionCompany,
        country: title.country,
        language: title.languages[0] ?? 'fa',
        quality: title.quality,
        status,
        featured: title.featured,
        exclusive: title.exclusive,
        seoTitle: title.seoTitle,
        seoDescription: title.seoDescription,
        publishedAt: status === 'PUBLISHED' ? createdAt : null,
        scheduledAt: status === 'SCHEDULED' ? releaseDate : null,
        deletedAt: null,
      },
    });

    await prisma.titleGenre.deleteMany({ where: { titleId: title.id } });
    await prisma.titleGenre.createMany({
      data: title.genres.map((genreId) => ({ titleId: title.id, genreId })),
      skipDuplicates: true,
    });
    await prisma.titleCategory.deleteMany({ where: { titleId: title.id } });
    await prisma.titleCategory.createMany({
      data: title.categories.map((categoryId) => ({ titleId: title.id, categoryId })),
      skipDuplicates: true,
    });

    await prisma.titleCredit.deleteMany({ where: { titleId: title.id } });
    const creditRows = new Map<string, Prisma.TitleCreditCreateManyInput>();
    title.cast.forEach((name, order) => {
      const personId = personMap.get(name);
      if (personId) {
        creditRows.set(`${personId}:ACTOR`, {
          titleId: title.id,
          personId,
          role: 'ACTOR',
          order,
        });
      }
    });
    if (title.director) {
      const personId = personMap.get(title.director);
      if (personId) {
        creditRows.set(`${personId}:DIRECTOR`, {
          titleId: title.id,
          personId,
          role: 'DIRECTOR',
          order: 0,
        });
      }
    }
    title.creators.forEach((name, index) => {
      const personId = personMap.get(name);
      if (personId) {
        const role = index === 0 ? 'WRITER' : 'PRODUCER';
        creditRows.set(`${personId}:${role}`, {
          titleId: title.id,
          personId,
          role,
          order: index,
        });
      }
    });
    await prisma.titleCredit.createMany({ data: [...creditRows.values()], skipDuplicates: true });

    if (title.type === 'movie') {
      await prisma.movie.upsert({
        where: { titleId: title.id },
        create: { titleId: title.id, runtime: title.runtime },
        update: { runtime: title.runtime },
      });
    } else {
      const series = await prisma.series.upsert({
        where: { titleId: title.id },
        create: { titleId: title.id },
        update: {},
      });
      for (const season of title.seasons ?? []) {
        await prisma.season.upsert({
          where: { id: season.id },
          create: {
            id: season.id,
            seriesId: series.id,
            number: season.number,
            title: season.title,
            year: season.year,
          },
          update: { number: season.number, title: season.title, year: season.year },
        });
        for (const episode of season.episodes) {
          await prisma.episode.upsert({
            where: { id: episode.id },
            create: {
              id: episode.id,
              seasonId: season.id,
              number: episode.number,
              title: episode.title,
              description: episode.description,
              duration: episode.duration,
              thumbnail: episode.thumbnail,
              releaseDate: new Date(episode.releaseDate),
              sourceUrl: episode.sourceUrl,
            },
            update: {
              number: episode.number,
              title: episode.title,
              description: episode.description,
              duration: episode.duration,
              thumbnail: episode.thumbnail,
              releaseDate: new Date(episode.releaseDate),
              sourceUrl: episode.sourceUrl,
            },
          });
        }
      }
    }
  }

  for (const person of snapshot.people) {
    const role = person.role.toUpperCase() as 'ACTOR' | 'DIRECTOR' | 'WRITER' | 'PRODUCER';
    for (const titleId of person.contentIds) {
      await prisma.titleCredit.upsert({
        where: {
          titleId_personId_role: { titleId, personId: person.id, role },
        },
        create: { titleId, personId: person.id, role, order: 99 },
        update: {},
      });
    }
  }

  for (const collection of snapshot.collections) {
    await prisma.collection.upsert({
      where: { id: collection.id },
      create: {
        id: collection.id,
        title: collection.title,
        slug: collection.slug,
        description: collection.description,
        image: collection.image,
        order: collection.order,
        visible: collection.visible,
        featured: collection.featured,
        startsAt: dateOrNull(collection.startsAt),
        endsAt: dateOrNull(collection.endsAt),
      },
      update: {
        title: collection.title,
        slug: collection.slug,
        description: collection.description,
        image: collection.image,
        order: collection.order,
        visible: collection.visible,
        featured: collection.featured,
        startsAt: dateOrNull(collection.startsAt),
        endsAt: dateOrNull(collection.endsAt),
      },
    });
    await prisma.collectionItem.deleteMany({ where: { collectionId: collection.id } });
    await prisma.collectionItem.createMany({
      data: collection.titleIds.map((titleId, order) => ({
        collectionId: collection.id,
        titleId,
        order,
      })),
      skipDuplicates: true,
    });
  }

  const sectionTitles: Record<string, string[]> = {
    continue: [],
    trending: [...snapshot.titles].sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 12).map((item) => item.id),
    movies: snapshot.titles.filter((item) => item.type === 'movie').sort((a, b) => b.popularity - a.popularity).slice(0, 12).map((item) => item.id),
    series: snapshot.titles.filter((item) => item.type === 'series').sort((a, b) => b.popularity - a.popularity).slice(0, 10).map((item) => item.id),
    recent: [...snapshot.titles].sort((a, b) => b.releaseYear - a.releaseYear || b.createdAt.localeCompare(a.createdAt)).slice(0, 12).map((item) => item.id),
    recommended: [...snapshot.titles].sort((a, b) => b.rating - a.rating).slice(0, 12).map((item) => item.id),
    exclusive: snapshot.titles.filter((item) => item.exclusive).map((item) => item.id),
    collections: [],
  };
  for (const [order, section] of snapshot.settings.homepageSections.entries()) {
    const saved = await prisma.homepageSection.upsert({
      where: { key: section.id },
      create: { key: section.id, label: section.label, order, visible: section.visible },
      update: { label: section.label, order, visible: section.visible },
    });
    await prisma.homepageSectionItem.deleteMany({ where: { sectionId: saved.id } });
    const titleIds = sectionTitles[section.id] ?? [];
    if (titleIds.length) {
      await prisma.homepageSectionItem.createMany({
        data: titleIds.map((titleId, itemOrder) => ({ sectionId: saved.id, titleId, order: itemOrder })),
        skipDuplicates: true,
      });
    }
  }

  const userRoleId = roleMap.get('USER');
  const adminRoleId = roleMap.get('SUPER_ADMIN');
  const demoUsers: Array<{ id: string; email: string; name: string; avatar: string; status: 'ACTIVE' | 'SUSPENDED'; createdAt: Date; lastActiveAt: Date }> =
    snapshot.users.map((user, index) => ({
      id: user.id,
      email: index === 0 ? 'armin@pardeh.example' : user.email,
      name: user.name,
      avatar: user.avatar,
      status: user.status === 'active' ? 'ACTIVE' : 'SUSPENDED',
      createdAt: new Date(user.joinedAt),
      lastActiveAt: new Date(user.lastActive),
    }));

  for (const user of demoUsers) {
    await prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        status: user.status,
        emailVerifiedAt: user.createdAt,
        createdAt: user.createdAt,
        lastActiveAt: user.lastActiveAt,
      },
      update: {
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        status: user.status,
        lastActiveAt: user.lastActiveAt,
        deletedAt: null,
      },
    });
    await prisma.userCredential.upsert({
      where: { userId: user.id },
      create: { userId: user.id, passwordHash: demoHash, algorithm: 'argon2id' },
      update: { passwordHash: demoHash, algorithm: 'argon2id' },
    });
    if (userRoleId) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: userRoleId } },
        create: { userId: user.id, roleId: userRoleId },
        update: {},
      });
    }
  }

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: 'مدیر پرده',
      avatar: '/images/avatars/avatar-8.svg',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      lastActiveAt: new Date(),
    },
    update: {
      name: 'مدیر پرده',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      lastActiveAt: new Date(),
      deletedAt: null,
    },
  });
  await prisma.userCredential.upsert({
    where: { userId: adminUser.id },
    create: { userId: adminUser.id, passwordHash: adminHash, algorithm: 'argon2id' },
    update: { passwordHash: adminHash, algorithm: 'argon2id' },
  });
  if (adminRoleId) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminUser.id, roleId: adminRoleId } },
      create: { userId: adminUser.id, roleId: adminRoleId },
      update: {},
    });
  }

  const profileIds: string[] = [];
  for (const user of snapshot.users) {
    for (const profile of user.profiles) {
      profileIds.push(profile.id);
      await prisma.profile.upsert({
        where: { id: profile.id },
        create: {
          id: profile.id,
          userId: user.id,
          name: profile.name,
          avatar: profile.avatar,
          isKids: profile.kids,
          language: profile.language,
          autoplay: profile.autoplay,
          quality: profile.quality,
          subtitles: profile.subtitles,
        },
        update: {
          userId: user.id,
          name: profile.name,
          avatar: profile.avatar,
          isKids: profile.kids,
          language: profile.language,
          autoplay: profile.autoplay,
          quality: profile.quality,
          subtitles: profile.subtitles,
        },
      });
      await prisma.profilePreference.upsert({
        where: { profileId: profile.id },
        create: {
          profileId: profile.id,
          autoplay: profile.autoplay,
          preferredQuality: profile.quality,
          subtitlesEnabled: profile.subtitles,
          audioLanguage: profile.language,
          subtitleLanguage: profile.language,
          autoplayNext: profile.autoplay,
        },
        update: {
          autoplay: profile.autoplay,
          preferredQuality: profile.quality,
          subtitlesEnabled: profile.subtitles,
          audioLanguage: profile.language,
          subtitleLanguage: profile.language,
          autoplayNext: profile.autoplay,
        },
      });
      if (profile.kids) {
        await prisma.profileRestriction.upsert({
          where: { profileId: profile.id },
          create: { profileId: profile.id, maxAgeRating: '+7', allowDownloads: false },
          update: { maxAgeRating: '+7', allowDownloads: false },
        });
      }
    }
  }

  const planMap = new Map(snapshot.plans.map((plan) => [plan.id, plan]));
  for (const subscription of snapshot.subscriptions) {
    const plan = planMap.get(subscription.planId);
    if (!plan) continue;
    const status = subscription.status.toUpperCase() as 'ACTIVE' | 'TRIAL' | 'EXPIRED' | 'CANCELLED';
    await prisma.subscription.upsert({
      where: { id: subscription.id },
      create: {
        id: subscription.id,
        userId: subscription.userId,
        planId: subscription.planId,
        status,
        startedAt: new Date(subscription.startedAt),
        expiresAt: new Date(subscription.expiresAt),
        autoRenew: subscription.autoRenew,
        cancelledAt: status === 'CANCELLED' ? new Date(subscription.expiresAt) : null,
      },
      update: {
        planId: subscription.planId,
        status,
        startedAt: new Date(subscription.startedAt),
        expiresAt: new Date(subscription.expiresAt),
        autoRenew: subscription.autoRenew,
      },
    });
    if (status === 'ACTIVE' || status === 'TRIAL') {
      for (const [feature, value] of [
        ['quality', plan.quality],
        ['screens', String(plan.screens)],
        ['downloads', String(plan.downloads)],
      ] as const) {
        await prisma.entitlement.upsert({
          where: { userId_feature: { userId: subscription.userId, feature } },
          create: {
            userId: subscription.userId,
            planId: plan.id,
            feature,
            value,
            startsAt: new Date(subscription.startedAt),
            endsAt: new Date(subscription.expiresAt),
          },
          update: {
            planId: plan.id,
            value,
            startsAt: new Date(subscription.startedAt),
            endsAt: new Date(subscription.expiresAt),
          },
        });
      }
    }
    const succeeded = status === 'ACTIVE' || status === 'TRIAL';
    const transactionId = `demo-pay-${subscription.id}`;
    await prisma.paymentTransaction.upsert({
      where: { id: transactionId },
      create: {
        id: transactionId,
        userId: subscription.userId,
        subscriptionId: subscription.id,
        planId: plan.id,
        provider: 'mock',
        providerTransactionId: `mock_${subscription.id}`,
        amount: plan.price,
        currency: 'IRR',
        status: succeeded ? 'SUCCEEDED' : status === 'CANCELLED' ? 'REFUNDED' : 'FAILED',
        idempotencyKey: `seed_${subscription.id}`,
        createdAt: new Date(subscription.startedAt),
      },
      update: {
        status: succeeded ? 'SUCCEEDED' : status === 'CANCELLED' ? 'REFUNDED' : 'FAILED',
      },
    });
    if (succeeded) {
      await prisma.invoice.upsert({
        where: { id: `demo-invoice-${subscription.id}` },
        create: {
          id: `demo-invoice-${subscription.id}`,
          userId: subscription.userId,
          subscriptionId: subscription.id,
          transactionId,
          number: `PRD-DEMO-${subscription.id.toUpperCase()}`,
          amount: plan.price,
          currency: 'IRR',
          status: 'SUCCEEDED',
          issuedAt: new Date(subscription.startedAt),
          paidAt: new Date(subscription.startedAt),
        },
        update: {},
      });
    }
  }

  for (const review of snapshot.reviews) {
    await prisma.review.upsert({
      where: { id: review.id },
      create: {
        id: review.id,
        titleId: review.titleId,
        userId: review.userId,
        rating: review.rating,
        text: review.text,
        status: review.status.toUpperCase() as 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN',
        createdAt: new Date(review.createdAt),
      },
      update: {
        rating: review.rating,
        text: review.text,
        status: review.status.toUpperCase() as 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN',
        deletedAt: null,
      },
    });
  }

  for (const notification of snapshot.notifications) {
    const status = notification.status.toUpperCase() as 'DRAFT' | 'SCHEDULED' | 'SENT';
    const audience = notification.audience.toUpperCase().replace('-', '_') as 'ALL' | 'SUBSCRIBERS' | 'NEW_USERS' | 'KIDS';
    await prisma.notification.upsert({
      where: { id: notification.id },
      create: {
        id: notification.id,
        title: notification.title,
        description: notification.description,
        audience,
        status,
        scheduledAt: dateOrNull(notification.scheduledAt),
        sentAt: status === 'SENT' ? dateOrNull(notification.scheduledAt) : null,
        createdById: adminUser.id,
        createdAt: new Date(notification.createdAt),
      },
      update: {
        title: notification.title,
        description: notification.description,
        audience,
        status,
        scheduledAt: dateOrNull(notification.scheduledAt),
        sentAt: status === 'SENT' ? dateOrNull(notification.scheduledAt) : null,
      },
    });
  }

  const settingsEntries: Array<[string, string, Prisma.InputJsonValue]> = [
    [
      'brand',
      'brand',
      {
        name: snapshot.settings.brandName,
        tagline: snapshot.settings.tagline,
        supportEmail: snapshot.settings.supportEmail,
      },
    ],
    [
      'seo',
      'seo',
      {
        title: snapshot.settings.seoTitle,
        description: snapshot.settings.seoDescription,
      },
    ],
    [
      'language',
      'localization',
      {
        defaultLanguage: snapshot.settings.defaultLanguage,
        supported: ['fa', 'en'],
        direction: 'rtl',
      },
    ],
    [
      'theme',
      'appearance',
      {
        defaultTheme: snapshot.settings.defaultTheme,
        accent: '#ff6b57',
      },
    ],
    [
      'playback',
      'playback',
      {
        defaultQuality: snapshot.settings.defaultQuality,
        autoplay: snapshot.settings.autoplay,
        subtitles: snapshot.settings.subtitles,
      },
    ],
    ['notifications', 'notifications', snapshot.settings.notifications],
    ['homepage', 'homepage', snapshot.settings.homepageSections],
    [
      'admin',
      'general',
      {
        adminName: snapshot.settings.adminName,
        adminEmail: adminEmail,
      },
    ],
  ];
  for (const [key, group, value] of settingsEntries) {
    await prisma.systemSetting.upsert({
      where: { key },
      create: { key, group, value },
      update: { group, value },
    });
  }
  for (const feature of [
    { key: 'homepage_customization', enabled: true, description: 'مدیریت بخش‌های صفحه اصلی' },
    { key: 'mock_payments', enabled: true, description: 'درگاه پرداخت نمایشی' },
    { key: 'kids_profiles', enabled: true, description: 'پروفایل‌های کودک' },
    { key: 'reviews_moderation', enabled: true, description: 'بازبینی نظرات کاربران' },
    { key: 'media_processing', enabled: true, description: 'پردازش HLS با FFmpeg' },
  ]) {
    await prisma.featureFlag.upsert({
      where: { key: feature.key },
      create: feature,
      update: { enabled: feature.enabled, description: feature.description },
    });
  }

  const primaryProfileId = snapshot.users[0]?.profiles[0]?.id ?? profileIds[0];
  if (primaryProfileId) {
    const watchlist = await prisma.watchlist.upsert({
      where: { profileId: primaryProfileId },
      create: { profileId: primaryProfileId },
      update: {},
    });
    await prisma.watchlistItem.createMany({
      data: ['t-03', 't-21', 't-13', 't-24', 't-11', 't-16'].map((titleId) => ({
        watchlistId: watchlist.id,
        titleId,
      })),
      skipDuplicates: true,
    });
  }

  const initialProgress = [
    { titleId: 't-24', episodeId: 't-24-s1-e2', progressSeconds: 940, durationSeconds: 3000 },
    { titleId: 't-01', progressSeconds: 2840, durationSeconds: 7440 },
    { titleId: 't-21', episodeId: 't-21-s1-e3', progressSeconds: 1120, durationSeconds: 3120 },
    { titleId: 't-19', progressSeconds: 1500, durationSeconds: 7380 },
    { titleId: 't-22', episodeId: 't-22-s1-e1', progressSeconds: 1850, durationSeconds: 2880 },
    { titleId: 't-05', progressSeconds: 4100, durationSeconds: 8460 },
  ];
  if (primaryProfileId) {
    for (const progress of initialProgress) {
      await prisma.watchProgress.upsert({
        where: { progressKey: `${primaryProfileId}:${progress.titleId}:${progress.episodeId ?? 'title'}` },
        create: {
          progressKey: `${primaryProfileId}:${progress.titleId}:${progress.episodeId ?? 'title'}`,
          profileId: primaryProfileId,
          titleId: progress.titleId,
          episodeId: progress.episodeId ?? null,
          positionSeconds: progress.progressSeconds,
          durationSeconds: progress.durationSeconds,
          completed: false,
          lastWatchedAt: new Date(Date.now() - 3600000),
        },
        update: {
          positionSeconds: progress.progressSeconds,
          durationSeconds: progress.durationSeconds,
          lastWatchedAt: new Date(Date.now() - 3600000),
        },
      });
    }
  }

  const episodePool = snapshot.titles.flatMap((title) =>
    (title.seasons ?? []).flatMap((season) =>
      season.episodes.map((episode) => ({ titleId: title.id, episodeId: episode.id, duration: episode.duration })),
    ),
  );
  const profilePool = profileIds.slice(0, 8);
  for (let index = 0; index < 24; index += 1) {
    const title = snapshot.titles[index % snapshot.titles.length];
    const episode = episodePool[index % Math.max(1, episodePool.length)];
    const startedAt = new Date(Date.now() - (index + 1) * 86400000 - index * 900000);
    await prisma.playbackSession.upsert({
      where: { id: `demo-session-${index + 1}` },
      create: {
        id: `demo-session-${index + 1}`,
        userId: snapshot.users[index % snapshot.users.length].id,
        profileId: profilePool[index % profilePool.length],
        titleId: title.id,
        episodeId: episode?.titleId === title.id ? episode.episodeId : null,
        deviceId: index % 3 === 0 ? 'tv-living-room' : index % 3 === 1 ? 'mobile-web' : 'desktop',
        quality: index % 2 === 0 ? '1080p' : '720p',
        status: 'ENDED',
        startedAt,
        endedAt: new Date(startedAt.getTime() + 2400000),
        lastHeartbeatAt: new Date(startedAt.getTime() + 2300000),
      },
      update: {},
    });
  }

  for (let index = 0; index < 210; index += 1) {
    const title = snapshot.titles[index % snapshot.titles.length];
    const episode = episodePool[index % Math.max(1, episodePool.length)];
    const occurredAt = new Date(Date.now() - Math.floor(seededNumber(index + 11) * 29) * 86400000 - index * 60000);
    const durationSeconds = 480 + Math.floor(seededNumber(index + 71) * 2200);
    await prisma.watchEvent.upsert({
      where: { id: `demo-event-${index + 1}` },
      create: {
        id: `demo-event-${index + 1}`,
        profileId: profilePool[index % profilePool.length],
        titleId: title.id,
        episodeId: episode?.titleId === title.id ? episode.episodeId : null,
        playbackSessionId: index < 24 ? `demo-session-${index + 1}` : null,
        eventType: index % 7 === 0 ? 'completed' : 'heartbeat',
        positionSeconds: durationSeconds,
        durationSeconds,
        device: index % 3 === 0 ? 'tv' : index % 3 === 1 ? 'mobile' : 'web',
        occurredAt,
      },
      update: {},
    });
  }

  for (let index = 0; index < 6; index += 1) {
    const title = snapshot.titles[index];
    await prisma.mediaUpload.upsert({
      where: { id: `demo-upload-${index + 1}` },
      create: {
        id: `demo-upload-${index + 1}`,
        userId: adminUser.id,
        titleId: title.id,
        type: index % 2 === 0 ? 'POSTER' : 'BACKDROP',
        originalName: `${title.slug}-${index % 2 === 0 ? 'poster' : 'backdrop'}.webp`,
        mimeType: 'image/webp',
        sizeBytes: 240000 + index * 18000,
        status: 'COMPLETED',
        storageKey: `titles/${title.id}/${index % 2 === 0 ? 'poster' : 'backdrop'}-${index + 1}.webp`,
        createdAt: new Date(Date.now() - (index + 1) * 7200000),
      },
      update: {},
    });
  }

  await prisma.adminActivityLog.deleteMany();
  await prisma.adminActivityLog.createMany({
    data: [
      { adminId: adminUser.id, action: 'publish_title', entityType: 'title', entityId: 't-01', metadata: { title: 'تهران، نیمه‌شب' } },
      { adminId: adminUser.id, action: 'moderate_review', entityType: 'review', entityId: 'rev-3', metadata: { status: 'approved' } },
      { adminId: adminUser.id, action: 'update_collection', entityType: 'collection', entityId: snapshot.collections[0]?.id ?? null },
      { adminId: adminUser.id, action: 'update_settings', entityType: 'settings', metadata: { section: 'homepage' } },
    ],
  });
  await prisma.auditLog.deleteMany();
  await prisma.auditLog.createMany({
    data: [
      { userId: adminUser.id, action: 'POST /api/v1/admin/titles', entityType: 'titles', entityId: 't-01', after: { status: 'completed' } },
      { userId: adminUser.id, action: 'PATCH /api/v1/admin/reviews/rev-3', entityType: 'reviews', entityId: 'rev-3', after: { status: 'completed' } },
      { userId: adminUser.id, action: 'PUT /api/v1/admin/homepage', entityType: 'homepage', after: { status: 'completed' } },
    ],
  });

  return {
    reset: false,
    adminEmail,
    counts: {
      titles: snapshot.titles.length,
      movies: snapshot.titles.filter((item) => item.type === 'movie').length,
      series: snapshot.titles.filter((item) => item.type === 'series').length,
      episodes: snapshot.titles.reduce(
        (total, item) => total + (item.seasons ?? []).reduce((sum, season) => sum + season.episodes.length, 0),
        0,
      ),
      genres: snapshot.genres.length,
      categories: snapshot.categories.length,
      collections: snapshot.collections.length,
      people: personMap.size,
      users: snapshot.users.length + 1,
      reviews: snapshot.reviews.length,
      plans: snapshot.plans.length,
    },
  };
}

export async function resetAndSeedDemoData(
  prisma: PrismaClient,
  options: SeedOptions = {},
): Promise<{ reset: boolean; counts: Record<string, number>; adminEmail: string }> {
  await clearAll(prisma);
  const result = await seedDemoData(prisma, options);
  return { ...result, reset: true };
}
