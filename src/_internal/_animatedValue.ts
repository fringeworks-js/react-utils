import type { Formatter } from '@fringeworks/types';

/**
 * `interpolate` を省略したときの補間。日付は時刻の数値で、それ以外は数値として線形に補間する
 * （数値と日付以外で `interpolate` が無い呼び出しは、オーバーロードの型で防いでいる）
 *
 * `a * (1 - t) + b * t` で求め、`t` が 0 と 1 のときにちょうど `a` と `b` になるようにする
 * （`a + (b - a) * t` では、`t` が 1 でも誤差で `b` に戻らないことがある）。
 * どちらかが有限の数でない（`NaN`・`Infinity`・無効な日付）場合は、向かう先が決まらないので補間せず、
 * どの `t` でも `b` を返す（`NaN` から補間し続けて、その後の値に向かえなくなるのを防ぐ）
 */
export function _interpolateDefault(
  a: unknown,
  b: unknown,
): (t: number) => unknown {
  if (a instanceof Date && b instanceof Date) {
    const start = a.getTime();
    const end = b.getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return () => b;
    }
    return (t) => new Date(start * (1 - t) + end * t);
  }
  const start = a as number;
  const end = b as number;
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return () => end;
  }
  return (t) => start * (1 - t) + end * t;
}

/**
 * `isEqual` を省略したときの比較。日付は時刻で、それ以外は `Object.is` で比べる
 * （レンダリングのたびに作る日付で、再レンダリングが止まらなくならないようにする）
 */
export function _isSameValue(a: unknown, b: unknown): boolean {
  if (a instanceof Date && b instanceof Date) {
    return Object.is(a.getTime(), b.getTime());
  }
  return Object.is(a, b);
}

/**
 * `formatter` で値を変える。`formatter` が無ければ値をそのまま返す
 */
export function _formatValue<T, R>(
  formatter: Formatter<T, R> | undefined,
  value: T,
): R {
  if (formatter === undefined) {
    return value as unknown as R;
  }
  return typeof formatter === 'function'
    ? formatter(value)
    : formatter.format(value);
}
