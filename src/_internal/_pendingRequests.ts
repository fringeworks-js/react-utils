import type { ExecutionRequest } from '../types';
import markAt from './_markAt';

/**
 * まだどの部品も実行していない Execution Request
 *
 * 要求のオブジェクトの参照で覚える。ほかの値と偶然一致することはなく、
 * 使われなくなった要求は回収される。
 */
const pendingRequests = new WeakSet<ExecutionRequest<unknown>>();

/**
 * 新しい Execution Request を作り、まだ実行していない要求として覚える
 * @param payload 要求の payload
 * @returns 作った要求
 */
export function createPendingRequest<P>(payload: P): ExecutionRequest<P> {
  const request: ExecutionRequest<P> = { at: markAt(), payload };
  pendingRequests.add(request);
  return request;
}

/**
 * 要求がまだ実行されていなければ、実行したものとして覚え直す
 * @param request 受け取った要求
 * @returns まだ実行されていなかった場合は true
 */
export function takePendingRequest(
  request: ExecutionRequest<unknown>,
): boolean {
  return pendingRequests.delete(request);
}
