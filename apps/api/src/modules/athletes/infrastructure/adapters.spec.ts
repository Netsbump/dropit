import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IMemberUseCases } from '../../auth/application/ports/member-use-cases.port';
import type { IUserUseCases } from '../../auth/application/ports/user-use-cases.port';
import type { IExerciseCatalog as TrainingExerciseCatalog } from '../../training/application/ports/exercise-catalog.port';
import { ids } from '../test/fixtures';
import { AuthAthleteUserProfileAdapter } from './auth-athlete-user-profile.adapter';
import { AuthOrganizationMembershipAdapter } from './auth-organization-membership.adapter';
import { TrainingExerciseCatalogAdapter } from './training-exercise-catalog.adapter';

describe('athletes infrastructure adapters', () => {
  describe('AuthOrganizationMembershipAdapter', () => {
    const isUserCoachInOrganization = vi.fn();
    const isUserAthleteInOrganization = vi.fn();
    const listAthleteUserIds = vi.fn();
    const memberUseCases = {
      isUserCoachInOrganization,
      isUserAthleteInOrganization,
      listAthleteUserIds,
    } as unknown as IMemberUseCases;
    const adapter = new AuthOrganizationMembershipAdapter(memberUseCases);

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('forwards coach and athlete membership checks', async () => {
      isUserCoachInOrganization.mockResolvedValue(true);
      isUserAthleteInOrganization.mockResolvedValue(false);

      await expect(adapter.isCoach(ids.coach, ids.organization)).resolves.toBe(
        true
      );
      await expect(adapter.isAthlete(ids.user, ids.organization)).resolves.toBe(
        false
      );

      expect(isUserCoachInOrganization).toHaveBeenCalledWith(
        ids.coach,
        ids.organization
      );
      expect(isUserAthleteInOrganization).toHaveBeenCalledWith(
        ids.user,
        ids.organization
      );
    });

    it('parses the user ids returned by Auth', async () => {
      listAthleteUserIds.mockResolvedValue([ids.user, ids.secondUser]);

      await expect(
        adapter.listAthleteUserIds(ids.organization)
      ).resolves.toEqual([ids.user, ids.secondUser]);
      expect(listAthleteUserIds).toHaveBeenCalledWith(ids.organization);
    });
  });

  describe('AuthAthleteUserProfileAdapter', () => {
    const findById = vi.fn();
    const userUseCases = { findById } as unknown as IUserUseCases;
    const adapter = new AuthAthleteUserProfileAdapter(userUseCases);

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('translates a found user into an existence boolean', async () => {
      findById.mockResolvedValue({ id: ids.user });
      await expect(adapter.exists(ids.user)).resolves.toBe(true);

      findById.mockResolvedValue(null);
      await expect(adapter.exists(ids.user)).resolves.toBe(false);
      expect(findById).toHaveBeenLastCalledWith(ids.user);
    });
  });

  describe('TrainingExerciseCatalogAdapter', () => {
    const findExerciseByOrganization = vi.fn();
    const trainingCatalog = {
      findExerciseByOrganization,
    } as unknown as TrainingExerciseCatalog;
    const adapter = new TrainingExerciseCatalogAdapter(trainingCatalog);

    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('maps a Training exercise to the athletes domain exercise', async () => {
      findExerciseByOrganization.mockResolvedValue({
        id: 'exercise-id',
        name: '  Snatch ',
      });

      const result = await adapter.findExerciseByOrganization(
        'exercise-id',
        ids.organization
      );

      expect(result).toMatchObject({ id: 'exercise-id', name: 'Snatch' });
      expect(findExerciseByOrganization).toHaveBeenCalledWith(
        'exercise-id',
        ids.organization
      );
    });

    it('returns null when Training cannot find the exercise', async () => {
      findExerciseByOrganization.mockResolvedValue(null);

      await expect(
        adapter.findExerciseByOrganization('missing', ids.organization)
      ).resolves.toBeNull();
    });
  });
});
