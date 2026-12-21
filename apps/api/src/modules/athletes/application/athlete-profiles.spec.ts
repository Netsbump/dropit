import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrganizationId, UserId } from '../../../shared/kernel/identity';
import type { SearchablePaginationQuery } from '../../../shared/kernel/pagination';
import { ids, makeAthlete } from '../test/fixtures';
import { AthleteProfiles } from './athlete-profiles';
import {
  AthleteNotFoundError,
  AthleteProfileAlreadyExistsError,
  UserDoesNotBelongToOrganizationError,
  UserProfileNotFoundError,
} from './errors/athlete.errors';
import type {
  AthleteDetailsReadModel,
  PaginatedAthleteDetailsReadModel,
} from './models/athlete-details.read-model';
import type { IAthleteAccessPolicy } from './policies/athlete-access-policy.interface';
import type { IAthleteUserProfile } from './ports/out/athlete-user-profile.port';
import type {
  IAthleteReadRepository,
  IAthleteRepository,
} from './ports/out/athlete.repository.port';
import type { IOrganizationMembership } from './ports/out/organization-membership.port';

const details: AthleteDetailsReadModel = {
  id: ids.athlete,
  firstName: 'Alice',
  lastName: 'Martin',
  birthday: new Date('1995-05-10T00:00:00.000Z'),
  country: 'FR',
  email: 'alice@example.com',
  image: '',
  currentWeight: 80,
  competitorStatus: null,
  personalRecords: { snatch: null, cleanAndJerk: null },
};

const paginatedDetails: PaginatedAthleteDetailsReadModel = {
  data: [details],
  pagination: { limit: 10, offset: 0, total: 1, hasNext: false },
};

describe('AthleteProfiles', () => {
  const athlete = makeAthlete();
  const findById = vi.fn();
  const findByUserId = vi.fn();
  const listByIds = vi.fn();
  const listByUserIds = vi.fn();
  const add = vi.fn();
  const save = vi.fn();
  const remove = vi.fn();
  const findDetailsByUserId = vi.fn();
  const listDetailsByUserIds = vi.fn();
  const exists = vi.fn();
  const isCoach = vi.fn();
  const isAthlete = vi.fn();
  const listAthleteUserIds = vi.fn();
  const assertCanViewAthlete = vi.fn();
  const assertCanManageOwnAthlete = vi.fn();

  const athleteRepository = {
    findById,
    findByUserId,
    listByIds,
    listByUserIds,
    add,
    save,
    remove,
  } as unknown as IAthleteRepository;
  const athleteReadRepository = {
    findDetailsByUserId,
    listDetailsByUserIds,
  } as unknown as IAthleteReadRepository;
  const athleteUserProfile = { exists } as unknown as IAthleteUserProfile;
  const organizationMembership = {
    isCoach,
    isAthlete,
    listAthleteUserIds,
  } as unknown as IOrganizationMembership;
  const athleteAccessPolicy = {
    assertCanViewAthlete,
    assertCanManageOwnAthlete,
    assertCanManageAthleteData: vi.fn(),
    assertAthleteBelongsToOrganization: vi.fn(),
  } as unknown as IAthleteAccessPolicy;

  let profiles: AthleteProfiles;

  beforeEach(() => {
    vi.clearAllMocks();
    findById.mockResolvedValue(athlete);
    findByUserId.mockResolvedValue(null);
    listByIds.mockResolvedValue([]);
    listByUserIds.mockResolvedValue([athlete]);
    add.mockImplementation(async (value) => value);
    save.mockImplementation(async (value) => value);
    remove.mockResolvedValue(undefined);
    findDetailsByUserId.mockResolvedValue(details);
    listDetailsByUserIds.mockResolvedValue(paginatedDetails);
    exists.mockResolvedValue(true);
    isCoach.mockResolvedValue(false);
    isAthlete.mockResolvedValue(true);
    listAthleteUserIds.mockResolvedValue([ids.user]);
    assertCanViewAthlete.mockResolvedValue(undefined);
    assertCanManageOwnAthlete.mockReturnValue(undefined);

    profiles = new AthleteProfiles(
      athleteRepository,
      athleteReadRepository,
      athleteUserProfile,
      organizationMembership,
      athleteAccessPolicy
    );
  });

  it('finds an athlete after applying the view policy', async () => {
    await expect(
      profiles.findById(ids.athlete, ids.user, ids.organization)
    ).resolves.toBe(athlete);

    expect(assertCanViewAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      organizationId: ids.organization,
      athleteUserId: ids.user,
    });
  });

  it('throws when the requested athlete does not exist', async () => {
    findById.mockResolvedValue(null);

    await expect(
      profiles.findById(ids.athlete, ids.user, ids.organization)
    ).rejects.toBeInstanceOf(AthleteNotFoundError);
    expect(assertCanViewAthlete).not.toHaveBeenCalled();
  });

  it('returns details and rejects when the read model is missing', async () => {
    await expect(
      profiles.findDetailsById(ids.athlete, ids.user, ids.organization)
    ).resolves.toBe(details);

    findDetailsByUserId.mockResolvedValue(null);

    await expect(
      profiles.findDetailsById(ids.athlete, ids.user, ids.organization)
    ).rejects.toBeInstanceOf(AthleteNotFoundError);
  });

  it('lists details for the users authorized in the organization', async () => {
    const query: SearchablePaginationQuery = {
      limit: 10,
      offset: 20,
      search: 'alice',
    };
    listAthleteUserIds.mockResolvedValue([ids.user, ids.secondUser]);
    isCoach.mockResolvedValue(true);

    await expect(
      profiles.listAccessibleDetails(ids.coach, ids.organization, query)
    ).resolves.toBe(paginatedDetails);

    expect(listDetailsByUserIds).toHaveBeenCalledWith(
      [ids.user, ids.secondUser],
      query
    );
  });

  it('rejects listing when the current user belongs to neither role', async () => {
    isAthlete.mockResolvedValue(false);
    listAthleteUserIds.mockResolvedValue([ids.secondUser]);

    await expect(
      profiles.listAccessibleDetails(ids.user, ids.organization, {
        limit: 10,
        offset: 0,
      })
    ).rejects.toBeInstanceOf(UserDoesNotBelongToOrganizationError);
    expect(listDetailsByUserIds).not.toHaveBeenCalled();
  });

  it('lists organization details without requiring the current user', async () => {
    const query = { limit: 25, offset: 0 };

    await expect(
      profiles.listDetailsByOrganization(ids.organization, query)
    ).resolves.toBe(paginatedDetails);

    expect(listAthleteUserIds).toHaveBeenCalledWith(ids.organization);
    expect(listDetailsByUserIds).toHaveBeenCalledWith([ids.user], query);
  });

  it('creates a profile only when the user exists and has no profile', async () => {
    const created = await profiles.create({
      id: ids.secondAthlete,
      userId: ids.secondUser,
      firstName: '  Bob ',
      lastName: '  Dupont ',
    });

    expect(created.firstName).toBe('Bob');
    expect(created.lastName).toBe('Dupont');
    expect(add).toHaveBeenCalledWith(created);

    exists.mockResolvedValue(false);
    await expect(
      profiles.create({
        id: ids.secondAthlete,
        userId: ids.secondUser,
        firstName: 'Bob',
        lastName: 'Dupont',
      })
    ).rejects.toBeInstanceOf(UserProfileNotFoundError);

    exists.mockResolvedValue(true);
    findByUserId.mockResolvedValue(athlete);
    await expect(
      profiles.create({
        id: ids.secondAthlete,
        userId: ids.secondUser,
        firstName: 'Bob',
        lastName: 'Dupont',
      })
    ).rejects.toBeInstanceOf(AthleteProfileAlreadyExistsError);
  });

  it('updates and deletes only the owner profile', async () => {
    const updated = await profiles.updateOwn(
      ids.athlete,
      { firstName: '  Alicia ' },
      ids.user
    );

    expect(updated.firstName).toBe('Alicia');
    expect(assertCanManageOwnAthlete).toHaveBeenCalledWith({
      currentUserId: ids.user,
      athleteUserId: ids.user,
    });
    expect(save).toHaveBeenCalledWith(updated);

    await profiles.deleteOwn(ids.athlete, ids.user);
    expect(remove).toHaveBeenCalledWith(athlete);
  });

  it('does not save or remove when the ownership policy rejects the user', async () => {
    assertCanManageOwnAthlete.mockImplementation(() => {
      throw new Error('denied');
    });

    await expect(
      profiles.updateOwn(ids.athlete, { firstName: 'Alicia' }, ids.user)
    ).rejects.toThrow('denied');
    await expect(profiles.deleteOwn(ids.athlete, ids.user)).rejects.toThrow(
      'denied'
    );
    expect(save).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it('returns the profile id for a user or null when absent', async () => {
    findByUserId.mockResolvedValue(athlete);
    await expect(profiles.findIdByUserId(ids.user)).resolves.toBe(ids.athlete);

    findByUserId.mockResolvedValue(null);
    await expect(profiles.findIdByUserId(ids.user)).resolves.toBeNull();
  });
});
