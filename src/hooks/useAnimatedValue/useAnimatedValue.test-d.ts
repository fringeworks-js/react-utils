import { describe, expectTypeOf, it } from 'vitest';
import useAnimatedValue from './useAnimatedValue';

declare const count: number;
declare const date: Date;
declare const point: { x: number };
declare const interpolatePoint: (
  a: { x: number },
  b: { x: number },
) => (t: number) => { x: number };

describe('useAnimatedValue の型', () => {
  it('数値と日付は interpolate を省略でき、値と同じ型を返す', () => {
    expectTypeOf(useAnimatedValue(count)).toEqualTypeOf<number>();
    expectTypeOf(useAnimatedValue(5)).toEqualTypeOf<number>();
    expectTypeOf(useAnimatedValue(date)).toEqualTypeOf<Date>();
  });

  it('formatter を指定すると、formatter の戻り値の型を返す', () => {
    expectTypeOf(
      useAnimatedValue(count, { formatter: new Intl.NumberFormat('ja-JP') }),
    ).toEqualTypeOf<string>();
    expectTypeOf(
      useAnimatedValue(date, { formatter: new Intl.DateTimeFormat('ja-JP') }),
    ).toEqualTypeOf<string>();
    expectTypeOf(
      useAnimatedValue(count, { formatter: (value) => value > 50 }),
    ).toEqualTypeOf<boolean>();
  });

  it('数値と日付以外は interpolate が必須', () => {
    expectTypeOf(
      useAnimatedValue(point, { interpolate: interpolatePoint }),
    ).toEqualTypeOf<{ x: number }>();
    expectTypeOf(
      useAnimatedValue(point, {
        interpolate: interpolatePoint,
        formatter: ({ x }) => `${x}px`,
      }),
    ).toEqualTypeOf<string>();

    // @ts-expect-error interpolate が無い
    useAnimatedValue(point);
    // @ts-expect-error interpolate が無い
    useAnimatedValue(point, { formatter: ({ x }) => `${x}px` });
  });
});
