import type { Formatter } from '@fringeworks/types';

/**
 * `interpolate` を省略したときの補間。日付は時刻の数値で、それ以外は数値として線形に補間する
 * （数値と日付以外で `interpolate` が無い呼び出しは、オーバーロードの型で防いでいる）
 */
export function _interpolateDefault(
  a: unknown,
  b: unknown,
): (t: number) => unknown {
  if (a instanceof Date && b instanceof Date) {
    const start = a.getTime();
    const distance = b.getTime() - start;
    return (t) => new Date(start + distance * t);
  }
  const start = a as number;
  const distance = (b as number) - start;
  return (t) => start + distance * t;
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
