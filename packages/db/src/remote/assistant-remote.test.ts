import { describe, expect, it } from 'vitest';
import { classifyAssistantReply } from './assistant-remote';

const reply = {
  type: 'draft',
  kind: 'out',
  amount: 25_000,
  note: 'Makan',
  pocket: 0,
  day: '2026-12-29',
  salary: false,
};

describe('classifyAssistantReply', () => {
  it('memetakan balasan Edge Function ke hasil UI', () => {
    expect(classifyAssistantReply(200, { reply })).toEqual({ kind: 'reply', reply });
    expect(classifyAssistantReply(429, { error: 'photos' })).toEqual({
      kind: 'rest',
      reason: 'photos',
    });
    expect(classifyAssistantReply(403, { error: 'no_consent' })).toEqual({ kind: 'no_consent' });
    expect(classifyAssistantReply(503, { error: 'not_configured' })).toEqual({ kind: 'not_ready' });
    expect(classifyAssistantReply(503, { error: 'ai_key' })).toEqual({ kind: 'bad_key' });
    expect(classifyAssistantReply(503, { error: 'ai_balance' })).toEqual({ kind: 'no_balance' });
    expect(classifyAssistantReply(404, null)).toEqual({ kind: 'not_ready' });
    expect(classifyAssistantReply(400, { error: 'wrong_clock' })).toEqual({ kind: 'wrong_clock' });
    expect(classifyAssistantReply(0, null)).toEqual({ kind: 'offline' });
  });

  it('balasan yang bentuknya salah tidak pernah sampai ke layar', () => {
    expect(classifyAssistantReply(200, { reply: { ...reply, amount: -1 } }).kind).toBe('error');
    expect(classifyAssistantReply(429, { error: 'lain' }).kind).toBe('error');
    expect(classifyAssistantReply(502, { error: 'ai_failed' }).kind).toBe('error');
  });
});
