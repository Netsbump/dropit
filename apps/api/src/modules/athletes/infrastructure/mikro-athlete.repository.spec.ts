import { describe, expect, it, vi } from 'vitest';
import { ids } from '../test/fixtures';
import { MikroAthleteRepository } from './mikro-athlete.repository';

type QueryBuilderDouble = {
  select: ReturnType<typeof vi.fn>;
  where: ReturnType<typeof vi.fn>;
  leftJoin: ReturnType<typeof vi.fn>;
  addSelect: ReturnType<typeof vi.fn>;
  orderBy: ReturnType<typeof vi.fn>;
  limit: ReturnType<typeof vi.fn>;
  offset: ReturnType<typeof vi.fn>;
  andWhere: ReturnType<typeof vi.fn>;
  execute: ReturnType<typeof vi.fn>;
  as: ReturnType<typeof vi.fn>;
};

const createQueryBuilderDouble = (rows: unknown[] = []): QueryBuilderDouble => {
  const builder = {} as QueryBuilderDouble;
  builder.select = vi.fn().mockReturnValue(builder);
  builder.where = vi.fn().mockReturnValue(builder);
  builder.leftJoin = vi.fn().mockReturnValue(builder);
  builder.addSelect = vi.fn().mockReturnValue(builder);
  builder.orderBy = vi.fn().mockReturnValue(builder);
  builder.limit = vi.fn().mockReturnValue(builder);
  builder.offset = vi.fn().mockReturnValue(builder);
  builder.andWhere = vi.fn().mockReturnValue(builder);
  builder.execute = vi.fn().mockResolvedValue(rows);
  builder.as = vi.fn().mockReturnValue('subquery');
  return builder;
};

const createRepositoryDouble = (rows: unknown[] = []) => {
  const outerQueryBuilder = createQueryBuilderDouble(rows);
  const builders: QueryBuilderDouble[] = [outerQueryBuilder];
  const createQueryBuilder = vi.fn(() => {
    if (createQueryBuilder.mock.calls.length === 1) {
      return outerQueryBuilder;
    }

    const builder = createQueryBuilderDouble(rows);
    builders.push(builder);
    return builder;
  });
  const em = {
    createQueryBuilder,
    count: vi.fn(),
  };
  const repository = Object.create(
    MikroAthleteRepository.prototype
  ) as MikroAthleteRepository;
  Object.defineProperty(repository, 'em', { value: em });

  return { repository, builders, em };
};

describe('MikroAthleteRepository read model pagination', () => {
  it('returns an empty page without querying when no athlete ids are provided', async () => {
    const { repository, em } = createRepositoryDouble();

    await expect(
      repository.listDetailsByUserIds([], { limit: 10, offset: 20 })
    ).resolves.toEqual({
      data: [],
      pagination: { limit: 10, offset: 20, total: 0, hasNext: false },
    });
    expect(em.createQueryBuilder).not.toHaveBeenCalled();
    expect(em.count).not.toHaveBeenCalled();
  });

  it('applies search, stable ordering, pagination, and computes hasNext', async () => {
    const rows = [
      {
        id: 'athlete-id',
        firstName: 'Alice',
        lastName: 'Martin',
        birthday: null,
        country: 'FR',
        email: 'alice@example.com',
        image: null,
        pm_weight: '80',
        level: 'regional',
        sexCategory: 'women',
        weightCategory: '71',
        pr_snatch: '105',
        pr_cleanAndJerk: null,
      },
    ];
    const { repository, builders, em } = createRepositoryDouble(rows);
    const outerQueryBuilder = builders[0];
    em.count.mockResolvedValue(3);

    const result = await repository.listDetailsByUserIds(
      [ids.user, ids.secondUser],
      { limit: 1, offset: 1, search: ' Alice Martin ' }
    );

    expect(result.data[0]).toMatchObject({
      id: 'athlete-id',
      firstName: 'Alice',
      currentWeight: 80,
      competitorStatus: {
        level: 'regional',
        sexCategory: 'women',
        weightCategory: 71,
      },
    });
    expect(result.pagination).toEqual({
      limit: 1,
      offset: 1,
      total: 3,
      hasNext: true,
    });
    expect(outerQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
    expect(outerQueryBuilder.orderBy).toHaveBeenCalledWith({
      'a.lastName': 'ASC',
      'a.firstName': 'ASC',
      'a.id': 'ASC',
    });
    expect(outerQueryBuilder.limit).toHaveBeenCalledWith(1);
    expect(outerQueryBuilder.offset).toHaveBeenCalledWith(1);
    expect(em.count).toHaveBeenCalledTimes(1);
  });
});
