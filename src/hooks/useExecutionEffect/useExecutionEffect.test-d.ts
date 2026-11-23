import { describe, expectTypeOf, it } from 'vitest';
import type {
  AnyExecutionRequest,
  ExecutionMark,
  ExecutionRequest,
} from '../../types';
import useExecutionLayoutEffect from '../useExecutionLayoutEffect';
import useExecutionEffect from './useExecutionEffect';

declare const scrollToRowAt: ExecutionRequest<number> | undefined;
declare const focusAt: AnyExecutionRequest | undefined;
declare const mark: ExecutionMark;

describe.each([useExecutionEffect, useExecutionLayoutEffect])(
  'useExecutionEffect・useExecutionLayoutEffect の型',
  (useHook) => {
    it('payload を使う操作は、コールバックに payload の型を渡す', () => {
      useHook(scrollToRowAt, (payload) => {
        expectTypeOf(payload).toEqualTypeOf<number>();
      });
    });

    it('payload を使わない操作は、どの要求も受け取れる', () => {
      useHook(focusAt, () => {});
      useHook(mark, () => {});
      useHook(scrollToRowAt, () => {});
    });

    it('ExecutionMark を受け取るときは、payload を受け取れない', () => {
      // @ts-expect-error 数の印には payload が無い
      useHook(mark, (payload: number) => payload);
      // @ts-expect-error 数の印を含む型には payload が無い
      useHook(focusAt, (payload: unknown) => payload);
    });
  },
);
