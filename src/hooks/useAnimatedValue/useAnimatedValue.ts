import { useState } from 'react';
import { _formatValue } from '../../_internal/_animatedValue';
import type {
  Formatter,
  UseAnimationEffectOptions,
} from '../useAnimationEffect/types';
import useAnimationEffect from '../useAnimationEffect/useAnimationEffect';
import type { UseAnimatedValueOptions } from './types';

/**
 * 値が変わったときに、表示している値から新しい値へアニメーションし、途中の値を返すhook
 *
 * `useAnimationEffect` で再生し、途中の値をステートに入れて返す（フレームごとに再レンダリングする）。
 * `formatter` を指定すると、変えた値（表示する文字列など）を返し、前と同じなら再レンダリングを省く。
 * 途中の値でレンダリングしたくない場合は、`useAnimationEffect` を使う。
 * アニメーションの途中で値が変わった場合は、その時点の値から新しい値へ再生し直す。
 * `interpolate`・`duration`・`ease` は再生を始めるときの値を使い、変えても再生し直さない（`formatter` は、再生している間は次のフレームから、再生していないときは描画の後に今の値を変え直して、新しいものを使う）。
 * `disabled` を `true` にすると再生せず、値が変わった描画でそのまま新しい値を返す。
 * 比較が毎回falseになる値（レンダリング中に作るオブジェクトや配列など）を渡すと
 * 再レンダリングが止まらなくなるため、参照が安定した値を渡すか、`isEqual`を指定すること。
 *
 * @param value 新しい値
 * @param options オプション。数値と日付以外の値では `interpolate` が必須
 * @returns 表示する値（`formatter` を指定した場合は変えた値）
 */
function useAnimatedValue(
  value: number,
  options?: UseAnimatedValueOptions<number> & { formatter?: undefined },
): number;
function useAnimatedValue<R>(
  value: number,
  options: UseAnimatedValueOptions<number, R> & {
    formatter: Formatter<number, R>;
  },
): R;
function useAnimatedValue(
  value: Date,
  options?: UseAnimatedValueOptions<Date> & { formatter?: undefined },
): Date;
function useAnimatedValue<R>(
  value: Date,
  options: UseAnimatedValueOptions<Date, R> & {
    formatter: Formatter<Date, R>;
  },
): R;
function useAnimatedValue<T>(
  value: T,
  options: UseAnimatedValueOptions<T> &
    Required<Pick<UseAnimatedValueOptions<T>, 'interpolate'>> & {
      formatter?: undefined;
    },
): T;
function useAnimatedValue<T, R>(
  value: T,
  options: UseAnimatedValueOptions<T, R> &
    Required<Pick<UseAnimatedValueOptions<T, R>, 'interpolate' | 'formatter'>>,
): R;
function useAnimatedValue<T, R>(
  value: T,
  options: UseAnimatedValueOptions<T, R> = {},
): R {
  const disabled = options.disabled ?? false;
  const [displayValue, setDisplayValue] = useState(() =>
    _formatValue(
      options.formatter,
      !disabled && options.initialValue !== undefined
        ? options.initialValue
        : value,
    ),
  );

  // 数値と日付以外で interpolate が無い呼び出しは、オーバーロードの型で防いでいる
  useAnimationEffect(
    value,
    (next: R) => {
      setDisplayValue(() => next);
    },
    options as UseAnimationEffectOptions<T, R> &
      Required<
        Pick<UseAnimationEffectOptions<T, R>, 'interpolate' | 'formatter'>
      >,
  );

  // 無効のときは、値が変わった描画でそのまま新しい値を返す（エフェクトを待たない）
  return disabled ? _formatValue(options.formatter, value) : displayValue;
}

export default useAnimatedValue;
