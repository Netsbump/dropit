import type {
  CreateAthleteInput,
  CreateCompetitorStatusInput,
  CreatePersonalRecordInput,
  CreatePhysicalMetricInput,
  UpdateAthleteInput,
} from '@dropit/schemas';
import { describe, expect, it } from 'vitest';
import { isUuid } from '../../../../shared/utils/uuid';
import {
  CompetitorLevel,
  CompetitorStatus,
  SexCategory,
} from '../../domain/competitor-status';
import { PersonalRecord } from '../../domain/personal-record';
import { PersonalRecordExercise } from '../../domain/personal-record-exercise';
import { PhysicalMetric } from '../../domain/physical-metric';
import {
  ids,
  makeAthlete,
  makeCompetitorStatus,
  makePersonalRecord,
  makePhysicalMetric,
} from '../../test/fixtures';
import {
  toAthleteCreation,
  toAthleteDetailsDto,
  toAthleteDto,
  toAthleteUpdate,
} from './athlete.mapper';
import {
  toCompetitorStatusCreation,
  toCompetitorStatusDto,
} from './competitor-status.mapper';
import {
  toPersonalRecordDto,
  toPersonalRecordRequest,
} from './personal-record.mapper';
import {
  toPhysicalMetricCreation,
  toPhysicalMetricDto,
} from './physical-metric.mapper';

describe('athletes HTTP mappers', () => {
  it('maps athlete inputs to domain data and generates an id', () => {
    const input: CreateAthleteInput = {
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: '1995-05-10',
    };
    const creation = toAthleteCreation(input, ids.user);

    expect(isUuid(creation.id)).toBe(true);
    expect(creation.userId).toBe(ids.user);
    expect(creation.birthday).toEqual(new Date('1995-05-10T00:00:00.000Z'));
    expect(creation.country).toBeNull();

    const updateInput: UpdateAthleteInput = {
      birthday: '2000-01-02',
      country: 'BE',
    };
    expect(toAthleteUpdate(updateInput)).toEqual({
      firstName: undefined,
      lastName: undefined,
      birthday: new Date('2000-01-02T00:00:00.000Z'),
      country: 'BE',
    });
  });

  it('maps athlete and enriched athlete DTOs', () => {
    const athlete = makeAthlete();
    expect(toAthleteDto(athlete)).toEqual({
      id: ids.athlete,
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: '1995-05-10',
      userId: ids.user,
    });

    expect(
      toAthleteDetailsDto({
        id: ids.athlete,
        firstName: 'Alice',
        lastName: 'Martin',
        birthday: new Date('1995-05-10T00:00:00.000Z'),
        country: 'FR',
        email: 'alice@example.com',
        image: null,
        currentWeight: 80,
        competitorStatus: {
          level: 'regional',
          sexCategory: 'men',
          weightCategory: 89,
        },
        personalRecords: { snatch: 100, cleanAndJerk: null },
      })
    ).toEqual({
      id: ids.athlete,
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: '1995-05-10',
      email: 'alice@example.com',
      image: '',
      country: 'FR',
      metrics: { weight: 80 },
      personalRecords: { snatch: 100, cleanAndJerk: undefined },
      competitorStatus: {
        level: 'regional',
        sexCategory: 'men',
        weightCategory: 89,
      },
    });
  });

  it('maps personal record inputs and DTOs', () => {
    const input: CreatePersonalRecordInput = {
      exerciseId: 'exercise-id',
      weight: 105,
      date: new Date('2024-01-15T00:00:00.000Z'),
    };
    const request = toPersonalRecordRequest(input, ids.athlete);

    expect(isUuid(request.id)).toBe(true);
    expect(request.athleteId).toBe(ids.athlete);
    expect(request.exerciseId).toBe('exercise-id');

    const record = PersonalRecord.create({
      id: ids.personalRecord,
      athleteId: ids.athlete,
      exercise: PersonalRecordExercise.create('exercise-id', 'Snatch'),
      weight: 105,
      date: input.date,
    });
    expect(toPersonalRecordDto(record)).toEqual({
      id: ids.personalRecord,
      athleteId: ids.athlete,
      exerciseId: 'exercise-id',
      exerciseName: 'Snatch',
      weight: 105,
      date: input.date,
    });
  });

  it('maps physical metrics and competitor statuses at the HTTP boundary', () => {
    const physicalInput: CreatePhysicalMetricInput = {
      weight: 80,
      height: 180,
      date: new Date('2024-01-15T00:00:00.000Z'),
    };
    const physicalCreation = toPhysicalMetricCreation(
      physicalInput,
      ids.athlete
    );
    expect(isUuid(physicalCreation.id)).toBe(true);
    expect(physicalCreation.athleteId).toBe(ids.athlete);
    expect(
      toPhysicalMetricDto(makePhysicalMetric({ height: 180 }))
    ).toMatchObject({
      athleteId: ids.athlete,
      weight: 80,
      height: 180,
    });

    const competitorInput: CreateCompetitorStatusInput = {
      level: CompetitorLevel.NATIONAL,
      sexCategory: SexCategory.MEN,
      weightCategory: 96,
    };
    const competitorCreation = toCompetitorStatusCreation(
      competitorInput,
      ids.athlete
    );
    expect(isUuid(competitorCreation.id)).toBe(true);
    expect(competitorCreation.endDate).toBeNull();

    const status = CompetitorStatus.create({
      ...competitorCreation,
      id: ids.competitorStatus,
    });
    expect(toCompetitorStatusDto(status)).toEqual({
      id: ids.competitorStatus,
      level: CompetitorLevel.NATIONAL,
      sexCategory: SexCategory.MEN,
      weightCategory: 96,
      endDate: null,
    });
  });

  it('maps null detail values to omitted DTO sections', () => {
    expect(
      toAthleteDetailsDto({
        id: ids.athlete,
        firstName: 'Alice',
        lastName: 'Martin',
        birthday: null,
        country: null,
        email: '',
        image: '',
        currentWeight: null,
        competitorStatus: null,
        personalRecords: { snatch: null, cleanAndJerk: null },
      })
    ).toEqual({
      id: ids.athlete,
      firstName: 'Alice',
      lastName: 'Martin',
      birthday: undefined,
      email: '',
      image: '',
      country: undefined,
      metrics: undefined,
      personalRecords: undefined,
      competitorStatus: undefined,
    });
  });
});
