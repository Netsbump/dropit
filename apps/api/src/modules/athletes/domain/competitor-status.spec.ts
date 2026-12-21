import { describe, expect, it } from 'vitest';
import { ids, makeCompetitorStatus } from '../test/fixtures';
import {
  CompetitorLevel,
  CompetitorStatus,
  EndDateMustBeValidError,
  SexCategory,
  WeightCategoryMustBePositiveError,
} from './competitor-status';

describe('CompetitorStatus domain', () => {
  it('creates an active status with nullable defaults', () => {
    const status = CompetitorStatus.create({
      id: ids.competitorStatus,
      athleteId: ids.athlete,
      level: CompetitorLevel.NATIONAL,
      sexCategory: SexCategory.WOMEN,
    });

    expect(status).toMatchObject({
      id: ids.competitorStatus,
      athleteId: ids.athlete,
      level: CompetitorLevel.NATIONAL,
      sexCategory: SexCategory.WOMEN,
      weightCategory: null,
      endDate: null,
    });
  });

  it('closes a status with an end date and leaves the original unchanged', () => {
    const status = makeCompetitorStatus();
    const endDate = new Date('2024-12-31T00:00:00.000Z');
    const closed = status.close(endDate);

    expect(closed).not.toBe(status);
    expect(closed.endDate).toEqual(endDate);
    expect(status.endDate).toBeNull();
  });

  it('amends status values, including clearing the weight category', () => {
    const status = makeCompetitorStatus();
    const amended = status.amend({
      level: CompetitorLevel.ELITE,
      weightCategory: null,
    });

    expect(amended.level).toBe(CompetitorLevel.ELITE);
    expect(amended.sexCategory).toBe(SexCategory.MEN);
    expect(amended.weightCategory).toBeNull();
    expect(amended.endDate).toBeNull();
  });

  it('rejects a non-positive weight category', () => {
    expect(() =>
      CompetitorStatus.create({
        id: ids.competitorStatus,
        athleteId: ids.athlete,
        level: CompetitorLevel.ROOKIE,
        sexCategory: SexCategory.MEN,
        weightCategory: 0,
      })
    ).toThrow(WeightCategoryMustBePositiveError);
  });

  it('rejects an invalid end date', () => {
    expect(() =>
      CompetitorStatus.create({
        id: ids.competitorStatus,
        athleteId: ids.athlete,
        level: CompetitorLevel.ROOKIE,
        sexCategory: SexCategory.MEN,
        endDate: new Date('invalid'),
      })
    ).toThrow(EndDateMustBeValidError);
  });
});
