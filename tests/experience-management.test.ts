import { describe, expect, it } from 'bun:test';
import { canDeleteExperience, isExperienceBookable } from '../src/lib/experience-management';

describe('experience management', () => {
  it('only permits permanent deletion when there are no bookings', () => {
    expect(canDeleteExperience(0)).toBe(true);
    expect(canDeleteExperience(1)).toBe(false);
    expect(canDeleteExperience(8)).toBe(false);
  });

  it('prevents hidden experiences from being booked', () => {
    expect(isExperienceBookable({ is_hidden: true })).toBe(false);
    expect(isExperienceBookable({ is_hidden: false })).toBe(true);
  });

  it('does not offer missing or unavailable services', () => {
    expect(isExperienceBookable(null)).toBe(false);
    expect(isExperienceBookable({ is_hidden: false }, false)).toBe(false);
  });
});