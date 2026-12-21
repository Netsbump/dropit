import { describe, expect, it } from 'vitest';
import { ids, makeAthlete } from '../test/fixtures';
import {
  Athlete,
  BirthDateCannotBeInFutureError,
  FirstNameIsRequiredError,
  LastNameIsRequiredError,
} from './athlete';

describe('Athlete domain', () => {
  it('creates an athlete with trimmed names and nullable defaults', () => {
    const athlete = Athlete.create({
      id: ids.athlete,
      userId: ids.user,
      firstName: '  Alice  ',
      lastName: '  Martin ',
    });

    expect(athlete).toMatchObject({
      id: ids.athlete,
      userId: ids.user,
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: null,
      country: null,
    });
  });

  it('reconstitutes persisted data and returns a new object when updated', () => {
    const athlete = makeAthlete();
    const updated = athlete.update({
      firstName: '  Bob ',
      birthday: null,
      country: null,
    });

    expect(updated).not.toBe(athlete);
    expect(updated).toMatchObject({
      id: athlete.id,
      userId: athlete.userId,
      firstName: 'Bob',
      lastName: athlete.lastName,
      birthday: null,
      country: null,
    });
    expect(athlete.firstName).toBe('Alice');
    expect(athlete.birthday).toEqual(new Date('1995-05-10T00:00:00.000Z'));
  });

  it('rejects a missing first name', () => {
    expect(() =>
      Athlete.create({
        id: ids.athlete,
        userId: ids.user,
        firstName: '   ',
        lastName: 'Martin',
      })
    ).toThrow(FirstNameIsRequiredError);
  });

  it('rejects a missing last name', () => {
    expect(() =>
      Athlete.create({
        id: ids.athlete,
        userId: ids.user,
        firstName: 'Alice',
        lastName: '   ',
      })
    ).toThrow(LastNameIsRequiredError);
  });

  it('rejects a birth date in the future', () => {
    expect(() =>
      Athlete.create({
        id: ids.athlete,
        userId: ids.user,
        firstName: 'Alice',
        lastName: 'Martin',
        birthday: new Date(Date.now() + 24 * 60 * 60 * 1000),
      })
    ).toThrow(BirthDateCannotBeInFutureError);
  });
});
