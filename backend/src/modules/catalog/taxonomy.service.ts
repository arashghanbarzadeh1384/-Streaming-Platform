import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { slugify } from '../../common/utils.js';
import { PrismaService } from '../../database/prisma.service.js';
import { mapCategory, mapGenre } from './catalog.mapper.js';

type GenreInput = { name: string; slug?: string; description: string; artwork?: string; color: string };
type CategoryInput = {
  name: string;
  slug?: string;
  description: string;
  image?: string;
  order: number;
  active: boolean;
  featured: boolean;
};
type CollectionInput = {
  title: string;
  slug?: string;
  description: string;
  image?: string;
  order: number;
  visible: boolean;
  featured: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  titleIds?: string[];
};
type PersonInput = {
  name: string;
  biography: string;
  image?: string;
  birthYear?: number;
  role?: 'actor' | 'director' | 'writer' | 'producer';
  contentIds?: string[];
};

@Injectable()
export class TaxonomyService {
  constructor(private readonly prisma: PrismaService) {}

  async genres() {
    const genres = await this.prisma.genre.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { titles: true } } },
    });
    return genres.map(mapGenre);
  }

  async createGenre(input: GenreInput) {
    const slug = input.slug?.trim() || slugify(input.name);
    if (await this.prisma.genre.findUnique({ where: { slug } })) {
      throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    return mapGenre(await this.prisma.genre.create({ data: { ...input, slug, artwork: input.artwork || null } }));
  }

  async updateGenre(id: string, input: Partial<GenreInput>) {
    const existing = await this.prisma.genre.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'GENRE_NOT_FOUND', message: 'ژانر پیدا نشد.' });
    if (input.slug && input.slug !== existing.slug) {
      const duplicate = await this.prisma.genre.findUnique({ where: { slug: input.slug } });
      if (duplicate) throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    return mapGenre(
      await this.prisma.genre.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.artwork !== undefined ? { artwork: input.artwork || null } : {}),
          ...(input.color !== undefined ? { color: input.color } : {}),
        },
      }),
    );
  }

  async deleteGenre(id: string) {
    const result = await this.prisma.genre.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'GENRE_NOT_FOUND', message: 'ژانر پیدا نشد.' });
    return { deleted: true };
  }

  async categories() {
    const categories = await this.prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { titles: true } } },
    });
    return categories.map(mapCategory);
  }

  async createCategory(input: CategoryInput) {
    const slug = input.slug?.trim() || slugify(input.name);
    if (await this.prisma.category.findUnique({ where: { slug } })) {
      throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    return mapCategory(
      await this.prisma.category.create({ data: { ...input, slug, image: input.image || null } }),
    );
  }

  async updateCategory(id: string, input: Partial<CategoryInput>) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'دسته‌بندی پیدا نشد.' });
    if (input.slug && input.slug !== existing.slug) {
      const duplicate = await this.prisma.category.findUnique({ where: { slug: input.slug } });
      if (duplicate) throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    return mapCategory(
      await this.prisma.category.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.image !== undefined ? { image: input.image || null } : {}),
          ...(input.order !== undefined ? { order: input.order } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
          ...(input.featured !== undefined ? { featured: input.featured } : {}),
        },
      }),
    );
  }

  async deleteCategory(id: string) {
    const result = await this.prisma.category.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'CATEGORY_NOT_FOUND', message: 'دسته‌بندی پیدا نشد.' });
    return { deleted: true };
  }

  async collections() {
    const collections = await this.prisma.collection.findMany({
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      include: { items: { orderBy: { order: 'asc' } } },
    });
    return collections.map((collection) => ({
      id: collection.id,
      title: collection.title,
      slug: collection.slug,
      description: collection.description,
      image: collection.image ?? '',
      titleIds: collection.items.map((item) => item.titleId),
      order: collection.order,
      visible: collection.visible,
      featured: collection.featured,
      startsAt: collection.startsAt?.toISOString() ?? '',
      endsAt: collection.endsAt?.toISOString() ?? '',
      itemCount: collection.items.length,
    }));
  }

  async createCollection(input: CollectionInput) {
    const slug = input.slug?.trim() || slugify(input.title);
    if (await this.prisma.collection.findUnique({ where: { slug } })) {
      throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    const collection = await this.prisma.collection.create({
      data: {
        title: input.title,
        slug,
        description: input.description,
        image: input.image || null,
        order: input.order,
        visible: input.visible,
        featured: input.featured,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        items: input.titleIds?.length
          ? { create: input.titleIds.map((titleId, index) => ({ titleId, order: index })) }
          : undefined,
      },
      include: { items: true },
    });
    return this.collections().then((items) => items.find((item) => item.id === collection.id));
  }

  async updateCollection(id: string, input: Partial<CollectionInput>) {
    const existing = await this.prisma.collection.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'COLLECTION_NOT_FOUND', message: 'مجموعه پیدا نشد.' });
    if (input.slug && input.slug !== existing.slug) {
      const duplicate = await this.prisma.collection.findUnique({ where: { slug: input.slug } });
      if (duplicate) throw new BadRequestException({ code: 'SLUG_IN_USE', message: 'این نامک قبلاً استفاده شده است.' });
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.collection.update({
        where: { id },
        data: {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.slug !== undefined ? { slug: input.slug } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.image !== undefined ? { image: input.image || null } : {}),
          ...(input.order !== undefined ? { order: input.order } : {}),
          ...(input.visible !== undefined ? { visible: input.visible } : {}),
          ...(input.featured !== undefined ? { featured: input.featured } : {}),
          ...(input.startsAt !== undefined
            ? { startsAt: input.startsAt ? new Date(input.startsAt) : null }
            : {}),
          ...(input.endsAt !== undefined ? { endsAt: input.endsAt ? new Date(input.endsAt) : null } : {}),
        },
      });
      if (input.titleIds) {
        await tx.collectionItem.deleteMany({ where: { collectionId: id } });
        if (input.titleIds.length) {
          await tx.collectionItem.createMany({
            data: input.titleIds.map((titleId, index) => ({ collectionId: id, titleId, order: index })),
            skipDuplicates: true,
          });
        }
      }
    });
    return this.collections().then((items) => items.find((item) => item.id === id));
  }

  async deleteCollection(id: string) {
    const result = await this.prisma.collection.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'COLLECTION_NOT_FOUND', message: 'مجموعه پیدا نشد.' });
    return { deleted: true };
  }

  async addCollectionItem(id: string, titleId: string) {
    const collection = await this.prisma.collection.findUnique({ where: { id } });
    if (!collection) throw new NotFoundException({ code: 'COLLECTION_NOT_FOUND', message: 'مجموعه پیدا نشد.' });
    const title = await this.prisma.title.findFirst({ where: { id: titleId, deletedAt: null } });
    if (!title) throw new NotFoundException({ code: 'TITLE_NOT_FOUND', message: 'عنوان پیدا نشد.' });
    const count = await this.prisma.collectionItem.count({ where: { collectionId: id } });
    await this.prisma.collectionItem.upsert({
      where: { collectionId_titleId: { collectionId: id, titleId } },
      create: { collectionId: id, titleId, order: count },
      update: {},
    });
    return { added: true };
  }

  async removeCollectionItem(id: string, titleId: string) {
    await this.prisma.collectionItem.deleteMany({ where: { collectionId: id, titleId } });
    return { removed: true };
  }

  async reorderCollectionItems(id: string, ids: string[]) {
    await this.prisma.$transaction(
      ids.map((titleId, index) =>
        this.prisma.collectionItem.updateMany({
          where: { collectionId: id, titleId },
          data: { order: index },
        }),
      ),
    );
    return { reordered: true };
  }

  async people(query?: string) {
    const people = await this.prisma.person.findMany({
      where: query
        ? { name: { contains: query, mode: 'insensitive' } }
        : undefined,
      orderBy: { name: 'asc' },
      include: {
        credits: { include: { title: { select: { id: true, title: true } } }, orderBy: { order: 'asc' } },
        _count: { select: { credits: true } },
      },
    });
    return people.map((person) => ({
      id: person.id,
      name: person.name,
      role: person.credits[0]?.role.toLowerCase() ?? 'actor',
      biography: person.biography,
      image: person.image ?? '',
      birthYear: person.birthYear ?? 0,
      contentIds: person.credits.map((credit) => credit.titleId),
      contentCount: person._count.credits,
      credits: person.credits.map((credit) => ({
        titleId: credit.titleId,
        title: credit.title.title,
        role: credit.role.toLowerCase(),
      })),
    }));
  }

  private roleEnum(role?: PersonInput['role']) {
    switch (role) {
      case 'director':
        return 'DIRECTOR' as const;
      case 'writer':
        return 'WRITER' as const;
      case 'producer':
        return 'PRODUCER' as const;
      default:
        return 'ACTOR' as const;
    }
  }

  async createPerson(input: PersonInput) {
    const person = await this.prisma.person.create({
      data: {
        name: input.name,
        biography: input.biography,
        image: input.image || null,
        birthYear: input.birthYear,
        credits: input.contentIds?.length
          ? {
              createMany: {
                data: input.contentIds.map((titleId, index) => ({
                  titleId,
                  role: this.roleEnum(input.role),
                  order: index,
                })),
                skipDuplicates: true,
              },
            }
          : undefined,
      },
    });
    return this.people().then((items) => items.find((item) => item.id === person.id));
  }

  async updatePerson(id: string, input: Partial<PersonInput>) {
    const existing = await this.prisma.person.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException({ code: 'PERSON_NOT_FOUND', message: 'شخص پیدا نشد.' });
    await this.prisma.$transaction(async (tx) => {
      await tx.person.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.biography !== undefined ? { biography: input.biography } : {}),
          ...(input.image !== undefined ? { image: input.image || null } : {}),
          ...(input.birthYear !== undefined ? { birthYear: input.birthYear } : {}),
        },
      });
      if (input.contentIds) {
        await tx.titleCredit.deleteMany({ where: { personId: id } });
        if (input.contentIds.length) {
          await tx.titleCredit.createMany({
            data: input.contentIds.map((titleId, index) => ({
              titleId,
              personId: id,
              role: this.roleEnum(input.role),
              order: index,
            })),
            skipDuplicates: true,
          });
        }
      }
    });
    return this.people().then((items) => items.find((item) => item.id === id));
  }

  async deletePerson(id: string) {
    const result = await this.prisma.person.deleteMany({ where: { id } });
    if (!result.count) throw new NotFoundException({ code: 'PERSON_NOT_FOUND', message: 'شخص پیدا نشد.' });
    return { deleted: true };
  }

  async homepageSections() {
    return this.prisma.homepageSection.findMany({
      orderBy: { order: 'asc' },
      include: { items: { orderBy: { order: 'asc' } } },
    });
  }

  async updateHomepageSections(
    sections: Array<{
      key: string;
      label: string;
      order: number;
      visible: boolean;
      startsAt?: string | null;
      endsAt?: string | null;
      titleIds?: string[];
    }>,
  ) {
    await this.prisma.$transaction(async (tx) => {
      for (const section of sections) {
        const saved = await tx.homepageSection.upsert({
          where: { key: section.key },
          create: {
            key: section.key,
            label: section.label,
            order: section.order,
            visible: section.visible,
            startsAt: section.startsAt ? new Date(section.startsAt) : null,
            endsAt: section.endsAt ? new Date(section.endsAt) : null,
          },
          update: {
            label: section.label,
            order: section.order,
            visible: section.visible,
            startsAt: section.startsAt ? new Date(section.startsAt) : null,
            endsAt: section.endsAt ? new Date(section.endsAt) : null,
          },
        });
        if (section.titleIds) {
          await tx.homepageSectionItem.deleteMany({ where: { sectionId: saved.id } });
          if (section.titleIds.length) {
            await tx.homepageSectionItem.createMany({
              data: section.titleIds.map((titleId, index) => ({
                sectionId: saved.id,
                titleId,
                order: index,
              })),
              skipDuplicates: true,
            });
          }
        }
      }
    });
    return this.homepageSections();
  }
}
