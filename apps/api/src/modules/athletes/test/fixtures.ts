import {
  parseOrganizationId,
  parseUserId,
} from '../../../shared/kernel/identity';
import { Athlete, type AthleteCreation } from '../domain/athlete';
import { parseAthleteId } from '../domain/athlete-id';
import {
  CompetitorLevel,
  CompetitorStatus,
  type CompetitorStatusCreation,
  SexCategory,
} from '../domain/competitor-status';
import { parseCompetitorStatusId } from '../domain/competitor-status-id';
import {
  PersonalRecord,
  type PersonalRecordCreation,
} from '../domain/personal-record';
import { PersonalRecordExercise } from '../domain/personal-record-exercise';
import { parsePersonalRecordId } from '../domain/personal-record-id';
import {
  PhysicalMetric,
  type PhysicalMetricCreation,
} from '../domain/physical-metric';
import { parsePhysicalMetricId } from '../domain/physical-metric-id';

export const ids = {
  athlete: parseAthleteId('11111111-1111-4111-8111-111111111111'),
  secondAthlete: parseAthleteId('22222222-2222-4222-8222-222222222222'),
  personalRecord: parsePersonalRecordId('33333333-3333-4333-8333-333333333333'),
  secondPersonalRecord: parsePersonalRecordId(
    '44444444-4444-4444-8444-444444444444'
  ),
  physicalMetric: parsePhysicalMetricId('55555555-5555-4555-8555-555555555555'),
  secondPhysicalMetric: parsePhysicalMetricId(
    '66666666-6666-4666-8666-666666666666'
  ),
  competitorStatus: parseCompetitorStatusId(
    '77777777-7777-4777-8777-777777777777'
  ),
  secondCompetitorStatus: parseCompetitorStatusId(
    '88888888-8888-4888-8888-888888888888'
  ),
  user: parseUserId('99999999-9999-4999-8999-999999999999'),
  secondUser: parseUserId('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),
  coach: parseUserId('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'),
  organization: parseOrganizationId('cccccccc-cccc-4ccc-8ccc-cccccccccccc'),
  otherOrganization: parseOrganizationId(
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
  ),
} as const;

export const makeAthlete = (
  overrides: Partial<AthleteCreation> = {}
): Athlete =>
  Athlete.create({
    id: ids.athlete,
    userId: ids.user,
    firstName: 'Alice',
    lastName: 'Martin',
    birthday: new Date('1995-05-10T00:00:00.000Z'),
    country: 'FR',
    ...overrides,
  });

export const makePersonalRecord = (
  overrides: Partial<PersonalRecordCreation> = {}
): PersonalRecord =>
  PersonalRecord.create({
    id: ids.personalRecord,
    athleteId: ids.athlete,
    exercise: PersonalRecordExercise.create('snatch-id', 'Snatch'),
    weight: 100,
    date: new Date('2024-01-15T00:00:00.000Z'),
    ...overrides,
  });

export const makePhysicalMetric = (
  overrides: Partial<PhysicalMetricCreation> = {}
): PhysicalMetric =>
  PhysicalMetric.create({
    id: ids.physicalMetric,
    athleteId: ids.athlete,
    weight: 80,
    height: null,
    date: new Date('2024-01-15T00:00:00.000Z'),
    ...overrides,
  });

export const makeCompetitorStatus = (
  overrides: Partial<CompetitorStatusCreation> = {}
): CompetitorStatus =>
  CompetitorStatus.create({
    id: ids.competitorStatus,
    athleteId: ids.athlete,
    level: CompetitorLevel.REGIONAL,
    sexCategory: SexCategory.MEN,
    weightCategory: 89,
    endDate: null,
    ...overrides,
  });
