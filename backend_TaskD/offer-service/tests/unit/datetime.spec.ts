import { describe, expect, it } from 'vitest';
import {
  isDeadlineFarEnough,
  isDeadlineOpen,
  startOfNextUtcDay,
} from '../../src/utils/datetime.js';

describe('utilitaires de date UTC', () => {
  it('calcule minuit UTC du lendemain', () => {
    expect(
      startOfNextUtcDay(new Date('2026-11-27T23:30:00Z')).toISOString(),
    ).toBe('2026-11-28T00:00:00.000Z');
    expect(
      startOfNextUtcDay(new Date('2026-11-27T01:00:00+02:00')).toISOString(),
    ).toBe('2026-11-27T00:00:00.000Z');
  });

  it('accepte minuit UTC du lendemain et refuse juste avant', () => {
    const now = new Date('2026-11-27T23:30:00Z');
    expect(isDeadlineFarEnough('2026-11-28T00:00:00Z', now)).toBe(true);
    expect(isDeadlineFarEnough('2026-11-27T23:59:00Z', now)).toBe(false);
  });

  it('considère une deadline ouverte seulement si elle est future en UTC', () => {
    const now = new Date('2026-11-27T23:30:00Z');
    expect(isDeadlineOpen('2026-11-27T23:31:00Z', now)).toBe(true);
    expect(isDeadlineOpen('2026-11-27T23:30:00Z', now)).toBe(false);
    expect(isDeadlineOpen('pas une date', now)).toBe(false);
  });
});
