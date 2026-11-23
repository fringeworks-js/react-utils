import type { ExecutionArgs, ExecutionRequest } from '../../types';

/**
 * 戻り値
 */
export type UseExecutionAtResult<P = void> = readonly [
  request: ExecutionRequest<P> | undefined,
  execute: ExecutionFunction<P>,
];

/**
 * 処理実行用関数
 *
 * payload の型が `undefined` を含まなければ、payload は必須
 */
export type ExecutionFunction<P = void> = (...args: ExecutionArgs<P>) => void;
