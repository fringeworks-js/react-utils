import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import useAnimationEffect from './useAnimationEffect';

/**
 * requestAnimationFrame と performance.now を差し替え、
 * `frame(now)` で任意の時刻のフレームを進められるようにする
 */
function setupFrames() {
  let callbacks = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  let current = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => current);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    callbacks.set(++frameId, cb);
    return frameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    callbacks.delete(id);
  });
  return {
    frame(now: number) {
      current = now;
      const pending = callbacks;
      callbacks = new Map();
      act(() => {
        pending.forEach((cb) => cb(now));
      });
    },
    get pendingCount() {
      return callbacks.size;
    },
  };
}

describe('useAnimationEffect', () => {
  let frames: ReturnType<typeof setupFrames>;

  beforeEach(() => {
    frames = setupFrames();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('初回は値をそのまま返し、再生しない', () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useAnimationEffect(10, callback));
    expect(result.current).toBe(10);
    expect(callback).not.toHaveBeenCalled();
    expect(frames.pendingCount).toBe(0);
  });

  it('途中の値はコールバックに渡し、再生している間は再レンダリングしない', () => {
    const callback = vi.fn();
    let renderCount = 0;
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) => {
        renderCount += 1;
        return useAnimationEffect(value, callback, { duration: 100 });
      },
      { initialProps: { value: 0 } },
    );

    rerender({ value: 100 });
    const rendersBeforePlay = renderCount;

    frames.frame(25);
    expect(callback).toHaveBeenLastCalledWith(25);
    frames.frame(50);
    expect(callback).toHaveBeenLastCalledWith(50);
    expect(result.current).toBe(0);
    expect(renderCount).toBe(rendersBeforePlay);
  });

  it('最後まで再生したときに、戻り値を新しい値にする', () => {
    const callback = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) =>
        useAnimationEffect(value, callback, { duration: 100 }),
      { initialProps: { value: 0 } },
    );

    rerender({ value: 100 });
    frames.frame(100);
    expect(callback).toHaveBeenLastCalledWith(100);
    expect(result.current).toBe(100);
    expect(frames.pendingCount).toBe(0);
  });

  it('戻り値は interpolator が t = 1 で返した値にする', () => {
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) =>
        useAnimationEffect(value, () => {}, {
          duration: 100,
          interpolate: (a, b) => (t) => Math.round(a + (b - a) * t),
        }),
      { initialProps: { value: 0 } },
    );
    rerender({ value: 10.4 });
    frames.frame(100);
    expect(result.current).toBe(10);
  });

  it('途中で値が変わると、途中の値から再生し直し、戻り値は終わるまで変えない', () => {
    const callback = vi.fn();
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) =>
        useAnimationEffect(value, callback, { duration: 100 }),
      { initialProps: { value: 0 } },
    );

    rerender({ value: 100 });
    frames.frame(50);

    rerender({ value: 0 });
    frames.frame(100);
    expect(callback).toHaveBeenLastCalledWith(25);
    expect(result.current).toBe(0);

    rerender({ value: 200 });
    frames.frame(150);
    expect(result.current).toBe(0);
    frames.frame(250);
    expect(result.current).toBe(200);
  });

  it('途中で、ちょうどその時点の値に変わると、再生をやめて戻り値をその値にする', () => {
    const callback = vi.fn();
    let renderCount = 0;
    const { result, rerender } = renderHook(
      ({ value }: { value: number }) => {
        renderCount += 1;
        return useAnimationEffect(value, callback, { duration: 100 });
      },
      { initialProps: { value: 0 } },
    );

    rerender({ value: 100 });
    frames.frame(50);

    rerender({ value: 50 });
    expect(result.current).toBe(50);
    expect(frames.pendingCount).toBe(0);

    // 戻り値と同じ値に戻したときは、余分な再レンダリングをしない
    const rendersBefore = renderCount;
    rerender({ value: 50 });
    expect(renderCount).toBe(rendersBefore + 1);
  });

  it('initialValue を指定すると、マウントしたときに initialValue から再生する', () => {
    const callback = vi.fn();
    const { result } = renderHook(() =>
      useAnimationEffect(100, callback, { initialValue: 0, duration: 100 }),
    );
    expect(result.current).toBe(0);
    frames.frame(50);
    expect(callback).toHaveBeenLastCalledWith(50);
    expect(result.current).toBe(0);
    frames.frame(100);
    expect(result.current).toBe(100);
  });

  it('StrictMode でも initialValue から再生する', () => {
    const callback = vi.fn();
    renderHook(
      () =>
        useAnimationEffect(100, callback, { initialValue: 0, duration: 100 }),
      { wrapper: StrictMode },
    );
    frames.frame(50);
    expect(callback).toHaveBeenCalledExactlyOnceWith(50);
    expect(frames.pendingCount).toBe(1);
  });

  it('最新のコールバックを呼ぶ', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ value, callback }: { value: number; callback: () => void }) =>
        useAnimationEffect(value, callback, { duration: 100 }),
      { initialProps: { value: 0, callback: first } },
    );
    rerender({ value: 100, callback: first });
    rerender({ value: 100, callback: second });
    frames.frame(50);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(50);
  });

  describe('formatter', () => {
    it('コールバックに渡す値と戻り値を formatter で変え、同じ値ではコールバックを呼ばない', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${Math.floor(v / 10)}`,
          }),
        { initialProps: { value: 0 } },
      );
      expect(result.current).toBe('0');

      rerender({ value: 100 });
      frames.frame(5); // 5 → '0' は前と同じ
      expect(callback).not.toHaveBeenCalled();
      frames.frame(25);
      frames.frame(28); // 28 → '2' は前と同じ
      expect(callback.mock.calls).toEqual([['2']]);
      expect(result.current).toBe('0');

      frames.frame(100);
      expect(callback).toHaveBeenLastCalledWith('10');
      expect(result.current).toBe('10');
    });

    it('Intl.NumberFormat を渡せる', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: new Intl.NumberFormat('en-US', {
              maximumFractionDigits: 0,
            }),
          }),
        { initialProps: { value: 0 } },
      );
      rerender({ value: 2000 });
      frames.frame(50);
      expect(callback).toHaveBeenLastCalledWith('1,000');
      frames.frame(100);
      expect(result.current).toBe('2,000');
    });

    it('新しい formatter は次のフレームから使う', () => {
      const callback = vi.fn();
      const { rerender } = renderHook(
        ({ value, suffix }: { value: number; suffix: string }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${v}${suffix}`,
          }),
        { initialProps: { value: 0, suffix: 'px' } },
      );
      rerender({ value: 100, suffix: 'px' });
      frames.frame(25);
      expect(callback).toHaveBeenLastCalledWith('25px');
      rerender({ value: 100, suffix: '%' });
      frames.frame(50);
      expect(callback).toHaveBeenLastCalledWith('50%');
    });
  });

  describe('日付', () => {
    it('interpolate を省略すると、時刻で線形に補間する', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: Date }) =>
          useAnimationEffect(value, callback, { duration: 100 }),
        { initialProps: { value: new Date(0) } },
      );
      rerender({ value: new Date(1000) });
      frames.frame(50);
      expect(callback).toHaveBeenLastCalledWith(new Date(500));
      frames.frame(100);
      expect(result.current).toEqual(new Date(1000));
    });

    it('同じ時刻の日付は、作り直しても同じ値とみなす', () => {
      let renderCount = 0;
      const { rerender } = renderHook(
        ({ time }: { time: number }) => {
          renderCount += 1;
          return useAnimationEffect(new Date(time), () => {});
        },
        { initialProps: { time: 0 } },
      );
      rerender({ time: 0 });
      expect(renderCount).toBe(2);
      expect(frames.pendingCount).toBe(0);
    });
  });

  describe('既定の補間', () => {
    it('小数でも、最後まで再生するとちょうど新しい値になる', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, { duration: 100 }),
        { initialProps: { value: 66.39 } },
      );
      rerender({ value: 6.99 });
      frames.frame(100);
      // a + (b - a) * t では 6.990000000000002 になる
      expect(callback).toHaveBeenLastCalledWith(6.99);
      expect(result.current).toBe(6.99);
    });

    it('NaN になっても、その後の値に向かえる', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, { duration: 100 }),
        { initialProps: { value: 10 } },
      );
      rerender({ value: NaN });
      frames.frame(50);
      // 有限の数でない値は補間せず、最初のフレームで新しい値にする
      expect(callback).toHaveBeenLastCalledWith(NaN);
      frames.frame(100);
      expect(result.current).toBeNaN();

      rerender({ value: 20 });
      frames.frame(150);
      expect(callback).toHaveBeenLastCalledWith(20);
      frames.frame(200);
      expect(result.current).toBe(20);
    });

    it('Infinity からも補間せずに新しい値にする', () => {
      const callback = vi.fn();
      const { rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, { duration: 100 }),
        { initialProps: { value: Infinity } },
      );
      rerender({ value: 5 });
      frames.frame(10);
      expect(callback).toHaveBeenLastCalledWith(5);
    });

    it('無効な日付からも補間せずに新しい値にする', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: Date }) =>
          useAnimationEffect(value, callback, { duration: 100 }),
        { initialProps: { value: new Date(NaN) } },
      );
      rerender({ value: new Date(1000) });
      frames.frame(10);
      expect(callback).toHaveBeenLastCalledWith(new Date(1000));
      frames.frame(100);
      expect(result.current).toEqual(new Date(1000));
    });
  });

  describe('再生していないときの formatter の変更', () => {
    it('今の値を新しい formatter で変え直し、コールバックと戻り値に反映する', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value, suffix }: { value: number; suffix: string }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${v}${suffix}`,
          }),
        { initialProps: { value: 10, suffix: 'px' } },
      );
      expect(result.current).toBe('10px');
      rerender({ value: 10, suffix: '%' });
      expect(callback).toHaveBeenLastCalledWith('10%');
      expect(result.current).toBe('10%');
      expect(frames.pendingCount).toBe(0);
    });

    it('描画のたびに作る formatter でも、変えた値が同じなら何もしない', () => {
      const callback = vi.fn();
      let renderCount = 0;
      const { rerender } = renderHook(
        ({ value }: { value: number }) => {
          renderCount += 1;
          return useAnimationEffect(value, callback, {
            formatter: (v) => `${v}px`,
          });
        },
        { initialProps: { value: 10 } },
      );
      rerender({ value: 10 });
      rerender({ value: 10 });
      expect(renderCount).toBe(3);
      expect(callback).not.toHaveBeenCalled();
    });

    it('再生している間の変更では、戻り値を途中の値にしない', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value, suffix }: { value: number; suffix: string }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${v}${suffix}`,
          }),
        { initialProps: { value: 0, suffix: 'px' } },
      );
      rerender({ value: 100, suffix: 'px' });
      frames.frame(50);
      rerender({ value: 100, suffix: '%' });
      expect(result.current).toBe('0px');
      frames.frame(100);
      expect(result.current).toBe('100%');
    });

    it('途中で値が変わって再生し直すときも、戻り値を途中の値にしない', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value, suffix }: { value: number; suffix: string }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${v}${suffix}`,
          }),
        { initialProps: { value: 0, suffix: 'px' } },
      );
      rerender({ value: 100, suffix: 'px' });
      frames.frame(50);
      rerender({ value: 0, suffix: '%' });
      expect(result.current).toBe('0px');
      frames.frame(100);
      expect(callback).toHaveBeenLastCalledWith('25%');
    });
  });

  describe('disabled', () => {
    it('再生せず、値が変わった描画でそのまま新しい値を返す', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value }: { value: number }) =>
          useAnimationEffect(value, callback, {
            duration: 100,
            formatter: (v) => `${v}px`,
            disabled: true,
          }),
        { initialProps: { value: 0 } },
      );
      rerender({ value: 100 });
      expect(result.current).toBe('100px');
      expect(callback).toHaveBeenLastCalledWith('100px');
      expect(frames.pendingCount).toBe(0);
    });

    it('マウントしたときに initialValue から再生しない', () => {
      const callback = vi.fn();
      const { result } = renderHook(() =>
        useAnimationEffect(100, callback, {
          initialValue: 0,
          disabled: true,
        }),
      );
      expect(result.current).toBe(100);
      expect(callback).not.toHaveBeenCalled();
      expect(frames.pendingCount).toBe(0);
    });

    it('再生している間に true にすると、止めて新しい値にする', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value, disabled }: { value: number; disabled: boolean }) =>
          useAnimationEffect(value, callback, { duration: 100, disabled }),
        { initialProps: { value: 0, disabled: false } },
      );
      rerender({ value: 100, disabled: false });
      frames.frame(50);
      expect(callback).toHaveBeenLastCalledWith(50);
      rerender({ value: 100, disabled: true });
      expect(result.current).toBe(100);
      expect(callback).toHaveBeenLastCalledWith(100);
      expect(frames.pendingCount).toBe(0);
    });

    it('false に戻すと、次に値が変わったときから、その時点の値を起点に再生する', () => {
      const callback = vi.fn();
      const { result, rerender } = renderHook(
        ({ value, disabled }: { value: number; disabled: boolean }) =>
          useAnimationEffect(value, callback, { duration: 100, disabled }),
        { initialProps: { value: 0, disabled: true } },
      );
      rerender({ value: 100, disabled: true });
      rerender({ value: 100, disabled: false });
      expect(result.current).toBe(100);
      expect(frames.pendingCount).toBe(0);
      rerender({ value: 200, disabled: false });
      frames.frame(50);
      expect(callback).toHaveBeenLastCalledWith(150);
      expect(result.current).toBe(100);
      frames.frame(100);
      expect(result.current).toBe(200);
    });
  });

  it('アンマウントすると再生を止める', () => {
    const { rerender, unmount } = renderHook(
      ({ value }: { value: number }) =>
        useAnimationEffect(value, () => {}, { duration: 100 }),
      { initialProps: { value: 0 } },
    );
    rerender({ value: 100 });
    expect(frames.pendingCount).toBe(1);
    unmount();
    expect(frames.pendingCount).toBe(0);
  });
});
