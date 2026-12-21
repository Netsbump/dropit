import { describe, expect, it } from 'vitest';
import { ids, makePersonalRecord } from '../test/fixtures';
import {
  PersonalRecord,
  PersonalRecordAthleteIdIsRequiredError,
  PersonalRecordDateMustBeValidError,
  PersonalRecordWeightMustBePositiveError,
} from './personal-record';
import {
  ExerciseIdIsRequiredError,
  ExerciseNameIsRequiredError,
  PersonalRecordExercise,
} from './personal-record-exercise';

describe('PersonalRecord domain', () => {
  it('creates a record with a trimmed exercise name', () => {
    const record = PersonalRecord.create({
      id: ids.personalRecord,
      athleteId: ids.athlete,
      exercise: PersonalRecordExercise.create('exercise-id', '  Snatch  '),
      weight: 100,
    });

    expect(record.exercise).toMatchObject({
      id: 'exercise-id',
      name: 'Snatch',
    });
    expect(record.weight).toBe(100);
    expect(record.date).toBeInstanceOf(Date);
  });

  it('reconstitutes and amends a record without mutating the original', () => {
    const record = makePersonalRecord();
    const amended = record.amend({ weight: 105 });

    expect(amended).not.toBe(record);
    expect(amended).toMatchObject({
      id: record.id,
      athleteId: record.athleteId,
      weight: 105,
      date: record.date,
    });
    expect(record.weight).toBe(100);
  });

  it('rejects a missing athlete id', () => {
    expect(() =>
      PersonalRecord.create({
        id: ids.personalRecord,
        athleteId: '' as typeof ids.athlete,
        exercise: PersonalRecordExercise.create('exercise-id', 'Snatch'),
        weight: 100,
      })
    ).toThrow(PersonalRecordAthleteIdIsRequiredError);
  });

  it.each([0, -1])('rejects a non-positive weight: %s', (weight) => {
    expect(() =>
      PersonalRecord.create({
        id: ids.personalRecord,
        athleteId: ids.athlete,
        exercise: PersonalRecordExercise.create('exercise-id', 'Snatch'),
        weight,
      })
    ).toThrow(PersonalRecordWeightMustBePositiveError);
  });

  it('rejects an invalid date', () => {
    expect(() =>
      PersonalRecord.create({
        id: ids.personalRecord,
        athleteId: ids.athlete,
        exercise: PersonalRecordExercise.create('exercise-id', 'Snatch'),
        weight: 100,
        date: new Date('invalid'),
      })
    ).toThrow(PersonalRecordDateMustBeValidError);
  });

  it('validates the exercise id and name', () => {
    expect(() => PersonalRecordExercise.create('  ', 'Snatch')).toThrow(
      ExerciseIdIsRequiredError
    );
    expect(() => PersonalRecordExercise.create('exercise-id', '  ')).toThrow(
      ExerciseNameIsRequiredError
    );
  });
});
