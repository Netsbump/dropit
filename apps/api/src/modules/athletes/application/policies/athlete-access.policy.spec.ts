import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ids } from '../../test/fixtures';
import {
  AthleteAccessDeniedError,
  UserDoesNotBelongToOrganizationError,
} from '../errors/athlete.errors';
import type { IOrganizationMembership } from '../ports/out/organization-membership.port';
import { AthleteAccessPolicy } from './athlete-access.policy';

describe('AthleteAccessPolicy', () => {
  let policy: AthleteAccessPolicy;
  let isCoach: ReturnType<typeof vi.fn>;
  let isAthlete: ReturnType<typeof vi.fn>;
  let listAthleteUserIds: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    isCoach = vi.fn().mockResolvedValue(false);
    isAthlete = vi.fn().mockResolvedValue(true);
    listAthleteUserIds = vi.fn().mockResolvedValue([]);

    const membership: IOrganizationMembership = {
      isCoach,
      isAthlete,
      listAthleteUserIds,
    };

    policy = new AthleteAccessPolicy(membership);
  });

  it('allows a coach to view another athlete in the organization', async () => {
    isCoach.mockResolvedValue(true);

    await expect(
      policy.assertCanViewAthlete({
        currentUserId: ids.coach,
        organizationId: ids.organization,
        athleteUserId: ids.user,
      })
    ).resolves.toBeUndefined();

    expect(isCoach).toHaveBeenCalledWith(ids.coach, ids.organization);
    expect(isAthlete).toHaveBeenCalledWith(ids.user, ids.organization);
  });

  it('allows an athlete to view their own profile', async () => {
    await expect(
      policy.assertCanViewAthlete({
        currentUserId: ids.user,
        organizationId: ids.organization,
        athleteUserId: ids.user,
      })
    ).resolves.toBeUndefined();
  });

  it('denies a non-coach viewing another athlete', async () => {
    await expect(
      policy.assertCanViewAthlete({
        currentUserId: ids.user,
        organizationId: ids.organization,
        athleteUserId: ids.secondUser,
      })
    ).rejects.toBeInstanceOf(AthleteAccessDeniedError);
  });

  it('rejects an athlete that does not belong to the organization', async () => {
    isAthlete.mockResolvedValue(false);

    await expect(
      policy.assertCanViewAthlete({
        currentUserId: ids.user,
        organizationId: ids.organization,
        athleteUserId: ids.secondUser,
      })
    ).rejects.toBeInstanceOf(UserDoesNotBelongToOrganizationError);
  });

  it('allows only coaches to manage athlete data', async () => {
    await expect(
      policy.assertCanManageAthleteData(ids.user, ids.organization)
    ).rejects.toBeInstanceOf(AthleteAccessDeniedError);

    isCoach.mockResolvedValue(true);

    await expect(
      policy.assertCanManageAthleteData(ids.coach, ids.organization)
    ).resolves.toBeUndefined();
  });

  it('checks that an athlete belongs to an organization', async () => {
    await expect(
      policy.assertAthleteBelongsToOrganization(ids.user, ids.organization)
    ).resolves.toBeUndefined();

    isAthlete.mockResolvedValue(false);

    await expect(
      policy.assertAthleteBelongsToOrganization(
        ids.secondUser,
        ids.otherOrganization
      )
    ).rejects.toBeInstanceOf(UserDoesNotBelongToOrganizationError);
  });

  it('allows only the profile owner to manage their own profile', () => {
    expect(() =>
      policy.assertCanManageOwnAthlete({
        currentUserId: ids.user,
        athleteUserId: ids.user,
      })
    ).not.toThrow();

    expect(() =>
      policy.assertCanManageOwnAthlete({
        currentUserId: ids.user,
        athleteUserId: ids.secondUser,
      })
    ).toThrow(AthleteAccessDeniedError);
  });
});
