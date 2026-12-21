import { EntityManager, EntityRepository } from '@mikro-orm/core';
import { Injectable } from '@nestjs/common';
import { CoachFilterConditions } from '../../auth/application/ports/member.repository.port';
import { IWorkoutCategoryRepository } from '../application/ports/workout-category.repository.port';
import { WorkoutCategory } from '../domain/workout-category.entity';

@Injectable()
export class MikroWorkoutCategoryRepository
  extends EntityRepository<WorkoutCategory>
  implements IWorkoutCategoryRepository
{
  constructor(public readonly em: EntityManager) {
    super(em, WorkoutCategory);
  }

  async getOne(
    id: string,
    coachFilterConditions: CoachFilterConditions
  ): Promise<WorkoutCategory | null> {
    return await this.em.findOne(
      WorkoutCategory,
      { id, $or: coachFilterConditions.$or },
      { populate: ['createdBy'] }
    );
  }

  async getAll(
    coachFilterConditions: CoachFilterConditions
  ): Promise<WorkoutCategory[]> {
    return await this.em.find(WorkoutCategory, coachFilterConditions, {
      populate: ['createdBy'],
    });
  }

  async save(workoutCategory: WorkoutCategory): Promise<void> {
    return await this.em.persistAndFlush(workoutCategory);
  }

  async remove(workoutCategory: WorkoutCategory): Promise<void> {
    return await this.em.removeAndFlush(workoutCategory);
  }
}
