import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isUuid } from '../../../shared/utils/uuid';
import { ids, makeAthlete } from '../test/fixtures';
import { AthleteInvitationCreation } from './athlete-invitation-creation';
import {
  AthleteProfileAlreadyExistsError,
  UserProfileNotFoundError,
} from './errors/athlete.errors';
import type { IAthleteUserProfile } from './ports/out/athlete-user-profile.port';
import type { IAthleteRepository } from './ports/out/athlete.repository.port';

describe('AthleteInvitationCreation', () => {
  const exists = vi.fn();
  const findByUserId = vi.fn();
  const add = vi.fn();
  const athleteRepository = {
    findById: vi.fn(),
    findByUserId,
    listByIds: vi.fn(),
    listByUserIds: vi.fn(),
    add,
    save: vi.fn(),
    remove: vi.fn(),
  } as unknown as IAthleteRepository;
  const athleteUserProfile = { exists } as unknown as IAthleteUserProfile;
  let creation: AthleteInvitationCreation;

  beforeEach(() => {
    vi.clearAllMocks();
    exists.mockResolvedValue(true);
    findByUserId.mockResolvedValue(null);
    add.mockImplementation(async (athlete) => athlete);
    creation = new AthleteInvitationCreation(
      athleteRepository,
      athleteUserProfile
    );
  });

  it('creates an athlete profile with a generated id', async () => {
    const athlete = await creation.createFromInvitation({
      userId: ids.user,
      firstName: 'Alice',
      lastName: 'Martin',
    });

    expect(isUuid(athlete.id)).toBe(true);
    expect(athlete.userId).toBe(ids.user);
    expect(athlete.firstName).toBe('Alice');
    expect(athlete.lastName).toBe('Martin');
    expect(athlete.birthday).toBeNull();
    expect(athlete.country).toBeNull();
    expect(add).toHaveBeenCalledWith(athlete);
  });

  it('rejects an invitation when the user profile does not exist', async () => {
    exists.mockResolvedValue(false);

    await expect(
      creation.createFromInvitation({
        userId: ids.user,
        firstName: 'Alice',
        lastName: 'Martin',
      })
    ).rejects.toBeInstanceOf(UserProfileNotFoundError);
    expect(findByUserId).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('rejects an invitation when an athlete profile already exists', async () => {
    findByUserId.mockResolvedValue(makeAthlete());

    await expect(
      creation.createFromInvitation({
        userId: ids.user,
        firstName: 'Alice',
        lastName: 'Martin',
      })
    ).rejects.toBeInstanceOf(AthleteProfileAlreadyExistsError);
    expect(add).not.toHaveBeenCalled();
  });
});
