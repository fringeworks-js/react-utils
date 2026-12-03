import { playInterpolator } from '@fringeworks/web-utils';
import { useEffect, useRef, useState } from 'react';
import {
  _formatValue,
  _interpolateDefault,
  _isSameValue,
} from '../../_internal/_animatedValue';
import useLatestRef from '../useLatestRef/useLatestRef';
import type { Formatter, UseAnimationEffectOptions } from './types';

/**
 * 値が変わったときに、前の値から新しい値へアニメーションし、途中の値をフレームごとにコールバックに渡すhook
 *
 * 途中の値ではレンダリングしないので、DOM に直接書くなど、React を通さずに表示を変えるときに使う。
 * 戻り値は最後まで再生し終えた値で、再生している間は前の値のまま。最後まで再生したときにだけ再レンダリングする。
 * アニメーションの途中で値が変わった場合は、その時点の途中の値から新しい値へ再生し直す（戻り値は変わらない）。
 * ちょうどその時点の途中の値に変わった場合は、再生せずに戻り値をその値にする。
 * `formatter` を指定すると、コールバックに渡す値と戻り値を `formatter` で変えた値にし、前と同じならコールバックを呼ばない。
 * 再生には web-utils の `playInterpolator`（requestAnimationFrame）を使う。
 * `interpolate`・`duration`・`ease` は再生を始めるときの値を使い、変えても再生し直さない（`formatter` は、再生している間は次のフレームから、再生していないときは描画の後に今の値を変え直して、新しいものを使う）。
 * `disabled` を `true` にすると再生せず、値が変わった描画でそのまま新しい値を返す（再生している間に `true` にすると、止めて新しい値にする）。
 * 比較が毎回falseになる値（レンダリング中に作るオブジェクトや配列など）を渡すと
 * 再レンダリングが止まらなくなるため、参照が安定した値を渡すか、`isEqual`を指定すること。
 *
 * @param value 新しい値
 * @param callback フレームごとに途中の値（`formatter` を指定した場合は変えた値）を受け取る関数
 * @param options オプション。数値と日付以外の値では `interpolate` が必須
 * @returns 最後まで再生し終えた値（interpolator が `t` = 1 で返した値を `formatter` で変えたもの）。
 * 初回は `value`（`initialValue` を指定した場合はそれ）
 */
function useAnimationEffect(
  value: number,
  callback: (value: number) => void,
  options?: UseAnimationEffectOptions<number> & { formatter?: undefined },
): number;
function useAnimationEffect<R>(
  value: number,
  callback: (value: R) => void,
  options: UseAnimationEffectOptions<number, R> & {
    formatter: Formatter<number, R>;
  },
): R;
function useAnimationEffect(
  value: Date,
  callback: (value: Date) => void,
  options?: UseAnimationEffectOptions<Date> & { formatter?: undefined },
): Date;
function useAnimationEffect<R>(
  value: Date,
  callback: (value: R) => void,
  options: UseAnimationEffectOptions<Date, R> & {
    formatter: Formatter<Date, R>;
  },
): R;
function useAnimationEffect<T>(
  value: T,
  callback: (value: T) => void,
  options: UseAnimationEffectOptions<T> &
    Required<Pick<UseAnimationEffectOptions<T>, 'interpolate'>> & {
      formatter?: undefined;
    },
): T;
function useAnimationEffect<T, R>(
  value: T,
  callback: (value: R) => void,
  options: UseAnimationEffectOptions<T, R> &
    Required<
      Pick<UseAnimationEffectOptions<T, R>, 'interpolate' | 'formatter'>
    >,
): R;
function useAnimationEffect<T, R>(
  value: T,
  callback: (value: R) => void,
  options: UseAnimationEffectOptions<T, R> = {},
): R {
  const { formatter } = options;
  const disabled = options.disabled ?? false;
  const isEqual = options.isEqual ?? _isSameValue;
  // 無効のときは initialValue から再生しない
  const startValue =
    !disabled && options.initialValue !== undefined
      ? options.initialValue
      : value;
  const [target, setTarget] = useState(value);
  const [settledValue, setSettledValue] = useState(() =>
    _formatValue(options.formatter, startValue),
  );
  // 再生を始めるときに、その時点の値（途中なら途中の値）を読むための参照（エフェクトとコールバックの中でだけ書き換える）
  const currentRef = useRef(startValue);
  // 最後に表示した値（formatter で変えた値）。同じ値でコールバックを呼ばないために使う
  const outputRef = useRef(settledValue);
  // 再生しているか（エフェクトの中でだけ書き換える）
  const playingRef = useRef(false);
  const callbackRef = useLatestRef(callback);
  const optionsRef = useLatestRef(options);

  // レンダリング中にsetStateすることで、値が変わった際に余分なコミットを挟まずに目標の値を更新する
  if (!isEqual(target, value)) {
    setTarget(value);
  }

  useEffect(() => {
    const {
      interpolate = _interpolateDefault as unknown as NonNullable<
        UseAnimationEffectOptions<T, R>['interpolate']
      >,
      duration,
      ease,
      isEqual: isEqualLatest = _isSameValue,
    } = optionsRef.current;
    // 途中の値を formatter で変え、前に表示した値と違うときだけコールバックに渡す
    const show = (next: T) => {
      currentRef.current = next;
      const output = _formatValue(optionsRef.current.formatter, next);
      if (!Object.is(output, outputRef.current)) {
        outputRef.current = output;
        callbackRef.current(output);
      }
    };
    const settle = () => {
      playingRef.current = false;
      const output = outputRef.current;
      setSettledValue((prev) => (Object.is(prev, output) ? prev : output));
    };
    // 無効のときは再生せず（再生していたら止めて）、新しい値にする。
    // 有効に戻したときは、今の値が目標の値になっているので、次に値が変わったときから再生する
    if (disabled) {
      show(target);
      settle();
      return;
    }
    const from = currentRef.current;
    // 今の値が目標の値なら再生しない（マウントしたとき（initialValue が無い場合）や、
    // 再生の途中で、ちょうどその時点の値に変わったとき）。
    // 途中の値で止まっている場合もあるので、今の値を戻り値に反映する
    if (isEqualLatest(from, target)) {
      show(from);
      settle();
      return;
    }
    playingRef.current = true;
    const stop = playInterpolator(interpolate(from, target), show, {
      duration,
      ease,
      onFinish: settle,
    });
    return () => {
      playingRef.current = false;
      stop();
    };
  }, [target, disabled, callbackRef, optionsRef]);

  // 再生していないときに formatter が変わったら、今の値を新しい formatter で変え直す
  // （再生している間は、フレームごとに最新の formatter を使う）。
  // formatter はレンダリングのたびに作られることも多いので、変えた値が前と同じなら何もしない。
  // 再生を始めたかを見るため、再生のエフェクトの後に置く
  useEffect(() => {
    if (playingRef.current) {
      return;
    }
    const output = _formatValue(formatter, currentRef.current);
    if (Object.is(output, outputRef.current)) {
      return;
    }
    outputRef.current = output;
    callbackRef.current(output);
    setSettledValue(() => output);
  }, [formatter, callbackRef]);

  // 無効のときは、値が変わった描画でそのまま新しい値を返す（エフェクトを待たない）
  return disabled ? _formatValue(formatter, value) : settledValue;
}

export default useAnimationEffect;
