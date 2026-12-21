import { describe, expect, it } from 'vitest';
import { ids, makePhysicalMetric } from '../test/fixtures';
import {
  PhysicalMetric,
  PhysicalMetricAthleteIdIsRequiredError,
  PhysicalMetricDateMustBeValidError,
  PhysicalMetricHeightMustBePositiveError,
  PhysicalMetricValueIsRequiredError,
  PhysicalMetricWeightMustBePositiveError,
} from './physical-metric';

describe('PhysicalMetric domain', () => {
  it('creates a metric when at least one value is provided', () => {
    const metric = PhysicalMetric.create({
      id: ids.physicalMetric,
      athleteId: ids.athlete,
      weight: 80,
      height: null,
    });

    expect(metric.weight).toBe(80);
    expect(metric.height).toBeNull();
    expect(metric.date).toBeInstanceOf(Date);
  });

  it('amends explicit nullable values without mutating the original', () => {
    const metric = makePhysicalMetric({ height: 180 });
    const amended = metric.amend({ weight: null, height: 181 });

    expect(amended).not.toBe(metric);
    expect(amended.weight).toBeNull();
    expect(amended.height).toBe(181);
    expect(metric.weight).toBe(80);
    expect(metric.height).toBe(180);
  });

  it('rejects a missing athlete id', () => {
    expect(() =>
      PhysicalMetric.create({
        id: ids.physicalMetric,
        athleteId: '' as typeof ids.athlete,
        weight: 80,
      })
    ).toThrow(PhysicalMetricAthleteIdIsRequiredError);
  });

  it('rejects a metric without weight or height', () => {
    expect(() =>
      PhysicalMetric.create({
        id: ids.physicalMetric,
        athleteId: ids.athlete,
        weight: null,
        height: null,
      })
    ).toThrow(PhysicalMetricValueIsRequiredError);
  });

  it.each([0, -1])('rejects a non-positive weight: %s', (weight) => {
    expect(() =>
      PhysicalMetric.create({
        id: ids.physicalMetric,
        athleteId: ids.athlete,
        weight,
        height: null,
      })
    ).toThrow(PhysicalMetricWeightMustBePositiveError);
  });

  it.each([0, -1])('rejects a non-positive height: %s', (height) => {
    expect(() =>
      PhysicalMetric.create({
        id: ids.physicalMetric,
        athleteId: ids.athlete,
        weight: null,
        height,
      })
    ).toThrow(PhysicalMetricHeightMustBePositiveError);
  });

  it('rejects an invalid date', () => {
    expect(() =>
      PhysicalMetric.create({
        id: ids.physicalMetric,
        athleteId: ids.athlete,
        weight: 80,
        date: new Date('invalid'),
      })
    ).toThrow(PhysicalMetricDateMustBeValidError);
  });
});
