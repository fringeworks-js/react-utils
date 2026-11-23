import { useEffect } from 'react';
import useExecutionHandler from '../../_internal/_useExecutionHandler';
import type {
  AnyExecutionRequest,
  ExecutionMark,
  ExecutionRequest,
} from '../../types';

/**
 * Execution Request プロパティ（xxxAt）を受け取り、要求があったときに処理を実行するフック
 *
 * `useExecutionAt`・`createExecutionRequest` と対になる、受け取る側のフック。
 * 命令的なコンポーネントをラップした React のコンポーネントで、プロパティを通じてメソッドを実行する。
 * 処理は画面に表示した後（`useEffect`）に実行する。表示する前に実行する場合は `useExecutionLayoutEffect` を使う。
 *
 * - payload を使う操作は `ExecutionRequest<P>` を受け取り、コールバックに payload を渡す。
 *   payload を使わない操作は `AnyExecutionRequest`（payload の型を問わない要求、または利用者が作る ExecutionMark）を受け取る
 * - 印（`at`、または ExecutionMark の値）が変わったときだけ実行する（`payload` は比べない）
 * - マウントしたときは、まだどの部品も実行していない要求（`useExecutionAt`・`createExecutionRequest` で作ったもの）だけを実行する。
 *   ほかの部品が実行済みの要求や ExecutionMark は実行しない（作り直した部品が、古い要求を実行し直さないように）
 * - 印が `0`（まだ要求していない）や undefined の場合は実行しない
 * - 次のレンダリングまでに複数回要求した場合は、最後の要求だけを実行する
 * - 同じ要求を複数の部品に渡すと、マウントしている部品はそれぞれ実行する
 * - コールバックは最新のものを呼ぶ。参照が変わっても実行しない
 *
 * @param request 受け取った Execution Request。undefined の場合は要求なし
 * @param callback 要求があったときに実行する処理。payload を使う操作では、要求の payload を受け取る
 * @example
 * // 呼び出す側
 * const [undoAt, undo] = useExecutionAt<string>();
 * const [focusAt, focus] = useExecutionAt();
 * <WrappedImperativeComponent undoAt={undoAt} focusAt={focusAt} />
 * // 受け取る側（WrappedImperativeComponent の中）
 * useExecutionEffect(props.undoAt, (payload) => {
 *   instance.undo(payload);
 * });
 * useExecutionEffect(props.focusAt, () => {
 *   instance.focus();
 * });
 */
export default function useExecutionEffect<P>(
  request: ExecutionRequest<P> | undefined,
  callback: (payload: P) => void,
): void;
export default function useExecutionEffect(
  request: AnyExecutionRequest | undefined,
  callback: () => void,
): void;
export default function useExecutionEffect<P>(
  request: ExecutionRequest<P> | ExecutionMark | undefined,
  callback: (payload: P | undefined) => void,
): void {
  const handle = useExecutionHandler(request, callback);

  useEffect(() => {
    handle();
  }, [handle]);
}
