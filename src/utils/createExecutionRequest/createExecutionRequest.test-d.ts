import { describe, expectTypeOf, it } from 'vitest';
import type { ExecutionRequest } from '../../types';
import createExecutionRequest from './createExecutionRequest';

describe('createExecutionRequest の型', () => {
  it('payload から型を推論する', () => {
    expectTypeOf(createExecutionRequest(5)).toEqualTypeOf<
      ExecutionRequest<number>
    >();
    expectTypeOf(createExecutionRequest()).toEqualTypeOf<
      ExecutionRequest<void>
    >();
  });

  it('payload の型が undefined を含まなければ、payload は必須', () => {
    createExecutionRequest<number>(5);
    // @ts-expect-error payload が必須
    createExecutionRequest<number>();
    createExecutionRequest<number | undefined>();
  });
});
