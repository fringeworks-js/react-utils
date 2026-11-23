import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import useExecutionAt from './useExecutionAt';

describe('useExecutionAt', () => {
  it('初期状態は undefined（まだ要求していない）', () => {
    const { result } = renderHook(() => useExecutionAt<string>());

    expect(result.current[0]).toBeUndefined();
  });

  it('execute を呼ぶたびに、at が増える新しい要求になり、payload が更新される', () => {
    const { result } = renderHook(() => useExecutionAt<string>());

    act(() => {
      result.current[1]('first');
    });
    const firstRequest = result.current[0]!;
    expect(firstRequest.payload).toBe('first');
    expect(firstRequest.at).toBeGreaterThan(0);

    act(() => {
      result.current[1]('first');
    });
    const secondRequest = result.current[0]!;
    expect(secondRequest).not.toBe(firstRequest);
    expect(secondRequest.payload).toBe('first');
    expect(secondRequest.at).toBeGreaterThan(firstRequest.at);
  });

  it('payload の要らない要求は、payload が undefined', () => {
    const { result } = renderHook(() => useExecutionAt());

    act(() => {
      result.current[1]();
    });

    expect(result.current[0]?.payload).toBeUndefined();
  });

  it('execute 関数は再レンダーを跨いで同一の参照を保つ', () => {
    const { result, rerender } = renderHook(() => useExecutionAt());
    const firstExecute = result.current[1];

    act(() => {
      firstExecute();
    });
    rerender();

    expect(result.current[1]).toBe(firstExecute);
  });
});
