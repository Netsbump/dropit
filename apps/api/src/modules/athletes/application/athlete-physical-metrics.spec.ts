import type { UpdatePhysicalMetricInput } from '@dropit/schemas';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ids, makeAthlete, makePhysicalMetric } from '../test/fixtures';
import { AthletePhysicalMetrics } from './athlete-physical-metrics';
import { AthleteNotFoundError } from './errors/athlete.errors';
import { PhysicalMetricNotFoundError } from './errors/physical-metric.errors';
import type { IAthleteAccessPolicy } from './policies/athlete-access-policy.interface';
import type { IAthleteRepository } from './ports/out/athlete.repository.port';
import type { IPhysicalMetricRepository } from './ports/out/physical-metric.repository.port';

describe('AthletePhysicalMetrics', () => {
  const metric = makePhysicalMetric();
  const athlete = makeAthlete();
  const findMetricById = vi.fn();
  const listByAthleteId = vi.fn();
  const addMetric = vi.fn();
  const saveMetric = vi.fn();
  const removeMetric = vi.fn();
  const findAthleteById = vi.fn();
  const assertCanViewAthlete = vi.fn();
  const assertCanManageOwnAthlete = vi.fn();
  const assertAthleteBelongsToOrganization = vi.fn();

  const physicalMetricRepository = {
    findById: findMetricById,
    listByAthleteId,
    add: addMetric,
    save: saveMetric,
    remove: removeMetric,
  } as unknown as IPhysicalMetricRepository;
  const athleteRepository = {
    findById: findAthleteById,
    findByUserId: vi.fn(),
    listByIds: vi.fn(),
    listByUserIds: vi.fn(),
    add: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  } as unknown as IAthleteRepository;
  const athleteAccessPolicy = {
    assertCanViewAthlete,
    assertCanManageOwnAthlete,
    assertAthleteBelongsToOrganization,
    assertCanManageAthleteData: vi.fn(),
  } as unknown as IAthleteAccessPolicy;

  let metrics: AthletePhysicalMetrics;

  beforeEach(() => {
    vi.clearAllMocks();
    findMetricById.mockResolvedValue(metric);
    listByAthleteId.mockResolvedValue([metric]);
    addMetric.mockImplementation(async (value) => value);
    saveMetric.mockImplementation(async (value) => value);
    removeMetric.mockResolvedValue(undefined);
    findAthleteById.mockResolvedValue(athlete);
    assertCanViewAthlete.mockResolvedValue(undefined);
    assertCanManageOwnAthlete.mockReturnValue(undefined);
    assertAthleteBelongsToOrganization.mockResolvedValue(undefined);

    metrics = new AthletePhysicalMetrics(
      physicalMetricRepository,
      athleteRepository,
      athleteAccessPolicy
    );
  });

  it('finds a metric after checking athlete visibility', async () => {
    await expect(
      metrics.findById(ids.physicalMetric, ids.user, ids.organization)
    ).resolves.toBe(metric);

    expect(assertCanViewAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      organizationId: ids.organization,
      athleteUserId: ids.user,
    });
  });

  it('throws when the metric or its athlete is missing', async () => {
    findMetricById.mockResolvedValue(null);
    await expect(
      metrics.findById(ids.physicalMetric, ids.user, ids.organization)
    ).rejects.toBeInstanceOf(PhysicalMetricNotFoundError);

    findMetricById.mockResolvedValue(metric);
    findAthleteById.mockResolvedValue(null);
    await expect(
      metrics.findById(ids.physicalMetric, ids.user, ids.organization)
    ).rejects.toBeInstanceOf(AthleteNotFoundError);
  });

  it('returns an athlete metric history after applying the view policy', async () => {
    await expect(
      metrics.findMetricHistoryByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).resolves.toEqual([metric]);
    expect(listByAthleteId).toHaveBeenCalledWith(ids.athlete);
  });

  it('records a metric only for the athlete who owns the profile', async () => {
    const result = await metrics.recordBodyMetric(
      {
        id: ids.secondPhysicalMetric,
        athleteId: ids.athlete,
        weight: 82,
        height: null,
        date: new Date('2024-02-01T00:00:00.000Z'),
      },
      ids.user,
      ids.organization
    );

    expect(result.weight).toBe(82);
    expect(addMetric).toHaveBeenCalledWith(result);
    expect(assertCanManageOwnAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      athleteUserId: ids.user,
    });
    expect(assertAthleteBelongsToOrganization).toHaveBeenCalledWith(
      ids.user,
      ids.organization
    );
  });

  it('does not persist a metric when ownership or organization checks fail', async () => {
    assertCanManageOwnAthlete.mockImplementation(() => {
      throw new Error('not the owner');
    });

    await expect(
      metrics.recordBodyMetric(
        {
          id: ids.secondPhysicalMetric,
          athleteId: ids.athlete,
          weight: 82,
        },
        ids.secondUser,
        ids.organization
      )
    ).rejects.toThrow('not the owner');
    expect(addMetric).not.toHaveBeenCalled();
  });

  it('amends and removes a metric after rechecking ownership', async () => {
    const update: UpdatePhysicalMetricInput = { weight: 83 };
    const amended = await metrics.amend(
      ids.physicalMetric,
      update,
      ids.user,
      ids.organization
    );

    expect(amended.weight).toBe(83);
    expect(saveMetric).toHaveBeenCalledWith(amended);

    await metrics.remove(ids.physicalMetric, ids.user, ids.organization);
    expect(removeMetric).toHaveBeenCalledWith(metric);
  });
});
