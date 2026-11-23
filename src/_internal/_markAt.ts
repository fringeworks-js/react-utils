// 直近に払い出した値
let count = 0;

/**
 * 呼び出す度に単調増加する一意な値を返す
 *
 * Execution Request の `at` に使う。
 * @returns 1 から始まり、呼ぶたびに増える値
 */
export default function markAt(): number {
  count += 1;
  return count;
}
