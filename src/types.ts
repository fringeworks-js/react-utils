import type { CSSProperties } from 'react';

/**
 * CSS変数を許容するCSSProperties
 */
export type CSSPropertiesWithVars = CSSProperties & {
  [key: `--${string}`]: string | number | undefined;
};

/**
 * 実行の印（利用者が自分で作る、payload の無い Execution Request）
 *
 * 実体は数値。payload の要らない操作の Execution Request プロパティ（xxxAt）に渡し、値が変わるたびに1回の要求とみなす。
 * **要求のたびに、前回と異なる値にすること**（同じ値を続けて渡しても、2回目は要求とみなさない）。
 * `0` は「まだ要求していない」を表し、実行しない。
 * 数値は、まだ実行されていないかを覚えられないので、マウントしたときに渡されていても実行しない。
 * マウントしたときにも実行したい要求は、`useExecutionAt`・`createExecutionRequest` で作る。
 */
export type ExecutionMark = number;

/**
 * Execution Request（命令の要求）
 *
 * `useExecutionAt`・`createExecutionRequest` で作り、Execution Request プロパティ（xxxAt）に渡す。
 * 要求のたびに新しいオブジェクトを作る。受け取る側は、まだ実行されていない要求なら、マウントしたときにも実行する。
 * 写したり `at` だけを取り出したりすると、まだ実行されていないかが分からなくなるので、そのまま渡す。
 */
export type ExecutionRequest<P = void> = {
  /**
   * 要求ごとに異なる値。受け取る側は、前回と違えば新しい要求とみなす
   */
  readonly at: number;

  /**
   * ペイロード
   */
  readonly payload: P;
};

/**
 * payload を使わない操作が受け取る Execution Request
 *
 * payload の型を問わない Execution Request と、利用者が自分で作る実行の印（`ExecutionMark`）の union。
 * payload の要らない操作（`focus()` など）の Execution Request プロパティの型にする（例: `focusAt?: AnyExecutionRequest`）。
 * グループが受け取った `ExecutionRequest<number>` などを、そのまま中の部品に渡せる。
 */
export type AnyExecutionRequest = ExecutionRequest<unknown> | ExecutionMark;

/**
 * Execution Request を作る関数の引数
 *
 * payload の型が `undefined` を含まなければ、payload は必須。含む場合（`void` を含む）は省略できる。
 */
export type ExecutionArgs<P> = undefined extends P
  ? [payload?: P]
  : [payload: P];
