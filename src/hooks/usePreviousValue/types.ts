import type { EqualityFunction } from '@fringeworks/types';

// 2つの値が等しいかを判定する関数の型（`usePreviousValue` の `isEqual`）。
// 利用者が `@fringeworks/types` を入れずに使えるよう、ここから export する
export type { EqualityFunction } from '@fringeworks/types';

export type UsePreviousValueOptions<T = unknown> = {
  /**
   * 値が一度も変わっていない間に返す値
   */
  initialValue?: T;

  /**
   * 値の比較関数
   * falseの場合に値を更新する
   * 未指定の場合は`Object.is`で比較
   * @param oldValue 最後に確定した値
   * @param newValue 現在の値
   * @returns 同じ値とみなす場合はtrue
   */
  isEqual?: EqualityFunction<T>;
};
