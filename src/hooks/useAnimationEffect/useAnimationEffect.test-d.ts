import { describe, expectTypeOf, it } from 'vitest';
import useAnimationEffect from './useAnimationEffect';

declare const count: number;
declare const date: Date;
declare const point: { x: number };
declare const interpolatePoint: (
  a: { x: number },
  b: { x: number },
) => (t: number) => { x: number };

describe('useAnimationEffect の型', () => {
  it('数値と日付は interpolate を省略でき、コールバックと戻り値は値と同じ型', () => {
    expectTypeOf(
      useAnimationEffect(count, (value) => {
        expectTypeOf(value).toEqualTypeOf<number>();
      }),
    ).toEqualTypeOf<number>();
    expectTypeOf(
      useAnimationEffect(date, (value) => {
        expectTypeOf(value).toEqualTypeOf<Date>();
      }),
    ).toEqualTypeOf<Date>();
  });

  it('formatter を指定すると、コールバックと戻り値は formatter の戻り値の型', () => {
    expectTypeOf(
      useAnimationEffect(
        count,
        (value) => {
          expectTypeOf(value).toEqualTypeOf<string>();
        },
        { formatter: new Intl.NumberFormat('ja-JP') },
      ),
    ).toEqualTypeOf<string>();
    expectTypeOf(
      useAnimationEffect(
        date,
        (value) => {
          expectTypeOf(value).toEqualTypeOf<string>();
        },
        { formatter: new Intl.DateTimeFormat('ja-JP') },
      ),
    ).toEqualTypeOf<string>();
    expectTypeOf(
      useAnimationEffect(count, () => {}, { formatter: (value) => value > 50 }),
    ).toEqualTypeOf<boolean>();
  });

  it('数値と日付以外は interpolate が必須', () => {
    expectTypeOf(
      useAnimationEffect(
        point,
        (value) => {
          expectTypeOf(value).toEqualTypeOf<{ x: number }>();
        },
        { interpolate: interpolatePoint },
      ),
    ).toEqualTypeOf<{ x: number }>();
    expectTypeOf(
      useAnimationEffect(point, () => {}, {
        interpolate: interpolatePoint,
        formatter: ({ x }) => `${x}px`,
      }),
    ).toEqualTypeOf<string>();

    // @ts-expect-error interpolate が無い
    useAnimationEffect(point, () => {});
    // @ts-expect-error interpolate が無い
    useAnimationEffect(point, () => {}, { formatter: ({ x }) => `${x}px` });
  });
});
