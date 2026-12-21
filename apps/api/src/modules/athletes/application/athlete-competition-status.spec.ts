import type { UpdateCompetitorStatusInput } from '@dropit/schemas';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CompetitorLevel,
  type CompetitorStatus,
  SexCategory,
} from '../domain/competitor-status';
import { ids, makeAthlete, makeCompetitorStatus } from '../test/fixtures';
import { AthleteCompetitionStatus } from './athlete-competition-status';
import { AthleteNotFoundError } from './errors/athlete.errors';
import {
  ActiveCompetitorStatusNotFoundError,
  CompetitorStatusNotFoundError,
} from './errors/competitor-status.errors';
import type { IAthleteAccessPolicy } from './policies/athlete-access-policy.interface';
import type { IAthleteRepository } from './ports/out/athlete.repository.port';
import type { ICompetitorStatusRepository } from './ports/out/competitor-status.repository.port';
import type { IOrganizationMembership } from './ports/out/organization-membership.port';

describe('AthleteCompetitionStatus', () => {
  const status = makeCompetitorStatus();
  const athlete = makeAthlete();
  const findStatusById = vi.fn();
  const findActiveByAthleteId = vi.fn();
  const listByAthleteUserIds = vi.fn();
  const addStatus = vi.fn();
  const saveStatus = vi.fn();
  const findAthleteById = vi.fn();
  const listAthleteUserIds = vi.fn();
  const assertCanViewAthlete = vi.fn();
  const assertCanManageAthleteData = vi.fn();
  const assertAthleteBelongsToOrganization = vi.fn();

  const competitorStatusRepository = {
    findById: findStatusById,
    findActiveByAthleteId,
    listByAthleteUserIds,
    add: addStatus,
    save: saveStatus,
    remove: vi.fn(),
  } as unknown as ICompetitorStatusRepository;
  const athleteRepository = {
    findById: findAthleteById,
    findByUserId: vi.fn(),
    listByIds: vi.fn(),
    listByUserIds: vi.fn(),
    add: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  } as unknown as IAthleteRepository;
  const organizationMembership = {
    listAthleteUserIds,
    isCoach: vi.fn(),
    isAthlete: vi.fn(),
  } as unknown as IOrganizationMembership;
  const athleteAccessPolicy = {
    assertCanViewAthlete,
    assertCanManageAthleteData,
    assertAthleteBelongsToOrganization,
    assertCanManageOwnAthlete: vi.fn(),
  } as unknown as IAthleteAccessPolicy;

  let competitionStatus: AthleteCompetitionStatus;

  beforeEach(() => {
    vi.clearAllMocks();
    findStatusById.mockResolvedValue(status);
    findActiveByAthleteId.mockResolvedValue(null);
    listByAthleteUserIds.mockResolvedValue([status]);
    addStatus.mockImplementation(async (value) => value);
    saveStatus.mockImplementation(async (value) => value);
    findAthleteById.mockResolvedValue(athlete);
    listAthleteUserIds.mockResolvedValue([ids.user]);
    assertCanViewAthlete.mockResolvedValue(undefined);
    assertCanManageAthleteData.mockResolvedValue(undefined);
    assertAthleteBelongsToOrganization.mockResolvedValue(undefined);

    competitionStatus = new AthleteCompetitionStatus(
      competitorStatusRepository,
      athleteRepository,
      organizationMembership,
      athleteAccessPolicy
    );
  });

  it('lists statuses for all athletes in an organization', async () => {
    await expect(
      competitionStatus.listByOrganization(ids.organization)
    ).resolves.toEqual([status]);
    expect(listAthleteUserIds).toHaveBeenCalledWith(ids.organization);
    expect(listByAthleteUserIds).toHaveBeenCalledWith([ids.user]);
  });

  it('finds an active status after checking athlete visibility', async () => {
    findActiveByAthleteId.mockResolvedValue(status);

    await expect(
      competitionStatus.findActiveByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).resolves.toBe(status);
    expect(assertCanViewAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      organizationId: ids.organization,
      athleteUserId: ids.user,
    });
  });

  it('reports missing athletes and active statuses', async () => {
    findAthleteById.mockResolvedValue(null);
    await expect(
      competitionStatus.findActiveByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).rejects.toBeInstanceOf(AthleteNotFoundError);

    findAthleteById.mockResolvedValue(athlete);
    await expect(
      competitionStatus.findActiveByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).rejects.toBeInstanceOf(ActiveCompetitorStatusNotFoundError);
  });

  it('closes the current status before adding a replacement', async () => {
    const currentStatus = makeCompetitorStatus({
      id: ids.secondCompetitorStatus,
    });
    findActiveByAthleteId.mockResolvedValue(currentStatus);

    const result = await competitionStatus.change(
      {
        id: ids.competitorStatus,
        athleteId: ids.athlete,
        level: CompetitorLevel.NATIONAL,
        sexCategory: SexCategory.MEN,
        weightCategory: 96,
      },
      ids.coach,
      ids.organization
    );

    expect(saveStatus).toHaveBeenCalledTimes(1);
    expect(saveStatus.mock.calls[0][0].endDate).toBeInstanceOf(Date);
    expect(addStatus).toHaveBeenCalledWith(result);
    expect(result.level).toBe(CompetitorLevel.NATIONAL);
    expect(assertCanManageAthleteData).toHaveBeenCalledWith(
      ids.coach,
      ids.organization
    );
    expect(assertAthleteBelongsToOrganization).toHaveBeenCalledWith(
      ids.user,
      ids.organization
    );
  });

  it('adds a first status without trying to close a previous one', async () => {
    await competitionStatus.change(
      {
        id: ids.competitorStatus,
        athleteId: ids.athlete,
        level: CompetitorLevel.ROOKIE,
        sexCategory: SexCategory.WOMEN,
        weightCategory: 71,
      },
      ids.coach,
      ids.organization
    );

    expect(saveStatus).not.toHaveBeenCalled();
    expect(addStatus).toHaveBeenCalledTimes(1);
  });

  it('amends a status after checking the organization', async () => {
    const update: UpdateCompetitorStatusInput = {
      level: CompetitorLevel.ELITE,
      weightCategory: 102,
    };
    const amended = await competitionStatus.amend(
      ids.competitorStatus,
      update,
      ids.coach,
      ids.organization
    );

    expect(amended.level).toBe(CompetitorLevel.ELITE);
    expect(amended.weightCategory).toBe(102);
    expect(saveStatus).toHaveBeenCalledWith(amended);

    findStatusById.mockResolvedValue(null);
    await expect(
      competitionStatus.amend(
        ids.competitorStatus,
        update,
        ids.coach,
        ids.organization
      )
    ).rejects.toBeInstanceOf(CompetitorStatusNotFoundError);
  });
});
