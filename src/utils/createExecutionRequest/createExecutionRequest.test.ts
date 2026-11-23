import { describe, expect, it } from 'vitest';
import createExecutionRequest from './createExecutionRequest';

describe('createExecutionRequest', () => {
  it('呼ぶたびに、at の異なる新しい要求を作る', () => {
    const first = createExecutionRequest('a');
    const second = createExecutionRequest('a');

    expect(first).toEqual({ at: first.at, payload: 'a' });
    expect(second).not.toBe(first);
    expect(second.at).toBeGreaterThan(first.at);
  });

  it('payload を省略すると、payload は undefined', () => {
    expect(createExecutionRequest().payload).toBeUndefined();
  });
});
