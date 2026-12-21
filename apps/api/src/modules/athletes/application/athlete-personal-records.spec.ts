import type { UpdatePersonalRecordInput } from '@dropit/schemas';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PersonalRecordExercise } from '../domain/personal-record-exercise';
import { ids, makeAthlete, makePersonalRecord } from '../test/fixtures';
import { AthletePersonalRecords } from './athlete-personal-records';
import { AthleteNotFoundError } from './errors/athlete.errors';
import { PersonalRecordExerciseNotFoundError } from './errors/personal-record-exercise.errors';
import { PersonalRecordNotFoundError } from './errors/personal-record.errors';
import type { IAthleteAccessPolicy } from './policies/athlete-access-policy.interface';
import type { IAthleteRepository } from './ports/out/athlete.repository.port';
import type { IExerciseCatalog } from './ports/out/exercise-catalog.port';
import type { IOrganizationMembership } from './ports/out/organization-membership.port';
import type { IPersonalRecordRepository } from './ports/out/personal-record.repository.port';

describe('AthletePersonalRecords', () => {
  const personalRecord = makePersonalRecord();
  const athlete = makeAthlete();
  const findRecordById = vi.fn();
  const listByAthleteUserIds = vi.fn();
  const listByAthleteId = vi.fn();
  const addRecord = vi.fn();
  const saveRecord = vi.fn();
  const removeRecord = vi.fn();
  const findAthleteById = vi.fn();
  const findAthleteByUserId = vi.fn();
  const findExerciseByOrganization = vi.fn();
  const isCoach = vi.fn();
  const listAthleteUserIds = vi.fn();
  const assertCanViewAthlete = vi.fn();
  const assertCanManageAthleteData = vi.fn();
  const assertAthleteBelongsToOrganization = vi.fn();

  const personalRecordRepository = {
    findById: findRecordById,
    listByAthleteUserIds,
    listByAthleteId,
    add: addRecord,
    save: saveRecord,
    remove: removeRecord,
  } as unknown as IPersonalRecordRepository;
  const athleteRepository = {
    findById: findAthleteById,
    findByUserId: findAthleteByUserId,
    listByIds: vi.fn(),
    listByUserIds: vi.fn(),
    add: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  } as unknown as IAthleteRepository;
  const exerciseCatalog = {
    findExerciseByOrganization,
  } as unknown as IExerciseCatalog;
  const organizationMembership = {
    isCoach,
    isAthlete: vi.fn(),
    listAthleteUserIds,
  } as unknown as IOrganizationMembership;
  const athleteAccessPolicy = {
    assertCanViewAthlete,
    assertCanManageAthleteData,
    assertAthleteBelongsToOrganization,
    assertCanManageOwnAthlete: vi.fn(),
  } as unknown as IAthleteAccessPolicy;

  let records: AthletePersonalRecords;

  beforeEach(() => {
    vi.clearAllMocks();
    findRecordById.mockResolvedValue(personalRecord);
    listByAthleteUserIds.mockResolvedValue([personalRecord]);
    listByAthleteId.mockResolvedValue([personalRecord]);
    addRecord.mockImplementation(async (value) => value);
    saveRecord.mockImplementation(async (value) => value);
    removeRecord.mockResolvedValue(undefined);
    findAthleteById.mockResolvedValue(athlete);
    findAthleteByUserId.mockResolvedValue(athlete);
    findExerciseByOrganization.mockResolvedValue(
      PersonalRecordExercise.create('snatch-id', 'Snatch')
    );
    isCoach.mockResolvedValue(false);
    listAthleteUserIds.mockResolvedValue([ids.user]);
    assertCanViewAthlete.mockResolvedValue(undefined);
    assertCanManageAthleteData.mockResolvedValue(undefined);
    assertAthleteBelongsToOrganization.mockResolvedValue(undefined);

    records = new AthletePersonalRecords(
      personalRecordRepository,
      athleteRepository,
      exerciseCatalog,
      organizationMembership,
      athleteAccessPolicy
    );
  });

  it('lists all records for a coach and only own records for an athlete', async () => {
    isCoach.mockResolvedValue(true);
    await expect(
      records.listAccessible(ids.coach, ids.organization)
    ).resolves.toEqual([personalRecord]);
    expect(listAthleteUserIds).toHaveBeenCalledWith(ids.organization);
    expect(listByAthleteUserIds).toHaveBeenCalledWith([ids.user]);

    isCoach.mockResolvedValue(false);
    await expect(
      records.listAccessible(ids.user, ids.organization)
    ).resolves.toEqual([personalRecord]);
    expect(findAthleteByUserId).toHaveBeenCalledWith(ids.user);
    expect(listByAthleteId).toHaveBeenCalledWith(ids.athlete);
  });

  it('rejects listing records for a user without an athlete profile', async () => {
    findAthleteByUserId.mockResolvedValue(null);

    await expect(
      records.listAccessible(ids.user, ids.organization)
    ).rejects.toBeInstanceOf(AthleteNotFoundError);
  });

  it('finds a record only after loading its athlete and applying access policy', async () => {
    await expect(
      records.findById(ids.personalRecord, ids.user, ids.organization)
    ).resolves.toBe(personalRecord);

    expect(assertCanViewAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      organizationId: ids.organization,
      athleteUserId: ids.user,
    });

    findRecordById.mockResolvedValue(null);
    await expect(
      records.findById(ids.personalRecord, ids.user, ids.organization)
    ).rejects.toBeInstanceOf(PersonalRecordNotFoundError);
  });

  it('computes the best snatch, clean and jerk, and total', async () => {
    const cleanAndJerk = makePersonalRecord({
      id: ids.secondPersonalRecord,
      exercise: PersonalRecordExercise.create('cj-id', 'Clean and Jerk'),
      weight: 130,
    });
    listByAthleteId.mockResolvedValue([
      personalRecord,
      makePersonalRecord({ weight: 105 }),
      cleanAndJerk,
    ]);

    await expect(
      records.findBestOlympicLiftsByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).resolves.toEqual({ snatch: 105, cleanAndJerk: 130, total: 235 });
  });

  it('returns an empty summary when an athlete has no records', async () => {
    listByAthleteId.mockResolvedValue([]);

    await expect(
      records.findBestOlympicLiftsByAthleteId(
        ids.athlete,
        ids.user,
        ids.organization
      )
    ).resolves.toEqual({});
  });

  it('records a PR only for an organization athlete and known exercise', async () => {
    const request = {
      id: ids.secondPersonalRecord,
      athleteId: ids.athlete,
      exerciseId: 'snatch-id',
      weight: 110,
      date: new Date('2024-02-01T00:00:00.000Z'),
    };

    const result = await records.record(request, ids.coach, ids.organization);

    expect(result.weight).toBe(110);
    expect(result.exercise.name).toBe('Snatch');
    expect(addRecord).toHaveBeenCalledWith(result);
    expect(assertCanManageAthleteData).toHaveBeenCalledWith(
      ids.coach,
      ids.organization
    );
    expect(assertAthleteBelongsToOrganization).toHaveBeenCalledWith(
      ids.user,
      ids.organization
    );

    findExerciseByOrganization.mockResolvedValue(null);
    await expect(
      records.record(request, ids.coach, ids.organization)
    ).rejects.toBeInstanceOf(PersonalRecordExerciseNotFoundError);
  });

  it('amends and removes a record after checking organization ownership', async () => {
    const update: UpdatePersonalRecordInput = { weight: 115 };
    const amended = await records.amend(
      ids.personalRecord,
      update,
      ids.coach,
      ids.organization
    );

    expect(amended.weight).toBe(115);
    expect(saveRecord).toHaveBeenCalledWith(amended);

    await records.remove(ids.personalRecord, ids.coach, ids.organization);
    expect(removeRecord).toHaveBeenCalledWith(personalRecord);
  });
});
