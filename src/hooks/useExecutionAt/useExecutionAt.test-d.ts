import { describe, expectTypeOf, it } from 'vitest';
import type { ExecutionRequest } from '../../types';
import useExecutionAt from './useExecutionAt';

describe('useExecutionAt の型', () => {
  it('要求は、まだ要求していなければ undefined', () => {
    const [request] = useExecutionAt<number>();
    expectTypeOf(request).toEqualTypeOf<ExecutionRequest<number> | undefined>();
  });

  it('payload の型が undefined を含まなければ、payload は必須', () => {
    const [, scrollTo] = useExecutionAt<number>();
    scrollTo(5);
    // @ts-expect-error payload が必須
    scrollTo();
  });

  it('payload の型が undefined を含めば、payload を省略できる', () => {
    const [, scrollTo] = useExecutionAt<number | undefined>();
    scrollTo();
    scrollTo(5);
    const [, focus] = useExecutionAt();
    focus();
  });
});
