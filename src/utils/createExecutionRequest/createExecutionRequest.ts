import { createPendingRequest } from '../../_internal/_pendingRequests';
import type { ExecutionArgs, ExecutionRequest } from '../../types';

/**
 * 新しい Execution Request を作る
 *
 * store（Redux など）や設定で動くランタイムなど、hook の外で要求を作る場合に使う。
 * `useExecutionAt` の `execute` と同じく、まだ実行されていない要求として作るので、
 * 受け取る部品が後からマウントされた場合も、マウントしたときに実行される。
 *
 * - イベントのハンドラーや store の action の中で作る（レンダリングの途中で作ると、描くたびに新しい要求になる）
 * - 作った要求は、そのまま渡す（写したり `at` だけを取り出したりしない）
 * - 不要になった要求は undefined に戻す（後から描かれた部品で実行されないように）
 * - payload の型が `undefined` を含まなければ、payload は必須
 *
 * @param payload 要求の payload
 * @returns 作った要求
 * @example
 * // store の action
 * set({ focusAt: createExecutionRequest() });
 * set({ scrollToRowAt: createExecutionRequest(50) });
 */
export default function createExecutionRequest<P>(
  payload: P,
): ExecutionRequest<P>;
export default function createExecutionRequest<P = void>(
  ...args: ExecutionArgs<P>
): ExecutionRequest<P>;
export default function createExecutionRequest<P>(
  ...args: [payload?: P]
): ExecutionRequest<P> {
  return createPendingRequest(args[0] as P);
}
