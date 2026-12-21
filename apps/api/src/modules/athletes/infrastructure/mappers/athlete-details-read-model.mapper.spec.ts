import { describe, expect, it } from 'vitest';
import {
  toAthleteDetailsReadModel,
  toAthleteDetailsReadModelList,
} from './athlete-details-read-model.mapper';

describe('athlete details read-model mapper', () => {
  it('normalizes numeric database values and both SQL/camel aliases', () => {
    const result = toAthleteDetailsReadModel({
      id: 'athlete-id',
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: new Date('1995-05-10T00:00:00.000Z'),
      country: 'FR',
      email: null,
      image: undefined,
      pm_weight: '80.5',
      level: 'regional',
      sexCategory: 'women',
      weight_category: '71',
      pr_snatch: '105',
      pr_cleanAndJerk: undefined,
    });

    expect(result).toEqual({
      id: 'athlete-id',
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: new Date('1995-05-10T00:00:00.000Z'),
      country: 'FR',
      email: '',
      image: '',
      currentWeight: 80.5,
      competitorStatus: {
        level: 'regional',
        sexCategory: 'women',
        weightCategory: 71,
      },
      personalRecords: { snatch: 105, cleanAndJerk: null },
    });
  });

  it('keeps absent optional projections null', () => {
    const result = toAthleteDetailsReadModel({
      id: 'athlete-id',
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: null,
      country: null,
      pm_weight: 'not-a-number',
      level: null,
      sex_category: null,
      weightCategory: null,
      pr_snatch: null,
      pr_cleanAndJerk: null,
    });

    expect(result.currentWeight).toBeNull();
    expect(result.competitorStatus).toBeNull();
    expect(result.personalRecords).toEqual({
      snatch: null,
      cleanAndJerk: null,
    });
  });

  it('maps lists without changing order', () => {
    const rows = [
      {
        id: 'first',
        firstName: 'Alice',
        lastName: 'Martin',
        birthday: null,
        country: null,
      },
      {
        id: 'second',
        firstName: 'Bob',
        lastName: 'Dupont',
        birthday: null,
        country: 'BE',
      },
    ];

    expect(toAthleteDetailsReadModelList(rows).map((item) => item.id)).toEqual([
      'first',
      'second',
    ]);
  });
});
