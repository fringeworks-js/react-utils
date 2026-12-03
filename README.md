# @fringeworks/react-utils

`@fringeworks/react-utils` is a library some will find handy, offering hooks and functions for building React components.

**[日本語のREADMEはこちら](./README.ja.md)**

## Installation

```bash
npm install @fringeworks/react-utils
```

Supports React 18 and 19.

## Usage

You can import everything from the root, or import each feature from its own path.

```ts
// From the root
import { applyDefaultProps, useLatestRef } from '@fringeworks/react-utils';

// From the path of each feature
import applyDefaultProps from '@fringeworks/react-utils/utils/applyDefaultProps';
import useLatestRef from '@fringeworks/react-utils/hooks/useLatestRef';
```

## API

### Hooks

| Hook                                            | Description                                                                            |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `useAnimatedValue(value, options?)`             | Animates to a new value when the value changes, and returns the value in between       |
| `useAnimationEffect(value, callback, options?)` | Passes the values in between to a callback without re-rendering when the value changes |
| `useChangeEffect(dependencies, callback)`       | Runs an operation when the dependency values received through an `xxxOn` prop change   |
| `useChangeLayoutEffect(dependencies, callback)` | A version of `useChangeEffect` that runs before the browser paints                     |
| `useCombinedRefs(...refs)`                      | Returns a callback ref that passes the value to all the given refs                     |
| `useConstant(factory)`                          | Keeps returning the value created on the first render until unmount                    |
| `useControllableState(options)`                 | Handles a state accepted both controlled (`value`) and uncontrolled (`defaultValue`)   |
| `useExecutionAt()`                              | Returns a value for an Execution Request prop and a function that triggers it          |
| `useExecutionEffect(request, callback)`         | Runs an operation when it is requested through an Execution Request prop               |
| `useExecutionLayoutEffect(request, callback)`   | A version of `useExecutionEffect` that runs before the browser paints                  |
| `useIsHydrated()`                               | Returns whether hydration has finished                                                 |
| `useIsMounted()`                                | Returns a function that tells whether the component is mounted                         |
| `useLatestRef(value)`                           | Returns a ref that holds the latest value                                              |
| `usePreviousValue(value, options?)`             | Returns the previous value                                                             |
| `useRerender()`                                 | Returns a function that only triggers a re-render                                      |
| `useStableCallback(callback)`                   | Returns a function with a stable reference that calls the latest callback              |
| `useStableLength(arr)`                          | Ensures that the length of an array does not change across renders                     |

### Functions

| Function                                              | Description                                                                                        |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `applyDefaultProps(props, ...defaults)`               | Fills `undefined` / `null` props with default values                                               |
| `createExecutionRequest(payload?)`                    | Creates an Execution Request outside hooks (in a store, a configuration-driven runtime, and so on) |
| `ensureComponent(component)`                          | Converts a built-in tag (such as `'div'`) into a component                                         |
| `extendElement(element, overrideProps?, ...children)` | Clones an element, merging `className` and `style`                                                 |
| `forEachContent(children, callback)`                  | Iterates over elements, strings, and numbers, looking through Fragments                            |
| `forEachElement(children, callback)`                  | Iterates over elements, looking through Fragments                                                  |
| `getComponentName(Component)`                         | Returns the name of a component, for use in an HOC's `displayName`                                 |
| `setRefCurrent(value, ...refs)`                       | Sets a value to multiple refs and returns a cleanup function                                       |
| `transformContent(children, callback)`                | Maps elements, strings, and numbers to an array, looking through Fragments                         |
| `transformElement(children, callback)`                | Maps elements to an array, looking through Fragments                                               |

### `useAnimatedValue`

```ts
useAnimatedValue<T, R = T>(value: T, options?: UseAnimatedValueOptions<T, R>): R
```

When `value` changes, animates from the displayed value to the new value and returns the value in between. If the value changes during an animation, it heads to the new value from the value at that time. Playback uses `playInterpolator` (`requestAnimationFrame`) from [`@fringeworks/web-utils`](https://www.npmjs.com/package/@fringeworks/web-utils).

Because the value in between is stored in state, it re-renders whenever the value changes while animating. To write the values in between directly to the DOM and avoid re-rendering, use [`useAnimationEffect`](#useanimationeffect).

- On the first render, it returns `value` as is. With `initialValue`, it animates from `initialValue` to `value` on mount (such as a count-up when shown)
- For numbers and dates, `interpolate` can be omitted, and they are interpolated linearly (dates by their time values). For other values, or to change how values are interpolated, pass a function that creates an interpolator from two values to `interpolate`. You can use `interpolate`, `interpolateRgb`, and others from d3-interpolate, or functions from [`@fringeworks/interpolate`](https://www.npmjs.com/package/@fringeworks/interpolate)
- The interpolation used when `interpolate` is omitted reaches exactly the new value at `t` = 1. When either value is not a finite number (`NaN`, `Infinity`, or an invalid date), it does not interpolate and moves to the new value on the first frame. With a function passed to `interpolate`, the handling of non-finite values and the final value are up to that function. To make the final value exactly the new value, wrap it like `(a, b) => { const interpolator = interpolateRgb(a, b); return (t) => (t >= 1 ? b : interpolator(t)); }` (`t` is the eased value, so use an `ease` that returns 1 at `t` = 1)
- With `formatter`, it returns the animated value converted by `formatter` (such as a string to display). The animation itself runs on the original values, so it can continue from the value at that time when the value changes midway. When the converted value is the same as before (`Object.is`), the re-render is skipped (for a count-up shown as integers, it re-renders only on frames where the display changes)
- `interpolate`, `duration`, and `ease` are read when an animation starts. Changing them does not restart the animation. When `formatter` changes, the new one is used from the next frame while animating, and otherwise the current value is converted again after rendering
- With `disabled` set to `true`, it does not animate and returns the new value in the render where the value changes (with `0` for `duration`, the new value comes on the next frame). Setting it to `true` while animating stops the animation and moves to the new value. Setting it back to `false` animates from the value at that time the next time the value changes
- It does not look at the OS setting to reduce motion (`prefers-reduced-motion`). To follow it, pass `true` to `disabled` or `0` to `duration` (for example, `duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800`)
- Dates with the same time are considered the same value. Other values are compared with `Object.is`, so passing values that never compare equal (objects or arrays created during rendering) re-renders endlessly. Pass values with stable references, or specify `isEqual`
- During SSR, it returns `value` (or `initialValue` when specified) converted by `formatter`

```tsx
import { stepInterpolator } from '@fringeworks/interpolate';
import { interpolateRgb } from 'd3-interpolate';

const price = useAnimatedValue(total, {
  duration: 800,
  formatter: new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }),
});
<span>{price}</span>; // '$6,600.00' and so on

const day = useAnimatedValue(deadline, {
  formatter: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }),
});

// Switch in 5 steps
const stepped = useAnimatedValue(total, {
  interpolate: (a, b) => stepInterpolator((t) => a + (b - a) * t, 5),
  formatter: (value) => Math.round(value).toLocaleString(),
});

const color = useAnimatedValue(isError ? 'red' : 'green', {
  interpolate: interpolateRgb,
});
```

| Option          | Type                              | Description                                                                                                                                                                                              |
| --------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `interpolate?`  | `(a: T, b: T) => Interpolator<T>` | Creates an interpolator from the displayed value `a` and the new value `b`. Required for values other than numbers and dates. Defaults to linear interpolation for numbers and dates                     |
| `formatter?`    | `Formatter<T, R>`                 | Converts the animated value into the returned value. Objects with a `format` method, such as `Intl.NumberFormat` and `Intl.DateTimeFormat`, are also accepted. When omitted, the value is returned as is |
| `duration?`     | `number`                          | The animation time in milliseconds. Defaults to `250`                                                                                                                                                    |
| `ease?`         | `EasingFunction`                  | An easing function applied to the elapsed fraction. Defaults to linear                                                                                                                                   |
| `initialValue?` | `T`                               | The value shown on mount. When specified, animates from this value to `value` (not used when `disabled`)                                                                                                 |
| `isEqual?`      | `EqualityFunction<T>`             | A comparison function that returns `true` when the values are considered the same. When omitted, dates are compared by time and other values with `Object.is`                                            |
| `disabled?`     | `boolean`                         | When `true`, does not animate and returns the new value in the render where the value changes. Defaults to `false`                                                                                       |

### `useAnimationEffect`

```ts
useAnimationEffect<T, R = T>(
  value: T,
  callback: (value: R) => void,
  options?: UseAnimationEffectOptions<T, R>,
): R
```

When `value` changes, animates from the previous value to the new value and passes the value in between to `callback` on every frame. It does not render with the values in between, so use it to update the display without going through React, such as by writing directly to the DOM.

The return value is the value that finished playing. It stays at the previous value while animating, and changes to the new value, with a re-render, only when playback reaches the end.

- On the first render, it returns `value`. With `initialValue`, it animates from `initialValue` to `value` on mount and returns `initialValue` until it finishes
- If the value changes during an animation, it heads to the new value from the value in between at that time. The return value stays at the value that last finished playing. If the value changes to exactly the value in between at that time, it does not play and sets the return value to that value
- The return value is what the interpolator returned at `t` = 1 (usually the same as `value`)
- With `formatter`, the value passed to `callback` and the return value are converted by `formatter`. When the converted value is the same as before (`Object.is`), `callback` is not called
- The latest `callback` at the time of each call is used
- The options and the handling of interpolation, comparison, and SSR are the same as `useAnimatedValue`

```tsx
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const settled = useAnimationEffect(
    value,
    (text) => {
      ref.current!.firstChild!.nodeValue = text;
    },
    { duration: 800, formatter: new Intl.NumberFormat('en-US') },
  );

  return <span ref={ref}>{settled}</span>;
}
```

When writing directly to the DOM, avoid conflicts with what React renders.

- Do not assign to `textContent` of an element React renders. It replaces the text node React created, and later renders by React no longer reach the screen. Change the `nodeValue` of the text node, as in the example above; when playback reaches the end, React writes the return value to the same node
- Do not write `style` properties that React renders. React writes only the differences from the previous props, so a value you wrote directly may remain. Write to properties React does not render, such as CSS variables

### `useChangeEffect`

```ts
useChangeEffect(
  dependencies: ChangeDependencies | undefined,
  callback: () => void,
): void
```

The receiving hook for `xxxOn` props (such as `refreshOn`). It runs `callback` when the received dependency values (Change Dependencies) change. The operation runs after the browser paints (`useEffect`).

Use it to run operations whose result depends only on their inputs, such as measuring or recalculating again, when the values passed by the user change. For commands where the count or the payload matters, use Execution Requests (`useExecutionAt`, `useExecutionEffect`).

- It compares the first-level properties with `Object.is` and runs when any of them changes. Added or removed properties also count as a change. A property whose value is `undefined` is treated as missing (`{ a: undefined }` and `{}` are the same).
- Only the first level is compared. Object values are compared by reference, so putting an object created during rendering (such as `{ style }`) counts as a change every time.
- The dependency object itself may be written inline.
- It does not run on the first commit (mount).
- An `undefined` `dependencies` is treated as an object with no properties, so an optional prop can be passed as is.
- The latest `callback` is called. Changing the reference of `callback` does not run it.
- Putting an Execution Request (the value of `useExecutionAt`) in a property runs the operation on every request.

```tsx
// Passing side
<WrappedComponent refreshOn={{ className, theme }} />;

// Receiving side
type Props = { refreshOn?: ChangeDependencies };

function WrappedComponent({ refreshOn }: Props) {
  const instance = useConstant(() => createInstance());
  useChangeEffect(refreshOn, () => {
    instance.refresh();
  });
  // ...
}
```

| Parameter      | Type                              | Description                                            |
| -------------- | --------------------------------- | ------------------------------------------------------ |
| `dependencies` | `ChangeDependencies \| undefined` | The received dependency values                         |
| `callback`     | `() => void`                      | The operation to run when the dependency values change |

### `useChangeLayoutEffect`

```ts
useChangeLayoutEffect(
  dependencies: ChangeDependencies | undefined,
  callback: () => void,
): void
```

A version of `useChangeEffect` that runs the operation before the browser paints (`useLayoutEffect`). Use it for operations whose result should be reflected before painting, such as measuring again. Dependency values and parameters are handled the same way as `useChangeEffect`.

### `useCombinedRefs`

```ts
useCombinedRefs<T = unknown>(
  ...refs: (Ref<T> | undefined)[]
): RefCallback<T>
```

Returns a callback ref that sets the same value to all the given refs. Use it to pass both a ref received through `forwardRef` and a ref inside the component to a single element.

- The returned function keeps the same reference as long as none of the given refs change.
- `null` / `undefined` refs are ignored, so an optional `ref` prop can be passed as is.
- The number of refs must not change across renders. An error is thrown if it does.
- In React 19, the returned callback ref returns a cleanup function. It calls the cleanup functions returned by callback refs as they are, and passes `null` to the callback refs that returned none.

```tsx
const Input = forwardRef<HTMLInputElement>((props, ref) => {
  const innerRef = useRef<HTMLInputElement>(null);
  const combinedRef = useCombinedRefs(ref, innerRef);
  return <input {...props} ref={combinedRef} />;
});
```

### `useConstant`

```ts
useConstant<T>(factory: () => T): T
```

Calls `factory` on the first render and keeps returning the created value until the component unmounts.

`useMemo` is a performance optimization and does not guarantee that its cache is never discarded. Use this hook for values whose identity matters, such as stateful instances.

The same value is guaranteed only **after the component commits**. Because `factory` is called during rendering, it may be called more than once before the commit, and the created values may be discarded.

- In StrictMode (development only), rendering runs twice and one of the results is discarded.
- Values created in a render that is discarded by an interrupted transition or by Suspense are also discarded.

Discarded values are never cleaned up. Do not perform side effects in `factory` (DOM operations, event subscriptions, timers, network requests, and so on). Create instances that involve such side effects in an effect, and destroy them in the effect's cleanup.

### `useControllableState`

```ts
useControllableState<T, A extends unknown[] = []>(
  options: UseControllableStateOptions<T, A>,
): [T, ControllableStateSetter<T, A>]
```

Handles a state accepted both controlled (`value`) and uncontrolled (`defaultValue`). Returns the current value and a function that changes it.

| Option           | Type                             | Description                                                                                                           |
| ---------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `value?`         | `T`                              | The controlled value. Controlled when not `undefined`, uncontrolled when `undefined`                                  |
| `defaultValue?`  | `T`                              | The initial value when uncontrolled. Used only on the first render; later changes are ignored                         |
| `onValueChange?` | `(value: T, ...rest: A) => void` | Called when the value is changed, even when controlled. Receives the extra arguments passed to the setter as they are |

- Whether the state is controlled is decided on every render. `null` is treated as an empty value and is controlled. If you pass `undefined` until the value is loaded, the hook works uncontrolled until then and becomes controlled when the value arrives.
- When it goes back from controlled to uncontrolled, it returns the value the hook holds (the initial value, or the value last set while uncontrolled).
- Calling the setter calls `onValueChange` whether controlled or not. It does nothing when the new value is the same as the current one by `Object.is`. When controlled, the returned value does not change until the parent changes `value`.
- When controlled, the value compared is the last rendered `value`. Calls in a row in the same event are not compared with the previous call's value.
- The setter takes only a value (unlike `useState`, it does not accept a function). Its reference never changes.
- With `defaultValue`, the returned value is `T`; without it, `T | undefined`. Fill the component's default like `defaultValue: props.defaultValue ?? []`.

For a state other than the main value, such as open/closed, rename the props when passing them.

```tsx
const [value, setValue] = useControllableState({
  value: props.value,
  defaultValue: props.defaultValue ?? [],
  onValueChange: props.onValueChange,
});

const [open, setOpen] = useControllableState({
  value: props.open,
  defaultValue: props.defaultOpen ?? false,
  onValueChange: props.onOpenChange,
});

// The second argument is passed to onValueChange as it is
setValue([...value, item], { type: 'add' });
```

### `useExecutionAt`

```ts
useExecutionAt<P = void>(): UseExecutionAtResult<P>
```

A hook for components that wrap a part with an imperative API, letting you call its methods through props. It returns a value to pass to an Execution Request prop (a prop ending with `At`, such as `undoAt`) and a function that triggers it.

- `request` is `undefined` (not requested yet) initially, and becomes a new request (`{ at, payload }`) every time `execute` is called. The receiving side runs the operation with `useExecutionEffect` / `useExecutionLayoutEffect`.
- For an operation without a payload (such as `focus()`), omit `P` (`useExecutionAt()`).
- If `P` does not include `undefined`, the payload of `execute` is required. To make it optional, include `undefined` in `P` (`useExecutionAt<number | undefined>()`).
- `execute` always keeps the same reference.
- If `execute` is called multiple times before the next render, only the last request is passed. Requests from separate events are all run. To run operations made in one handler in order and as many times as they are made, use a ref (`useImperativeHandle`), or put them into the payload of one request.

```tsx
const [undoAt, undo] = useExecutionAt<string>();
const [focusAt, focus] = useExecutionAt();

<button onClick={() => undo('no-123')}>Undo</button>
<button onClick={focus}>Focus</button>
<WrappedImperativeComponent undoAt={undoAt} focusAt={focusAt} />
```

### `useExecutionEffect`

```ts
useExecutionEffect<P>(
  request: ExecutionRequest<P> | undefined,
  callback: (payload: P) => void,
): void
useExecutionEffect(
  request: AnyExecutionRequest | undefined,
  callback: () => void,
): void
```

The receiving counterpart of `useExecutionAt` and `createExecutionRequest`. When an operation is requested through an Execution Request prop, it runs `callback`. The operation runs after the browser paints (`useEffect`).

- An operation that uses a payload receives `ExecutionRequest<P>`, and `callback` receives the payload. An operation that does not use a payload receives `AnyExecutionRequest` (a request with any payload, or an `ExecutionMark` you create yourself).
- It runs only when the mark (`request.at`, or the value of an `ExecutionMark`) changes. `payload` is not compared.
- At mount, it runs a request that no component has run yet (one created by `useExecutionAt` or `createExecutionRequest`). So an operation requested at the same time as the component is rendered (for example, start editing and focus the input) is run.
- At mount, it does not run a request that another component has already run, or an `ExecutionMark`. A component recreated with a different `key`, or shown again after being hidden, does not run an old request again.
- It does not run when the mark is `0` (not requested yet).
- If multiple requests are made before the next render, only the last one is run. Different operations requested in one event run in the order of the receiving component's hooks, not in the order they were requested.
- When the same request is passed to multiple mounted components, each of them runs it. When multiple components that receive the same request are mounted at the same time, only the first one runs it.
- The latest `callback` is called. Changing the reference of `callback` does not run it.
- An `undefined` `request` is treated as no request, so an optional prop can be passed as is.

The effect of an operation does not survive recreating the component or the wrapped instance. Pass what should remain after recreating (the scroll position, filters, and so on) as a value prop. Initialize an instance in the effect that creates it, from the values received as props.

When a group passes a request to the parts inside it, pass the request object as is (do not copy it or take only `at`), and choose the target by a key that does not change (put a name or an id in the payload), not by an index. With an index, after the order changes, a part that comes to that position receives the old request and runs it.

```tsx
type Props = {
  undoAt?: ExecutionRequest<string>;
  focusAt?: AnyExecutionRequest;
};

function WrappedImperativeComponent({ undoAt, focusAt }: Props) {
  const instance = useConstant(() => createImperativeComponent());
  useExecutionEffect(undoAt, (payload) => {
    instance.undo(payload);
  });
  useExecutionEffect(focusAt, () => {
    instance.focus();
  });
  // ...
}
```

| Parameter  | Type                                                                    | Description                                                                                          |
| ---------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `request`  | `ExecutionRequest<P> \| undefined` / `AnyExecutionRequest \| undefined` | The value of the received Execution Request prop                                                     |
| `callback` | `(payload: P) => void` / `() => void`                                   | The operation to run when requested. It receives the payload when `request` is `ExecutionRequest<P>` |

### `useExecutionLayoutEffect`

```ts
useExecutionLayoutEffect<P>(
  request: ExecutionRequest<P> | undefined,
  callback: (payload: P) => void,
): void
useExecutionLayoutEffect(
  request: AnyExecutionRequest | undefined,
  callback: () => void,
): void
```

A version of `useExecutionEffect` that runs the operation before the browser paints (`useLayoutEffect`). Use it for operations whose result should be reflected before painting, such as adjusting the scroll position or measuring again. Requests and parameters are handled the same way as `useExecutionEffect`.

### `useIsHydrated`

```ts
useIsHydrated(): boolean
```

Returns whether hydration has finished. Use it to render client-only values (`window`, `localStorage`, the viewport width, and so on) without causing a hydration mismatch.

- Returns `false` during server rendering and hydration, and `true` afterwards.
- Returns `true` from the start in components mounted after hydration and in client-only rendering.
- Unlike checking `typeof window`, it returns `false` during hydration even on the client, so the output matches the server HTML.

```tsx
const isHydrated = useIsHydrated();

<p>{isHydrated ? navigator.userAgent : ''}</p>;
```

### `useIsMounted`

```ts
useIsMounted(): () => boolean
```

Returns a function that tells whether the component is mounted. Use it, for example, to avoid updating an unmounted component when an async task finishes.

- It becomes `true` when the DOM is committed (`useLayoutEffect`), and `false` on unmount.
- When called during rendering, it returns `false` until the first mount completes.
- The returned function always keeps the same reference.

### `useLatestRef`

```ts
useLatestRef<T>(value: T): LatestRef<T>
```

Returns a ref that holds the latest value. Since the ref is always the same object, you can read the latest value from event handlers and effects without adding it to dependency arrays.

- The value is updated on commit (`useInsertionEffect`), so it is already up to date inside `useLayoutEffect` / `useEffect`.
- Do not read it during rendering (it still holds the previous value before the commit).

### `usePreviousValue`

```ts
usePreviousValue<T = unknown>(
  value: T,
  options?: UsePreviousValueOptions<T>,
): T | undefined
```

Returns the previous value. It returns `initialValue` until the value changes for the first time.

When the value changes, the previous value is updated by a state update during rendering (no extra commit or effect run happens). Therefore, passing a value whose comparison is always `false` (such as an object or array created during rendering) causes endless re-rendering. Pass a value with a stable reference, or specify `isEqual`.

| Option          | Type                  | Description                                                                           |
| --------------- | --------------------- | ------------------------------------------------------------------------------------- |
| `initialValue?` | `T`                   | The value returned until the value changes for the first time                         |
| `isEqual?`      | `EqualityFunction<T>` | A comparison that returns `true` for values considered equal. Defaults to `Object.is` |

### `useRerender`

```ts
useRerender(): () => void
```

Returns a function that only triggers a re-render. Use it when you want to render again without holding a value (for example, to show external state after reading it again).

- The returned function always keeps the same reference.

### `useStableCallback`

```ts
useStableCallback<A extends unknown[], R>(
  callback: (...args: A) => R,
): (...args: A) => R
```

Returns a function whose reference never changes and that calls the latest `callback`. Use it to keep the reference of an event handler passed to child components while always running the latest logic.

- The returned function always keeps the same reference.
- The latest `callback` is applied on commit. Do not call the function during rendering (the previous `callback` would be called). Call it from event handlers or effects.
- React 19.2's `useEffectEvent` can only be called from effects, while the function returned by this hook can also be passed to child components.

```tsx
const handleSelect = useStableCallback((id: string) => {
  onSelect(id, filter);
});

<MemoizedList onSelect={handleSelect} />;
```

### `useStableLength`

```ts
useStableLength(arr: readonly unknown[]): void
```

Ensures that the length of an array has not changed since the first render, and throws an error if it has. Use it, for example, when using a variable-length array as a dependency array of a hook.

### `applyDefaultProps`

```ts
applyDefaultProps<P extends object, const Ds extends readonly (Partial<P> | SkippedDefaults)[]>(
  props: P,
  ...defaults: Ds,
): AppliedProps<P, Ds>
```

Returns a new object in which the props that are `undefined` or `null` are filled with default values that are not `undefined`. The original `props` is not modified.

- You can pass multiple `defaults`. Per key, it behaves like `props[key] ?? d1[key] ?? d2[key] ?? ...`, so earlier arguments take precedence.
- `null` / `undefined` / `false` are skipped, so you can write conditional defaults such as `isCompact && compactDefaults`.
- In the return type, `null` / `undefined` are removed from the keys that definitely have a default value.
- A key in `defaults` that does not exist in `props` is a type error.

```ts
const { size, color } = applyDefaultProps(
  props,
  isCompact && { size: 'small' },
  { size: 'medium', color: 'primary' },
);
```

Limitations:

- Only string keys of `defaults` are applied (symbol keys are ignored).
- When the type of `props` is a union, `defaults` can only contain keys common to all members.

### `createExecutionRequest`

```ts
createExecutionRequest<P>(payload: P): ExecutionRequest<P>
createExecutionRequest<P = void>(...args: ExecutionArgs<P>): ExecutionRequest<P>
```

Creates an Execution Request. Use it to make a request outside hooks, such as in a store (Redux and so on) or a configuration-driven runtime. Like `execute` of `useExecutionAt`, it creates a request that has not been run yet, so a receiving component mounted later runs it at mount.

- Create it in an event handler or a store action. Creating it during rendering makes a new request on every render.
- Pass the created request as is. A copied request, or only its `at`, is still run by mounted components, but is not run at mount.
- Set a request you no longer need back to `undefined`. A store lives longer than components, so a request that has not been run may be run by a component rendered later.
- To cancel a request, set it back to `undefined`.
- If `P` does not include `undefined`, the payload is required.

```ts
// A store action
set({ focusAt: createExecutionRequest() });
set({ scrollToRowAt: createExecutionRequest(50) });
```

### `ensureComponent`

```ts
ensureComponent<C extends ElementType>(
  component: C,
): ComponentType<ComponentPropsWithRef<C>>
```

Converts a built-in tag (such as `'div'`) into a component that passes props and ref through as they are. A component is returned as is.

- The same component is returned for the same tag.
- Its `displayName` is `ensureComponent(tagName)`.

### `extendElement`

```ts
extendElement<P extends ExtendableProps>(
  element: ReactElement<P>,
  overrideProps?: Partial<P>,
  ...children: ReactNode[]
): ReactElement<P>
```

Clones an element (`cloneElement`) with `overrideProps` applied. The `key` and `ref` of the original element are kept.

| Property    | How it is applied                                                                |
| ----------- | -------------------------------------------------------------------------------- |
| `className` | Appended to the original `className`, separated by a space (empty is ignored)    |
| `style`     | Overrides the original `style` per property (`undefined` is ignored)             |
| Others      | Overrides the original value (properties whose value is `undefined` are ignored) |

| Parameter        | Type              | Description                                                |
| ---------------- | ----------------- | ---------------------------------------------------------- |
| `element`        | `ReactElement<P>` | The element to clone                                       |
| `overrideProps?` | `Partial<P>`      | The props to apply                                         |
| `...children`    | `ReactNode[]`     | The children. When omitted, the original children are kept |

### `forEachContent` / `forEachElement`

```ts
forEachContent(
  children: ReactNode,
  callback: (node: ReactElement | string | number, index: number) => void,
): void
forEachElement(
  children: ReactNode,
  callback: (node: ReactElement, index: number) => void,
): void
```

Iterates over `children`, looking through Fragments. `forEachContent` handles elements, strings, and numbers, while `forEachElement` handles only elements. `null` / `undefined` / booleans are not handled.

- Arrays and iterables are also expanded.
- `index` is a sequential number across Fragments.

### `getComponentName`

```ts
getComponentName(Component: ElementType): string
```

Returns the name of a component, for use in an HOC's `displayName` and the like.

- A built-in tag (such as `'div'`) is returned as is.
- `displayName` takes precedence over the function name.
- Returns `Unknown` when neither is available (or both are empty).

### `setRefCurrent`

```ts
setRefCurrent<T = unknown>(
  value: T | null,
  ...refs: (RefCallback<T> | RefObject<T | null> | null | undefined)[]
): () => void
```

Sets `current` of object refs and calls callback refs with `value`. `null` / `undefined` are ignored.

Calling the returned cleanup function sets `null` to object refs. For callback refs, it calls the cleanup function they returned, or calls them with `null` if they returned none.

### `transformContent` / `transformElement`

```ts
transformContent<T>(
  children: ReactNode,
  callback: (node: ReactElement | string | number, index: number) => T,
): T[]
transformElement<T>(
  children: ReactNode,
  callback: (node: ReactElement, index: number) => T,
): T[]
```

Processes `children` in the same order as `forEachContent` / `forEachElement`, and returns an array of the values returned by `callback`.

Unlike `Children.map`, keys are not reassigned. If different Fragments contain the same key, the key is duplicated in the returned array. When rendering the result as is, set keys inside `callback`.

```tsx
const items = transformElement(children, (element, index) => (
  <li key={index}>{element}</li>
));
```

### Types

| Type                                | Description                                                                                                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AnyExecutionRequest`               | The Execution Request that an operation without a payload receives: a request with any payload, or an `ExecutionMark`                                                  |
| `AppliedProps<P, Ds>`               | The return type of `applyDefaultProps`                                                                                                                                 |
| `ChangeDependencies`                | The dependency values passed to an `xxxOn` prop (first-level properties are compared with `Object.is`)                                                                 |
| `ControllableStateSetter<T, A>`     | The function returned by `useControllableState` that changes the value                                                                                                 |
| `CSSPropertiesWithVars`             | `CSSProperties` that also accepts CSS variables (`--name`)                                                                                                             |
| `EasingFunction`                    | The type of `ease` of `useAnimatedValue` and `useAnimationEffect`, `(t: number) => number` (a type from `@fringeworks/types`)                                          |
| `EqualityFunction<VALUE>`           | The type of `isEqual` of `useAnimatedValue`, `useAnimationEffect`, and `usePreviousValue`, `(a, b) => boolean` (a type from `@fringeworks/types`)                      |
| `ExecutionArgs<P>`                  | The parameters of the functions that create an Execution Request (the payload is required if `P` does not include `undefined`)                                         |
| `ExecutionFunction<P>`              | The trigger function returned by `useExecutionAt`                                                                                                                      |
| `ExecutionRequest<P>`               | An Execution Request (`at`, `payload`) created by `useExecutionAt` and `createExecutionRequest`                                                                        |
| `ExecutionMark`                     | An execution mark you create yourself for an operation without a payload (a number; make it different on every request, `0` means not requested yet; not run at mount) |
| `ExtendableProps`                   | The props of an element that `extendElement` accepts (`className`, `style`)                                                                                            |
| `FormatFunction<VALUE, RESULT>`     | A function that turns a value into a string or similar (a type from `@fringeworks/types`)                                                                              |
| `FormatObject<VALUE, RESULT>`       | An object with a `format` method that turns a value into a string or similar (a type from `@fringeworks/types`)                                                        |
| `Formatter<VALUE, RESULT>`          | A function, or an object with a `format` method, passed to `formatter` of `useAnimatedValue` and `useAnimationEffect` (a type from `@fringeworks/types`)               |
| `Interpolator<VALUE>`               | The type of the function returned by `interpolate` of `useAnimatedValue` and `useAnimationEffect`, `(t: number) => VALUE` (a type from `@fringeworks/types`)           |
| `LatestRef<T>`                      | The ref returned by `useLatestRef`                                                                                                                                     |
| `SkippedDefaults`                   | Values skipped by `applyDefaultProps` (`null`, `undefined`, `false`)                                                                                                   |
| `UseAnimatedValueOptions<T, R>`     | The options of `useAnimatedValue`                                                                                                                                      |
| `UseAnimationEffectOptions<T, R>`   | The options of `useAnimationEffect`                                                                                                                                    |
| `UseControllableStateOptions<T, A>` | The options of `useControllableState`                                                                                                                                  |
| `UseExecutionAtResult<P>`           | The return type of `useExecutionAt`                                                                                                                                    |
| `UsePreviousValueOptions<T>`        | The options of `usePreviousValue`                                                                                                                                      |

## License

MIT
