import { describe, expect, it } from 'vitest';
import { classifyCoachReply } from './coach-remote';

describe('classifyCoachReply', () => {
  it('memetakan status Edge Function ke hasil UI', () => {
    expect(classifyCoachReply(201, { status: 'created', reportId: 'r1' })).toEqual({
      kind: 'created',
      reportId: 'r1',
    });
    expect(classifyCoachReply(409, { status: 'exists', reportId: 'r1' })).toEqual({
      kind: 'exists',
      reportId: 'r1',
    });
    expect(classifyCoachReply(403, { error: 'coach_disabled' })).toEqual({ kind: 'disabled' });
    expect(classifyCoachReply(0, null)).toEqual({ kind: 'offline' });
    expect(classifyCoachReply(500, { error: 'internal' })).toEqual({ kind: 'error' });
    expect(classifyCoachReply(201, 'aneh')).toEqual({ kind: 'created', reportId: null });
  });
});
