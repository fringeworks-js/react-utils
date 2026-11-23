import { act, render, renderHook } from '@testing-library/react';
import { StrictMode, useLayoutEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ExecutionRequest } from '../../types';
import createExecutionRequest from '../../utils/createExecutionRequest';
import useExecutionAt from '../useExecutionAt';
import useExecutionLayoutEffect from '../useExecutionLayoutEffect';
import useExecutionEffect from './useExecutionEffect';

type Hook = typeof useExecutionEffect;

/**
 * 呼び出す側と受け取る側を1つの hook で動かす
 */
const renderPair = (useHook: Hook, callback: (payload: string) => void) =>
  renderHook(
    ({ cb }) => {
      const [request, execute] = useExecutionAt<string>();
      useHook(request, cb);
      return { request, execute };
    },
    { initialProps: { cb: callback } },
  );

/**
 * 要求を props で受け取る部品
 */
const renderReceiver = (
  useHook: Hook,
  initialRequest: ExecutionRequest<string> | undefined,
  callback: (payload: string) => void,
) =>
  renderHook(
    ({ request }: { request: ExecutionRequest<string> | undefined }) => {
      useHook(request, callback);
    },
    { initialProps: { request: initialRequest } },
  );

describe.each([
  ['useExecutionEffect', useExecutionEffect],
  ['useExecutionLayoutEffect', useExecutionLayoutEffect],
] as const)('%s', (_, useHook) => {
  it('初期状態（undefined）では実行しない', () => {
    const callback = vi.fn();
    renderPair(useHook, callback);

    expect(callback).not.toHaveBeenCalled();
  });

  it('要求するたびに payload を渡して実行する', () => {
    const callback = vi.fn();
    const { result } = renderPair(useHook, callback);

    act(() => {
      result.current.execute('first');
    });
    act(() => {
      result.current.execute('first');
    });
    act(() => {
      result.current.execute('second');
    });

    expect(callback.mock.calls).toEqual([['first'], ['first'], ['second']]);
  });

  it('要求が変わらない再レンダリングでは実行しない', () => {
    const callback = vi.fn();
    const { result, rerender } = renderPair(useHook, callback);

    act(() => {
      result.current.execute('a');
    });
    rerender({ cb: callback });
    rerender({ cb: callback });

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('コールバックの参照が変わっても実行せず、次の要求では最新のコールバックを呼ぶ', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { result, rerender } = renderPair(useHook, first);

    rerender({ cb: second });
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();

    act(() => {
      result.current.execute('a');
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('a');
  });

  it('次のレンダリングまでに複数回要求した場合は、最後の要求だけを実行する', () => {
    const callback = vi.fn();
    const { result } = renderPair(useHook, callback);

    act(() => {
      result.current.execute('a');
      result.current.execute('b');
    });

    expect(callback.mock.calls).toEqual([['b']]);
  });

  it('undefined は要求なしとして扱い、マウントの後に要求に変わったら実行する', () => {
    const callback = vi.fn();
    const { rerender } = renderReceiver(useHook, undefined, callback);
    const request = createExecutionRequest('after');

    rerender({ request });
    rerender({ request: undefined });

    expect(callback.mock.calls).toEqual([['after']]);
  });

  describe('マウントしたとき', () => {
    it('まだどの部品も実行していない要求は、マウントしたときに実行する', () => {
      const callback = vi.fn();
      renderReceiver(useHook, createExecutionRequest('before'), callback);

      expect(callback.mock.calls).toEqual([['before']]);
    });

    it('描くのと同時に要求すると、マウントしたときに実行する', () => {
      const callback = vi.fn();
      let start: () => void = () => {};

      function Child({ request }: { request: ExecutionRequest | undefined }) {
        useHook(request, callback);
        return null;
      }
      function Parent() {
        const [request, execute] = useExecutionAt();
        const [visible, setVisible] = useState(false);
        start = () => {
          setVisible(true);
          execute();
        };
        return visible ? <Child request={request} /> : null;
      }
      render(<Parent />);

      act(() => {
        start();
      });

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('ほかの部品が実行済みの要求は、作り直した部品で実行しない', () => {
      const callback = vi.fn();
      let execute: (payload: string) => void = () => {};
      let remount: () => void = () => {};

      function Child({
        request,
      }: {
        request: ExecutionRequest<string> | undefined;
      }) {
        useHook(request, callback);
        return null;
      }
      function Parent() {
        const [request, run] = useExecutionAt<string>();
        const [key, setKey] = useState(0);
        execute = run;
        remount = () => {
          setKey((k) => k + 1);
        };
        return <Child key={key} request={request} />;
      }
      render(<Parent />);

      act(() => {
        execute('a');
      });
      act(() => {
        remount();
      });
      expect(callback.mock.calls).toEqual([['a']]);

      act(() => {
        execute('b');
      });
      expect(callback.mock.calls).toEqual([['a'], ['b']]);
    });

    it('写した要求は、まだ実行されていないかが分からないので、マウントしたときに実行しない', () => {
      const callback = vi.fn();
      const request = createExecutionRequest('copied');
      renderReceiver(useHook, { ...request }, callback);

      expect(callback).not.toHaveBeenCalled();
    });

    it('同じ要求を受け取る部品が2つ同時にマウントされると、先の1つだけが実行する', () => {
      const first = vi.fn();
      const second = vi.fn();
      const request = createExecutionRequest('a');

      function Receiver({ callback }: { callback: (payload: string) => void }) {
        useHook(request, callback);
        return null;
      }
      render(
        <>
          <Receiver callback={first} />
          <Receiver callback={second} />
        </>,
      );

      expect(first).toHaveBeenCalledTimes(1);
      expect(second).not.toHaveBeenCalled();
    });

    it('StrictMode でも、マウントしたときの要求を1回だけ実行する', () => {
      const callback = vi.fn();
      const request = createExecutionRequest('a');
      renderHook(
        () => {
          useHook(request, callback);
        },
        { wrapper: StrictMode },
      );

      expect(callback).toHaveBeenCalledTimes(1);
    });
  });

  it('マウントしている部品は、同じ要求をそれぞれ実行する', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender: rerenderFirst } = renderReceiver(
      useHook,
      undefined,
      first,
    );
    const { rerender: rerenderSecond } = renderReceiver(
      useHook,
      undefined,
      second,
    );
    const request = createExecutionRequest('a');

    rerenderFirst({ request });
    rerenderSecond({ request });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('マウントしている部品は、ほかの部品が実行済みの要求でも、受け取ったら実行する', () => {
    const first = vi.fn();
    const second = vi.fn();
    const request = createExecutionRequest('a');
    renderReceiver(useHook, request, first);
    const { rerender } = renderReceiver(useHook, undefined, second);

    rerender({ request });

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('StrictMode でも1回の要求につき1回だけ実行する', () => {
    const callback = vi.fn();
    const { result } = renderHook(
      () => {
        const [request, execute] = useExecutionAt<string>();
        useHook(request, callback);
        return execute;
      },
      { wrapper: StrictMode },
    );

    expect(callback).not.toHaveBeenCalled();

    act(() => {
      result.current('a');
    });

    expect(callback).toHaveBeenCalledTimes(1);
  });
});

describe('実行のタイミング', () => {
  it('useExecutionLayoutEffect はレイアウトの副作用、useExecutionEffect は通常の副作用で実行する', () => {
    const order: string[] = [];
    const { result } = renderHook(() => {
      const [request, execute] = useExecutionAt();
      useExecutionEffect(request, () => {
        order.push('effect');
      });
      useExecutionLayoutEffect(request, () => {
        order.push('layout');
      });
      useLayoutEffect(() => {
        if (request !== undefined) {
          order.push('other layout');
        }
      });
      return execute;
    });

    act(() => {
      result.current();
    });

    expect(order).toEqual(['layout', 'other layout', 'effect']);
  });
});

describe.each([
  ['useExecutionEffect', useExecutionEffect],
  ['useExecutionLayoutEffect', useExecutionLayoutEffect],
] as const)('%s（ExecutionMark）', (_, useHook) => {
  type MarkProps = {
    mark: number | undefined;
    callback: () => void;
  };
  const renderWith = (initialProps: MarkProps) =>
    renderHook(
      ({ mark, callback }: MarkProps) => {
        useHook(mark, callback);
      },
      { initialProps },
    );

  it('値が変わるたびに実行する（カウンター、時刻など）', () => {
    const callback = vi.fn();
    const { rerender } = renderWith({ mark: 0, callback });

    rerender({ mark: 1, callback });
    rerender({ mark: 2, callback });
    rerender({ mark: 1_700_000_000_000, callback });

    expect(callback).toHaveBeenCalledTimes(3);
  });

  it('同じ値を続けて渡しても、2回目は実行しない', () => {
    const callback = vi.fn();
    const { rerender } = renderWith({ mark: 0, callback });

    rerender({ mark: 5, callback });
    rerender({ mark: 5, callback });

    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('マウントしたときに渡されていた値では実行しない', () => {
    const callback = vi.fn();
    const { rerender } = renderWith({ mark: 5, callback });

    rerender({ mark: 5, callback });
    expect(callback).not.toHaveBeenCalled();

    rerender({ mark: 6, callback });
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('0（まだ要求していない）と undefined では実行しない', () => {
    const callback = vi.fn();
    const { rerender } = renderWith({ mark: 3, callback });

    rerender({ mark: 0, callback });
    rerender({ mark: undefined, callback });

    expect(callback).not.toHaveBeenCalled();
  });

  it('payload を使わない操作は、payload のある要求も受け取れる', () => {
    const callback = vi.fn();
    const { rerender } = renderHook(
      ({ request }: { request: ExecutionRequest<number> | undefined }) => {
        useHook(request, callback);
      },
      {
        initialProps: {
          request: undefined as ExecutionRequest<number> | undefined,
        },
      },
    );

    rerender({ request: createExecutionRequest(1) });

    expect(callback).toHaveBeenCalledTimes(1);
  });
});
