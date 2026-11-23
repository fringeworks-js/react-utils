import { useCallback, useState } from 'react';
import { createPendingRequest } from '../../_internal/_pendingRequests';
import type { ExecutionRequest } from '../../types';
import type { ExecutionFunction, UseExecutionAtResult } from './types';

/**
 * Execution Requestプロパティ(xxxxxAt)へ渡す値と、\
 * 処理実行用のトリガー関数を作るフック。\
 * 命令的コンポーネントをラップしたreactコンポーネントで、\
 * プロパティを通じて命令的コンポーネントのメソッドを実行する仕組みを提供する。
 *
 * - 要求は初期状態では undefined（まだ要求していない）で、`execute` を呼ぶたびに新しい要求になる
 * - payload の型が `undefined` を含まなければ、`execute` の payload は必須。payload の要らない操作は `useExecutionAt()`（`P` は `void`）
 * - `execute` の参照は常に同じ
 * - 次のレンダリングまでに複数回 `execute` を呼んだ場合は、最後の要求だけが渡る
 *
 * @template P 実行時にExecution Requestプロパティに渡すペイロードの型
 * @returns [request, execute]
 * - `request`: 現在のリクエスト。まだ要求していなければ undefined
 * - `execute`: 新しいリクエストを発行する関数
 * @example
 * // 1. Hookの宣言
 * const [undoAt, undo] = useExecutionAt<string>();
 * const [focusAt, focus] = useExecutionAt();
 * // 2. 実行のトリガーになるコンポーネント
 * <button onClick={() => undo('no-123')}>Undo</button>
 * // 3. 処理を実行するコンポーネント
 * <WrappedImperativeComponent undoAt={undoAt} focusAt={focusAt} />
 */
export default function useExecutionAt<P = void>(): UseExecutionAtResult<P> {
  const [executionRequest, setExecutionRequest] = useState<
    ExecutionRequest<P> | undefined
  >(undefined);

  const execute = useCallback<ExecutionFunction<P>>((...args) => {
    setExecutionRequest(createPendingRequest(args[0] as P));
  }, []);

  return [executionRequest, execute];
}
