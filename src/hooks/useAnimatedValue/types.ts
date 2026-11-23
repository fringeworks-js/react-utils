import type { UseAnimationEffectOptions } from '../useAnimationEffect/types';

/**
 * `useAnimatedValue` のオプション（`useAnimationEffect` のオプションと同じ）
 *
 * `T` はアニメーションする値、`R` は `formatter` で変えた値（`formatter` が無ければ `T`）の型
 */
export type UseAnimatedValueOptions<T, R = T> = UseAnimationEffectOptions<T, R>;
