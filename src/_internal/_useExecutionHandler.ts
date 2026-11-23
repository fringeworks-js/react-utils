import { useCallback, useRef } from 'react';
import useLatestRef from '../hooks/useLatestRef';
import type { ExecutionMark, ExecutionRequest } from '../types';
import { takePendingRequest } from './_pendingRequests';

/**
 * 受け取った要求の印（`at`、または ExecutionMark の値）を返す
 */
const getMark = (
  request: ExecutionRequest<unknown> | ExecutionMark | undefined,
): number | undefined => (typeof request === 'number' ? request : request?.at);

/**
 * Execution Request を受け取り、要求があれば処理を実行する関数を返すフック
 *
 * `useExecutionEffect`・`useExecutionLayoutEffect` に共通の処理。返す関数をエフェクトで呼ぶ。
 *
 * - マウントしたとき（最初のエフェクト）は、まだどの部品も実行していない要求（`useExecutionAt`・`createExecutionRequest` で作ったもの）だけを実行する。
 *   ほかの部品が実行済みの要求や、ExecutionMark（数値）は実行せず、基準にする
 * - その後は、印（`at`、または ExecutionMark の値）が前回と違うときに実行する。印は `markAt()` で作ったものでなくてよい（カウンターなども使える）
 * - 印が `0`（まだ要求していない）や undefined（要求なし）の場合は実行しない
 * - 一度実行した要求は、エフェクトが再実行されても（StrictMode など）実行しない
 * - 実行した要求は、ほかの部品が後からマウントしても実行しない
 * - コールバックは最新のものを呼ぶ
 *
 * 未実行かどうかの判断と覚え直しは、エフェクトの中で行う（レンダリングは捨てられることがあるため）。
 *
 * @param request 受け取った Execution Request。undefined の場合は要求なし
 * @param callback 要求があったときに実行する処理
 * @returns エフェクトで呼ぶ関数。参照は request が変わったときだけ変わる
 */
export default function useExecutionHandler<P>(
  request: ExecutionRequest<P> | ExecutionMark | undefined,
  callback: (payload: P | undefined) => void,
): () => void {
  const callbackRef = useLatestRef(callback);
  // 前回実行した（またはマウントしたときに基準にした）印。undefined はまだエフェクトを実行していない
  const handledRef = useRef<{ mark: number | undefined } | undefined>(
    undefined,
  );

  return useCallback(() => {
    const mark = getMark(request);
    const isFirst = handledRef.current === undefined;
    if (isFirst) {
      handledRef.current = { mark };
      if (typeof request !== 'object' || !takePendingRequest(request)) {
        return;
      }
    } else {
      if (
        mark === undefined ||
        mark === 0 ||
        Object.is(mark, handledRef.current?.mark)
      ) {
        return;
      }
      handledRef.current = { mark };
      if (typeof request === 'object') {
        takePendingRequest(request);
      }
    }
    callbackRef.current(
      typeof request === 'number' ? undefined : request?.payload,
    );
  }, [request, callbackRef]);
}
