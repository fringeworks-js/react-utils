# @fringeworks/react-utils

`@fringeworks/react-utils` は React のコンポーネントを作るときに使う hook や関数を集めた、誰かにとっては便利なライブラリです。

**[English README is available here](./README.md)**

## インストール

```bash
npm install @fringeworks/react-utils
```

React 18 と 19 に対応しています。

## 使い方

ルートからまとめて import するほか、機能ごとのパスから import することもできます。

```ts
// ルートから
import { applyDefaultProps, useLatestRef } from '@fringeworks/react-utils';

// 機能ごとのパスから
import applyDefaultProps from '@fringeworks/react-utils/utils/applyDefaultProps';
import useLatestRef from '@fringeworks/react-utils/hooks/useLatestRef';
```

## API

### hook

| hook                                            | 説明                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------ |
| `useAnimatedValue(value, options?)`             | 値が変わったときに、新しい値へアニメーションし、途中の値を返す           |
| `useAnimationEffect(value, callback, options?)` | 値が変わったときに、途中の値を再レンダリングせずにコールバックに渡す     |
| `useChangeEffect(dependencies, callback)`       | `xxxOn` のプロパティで受け取った依存の値が変わったときに、処理を実行する |
| `useChangeLayoutEffect(dependencies, callback)` | `useChangeEffect` の、画面に表示する前に実行する版                       |
| `useCombinedRefs(...refs)`                      | 複数の ref にまとめて値を渡す callback ref を返す                        |
| `useConstant(factory)`                          | 初回のレンダリングで作った値を、アンマウントされるまで返し続ける         |
| `useControllableState(options)`                 | 制御（`value`）と非制御（`defaultValue`）の両方で受け付ける状態を扱う    |
| `useExecutionAt()`                              | Execution Request プロパティに渡す値と、実行のきっかけになる関数を返す   |
| `useExecutionEffect(request, callback)`         | Execution Request プロパティで要求されたときに、処理を実行する           |
| `useExecutionLayoutEffect(request, callback)`   | `useExecutionEffect` の、画面に表示する前に実行する版                    |
| `useIsHydrated()`                               | ハイドレーションが終わっているかを返す                                   |
| `useIsMounted()`                                | マウントされているかどうかを判定する関数を返す                           |
| `useLatestRef(value)`                           | 最新の値を保持する参照を返す                                             |
| `usePreviousValue(value, options?)`             | 前回の値を返す                                                           |
| `useRerender()`                                 | 再レンダリングだけを起こす関数を返す                                     |
| `useStableCallback(callback)`                   | 参照が変わらず、最新のコールバックを呼ぶ関数を返す                       |
| `useStableLength(arr)`                          | 配列の要素数がレンダリングをまたいで変わらないことを確認する             |

### 関数

| 関数                                                  | 説明                                                                     |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| `applyDefaultProps(props, ...defaults)`               | props の `undefined` / `null` のプロパティにデフォルト値を反映する       |
| `createExecutionRequest(payload?)`                    | hook の外（ストア、設定で動くランタイムなど）で Execution Request を作る |
| `ensureComponent(component)`                          | 組み込みタグ（`'div'` など）をコンポーネントに変換する                   |
| `extendElement(element, overrideProps?, ...children)` | `className` と `style` をマージしてエレメントを複製する                  |
| `forEachContent(children, callback)`                  | Fragment を透過し、エレメント・文字列・数値を順に処理する                |
| `forEachElement(children, callback)`                  | Fragment を透過し、エレメントを順に処理する                              |
| `getComponentName(Component)`                         | HOC の `displayName` などに使う、コンポーネントの名前を返す              |
| `setRefCurrent(value, ...refs)`                       | 複数の ref に値を設定し、クリーンアップ関数を返す                        |
| `transformContent(children, callback)`                | Fragment を透過し、エレメント・文字列・数値を変換した配列を返す          |
| `transformElement(children, callback)`                | Fragment を透過し、エレメントを変換した配列を返す                        |

### `useAnimatedValue`

```ts
useAnimatedValue<T, R = T>(value: T, options?: UseAnimatedValueOptions<T, R>): R
```

`value` が変わったときに、表示している値から新しい値へアニメーションし、途中の値を返します。アニメーションの途中で値が変わった場合は、その時点の値から新しい値へ向かいます。再生には [`@fringeworks/web-utils`](https://www.npmjs.com/package/@fringeworks/web-utils) の `playInterpolator`（`requestAnimationFrame`）を使います。

途中の値をステートに入れるので、アニメーションしている間は、値が変わるたびに再レンダリングします。途中の値は DOM に直接書き、再レンダリングを避けたいときは、[`useAnimationEffect`](#useanimationeffect) を使います。

- 初回は `value` をそのまま返します。`initialValue` を指定すると、マウントしたときに `initialValue` から `value` へアニメーションします（表示したときのカウントアップなど）
- 数値と日付は、`interpolate` を省略でき、線形に補間します（日付は時刻の数値で補間します）。それ以外の値や、補間の仕方を変えたいときは、2つの値から interpolator を作る関数を `interpolate` に渡します。d3-interpolate の `interpolate`・`interpolateRgb` などや、[`@fringeworks/interpolate`](https://www.npmjs.com/package/@fringeworks/interpolate) の関数を使えます
- 省略したときの補間は、`t` = 1 でちょうど新しい値になります。どちらかの値が有限の数でない（`NaN`・`Infinity`・無効な日付）ときは補間せず、最初のフレームで新しい値にします。`interpolate` に渡した関数では、有限の数でない値の扱いや終わりの値は、その関数に任せます。終わりの値を新しい値そのものにしたいときは、`(a, b) => { const interpolator = interpolateRgb(a, b); return (t) => (t >= 1 ? b : interpolator(t)); }` のように包みます（`t` はイージングをかけた後の値なので、`ease` は `t` = 1 で 1 を返すものにします）
- `formatter` を指定すると、アニメーションしている値を `formatter` で変えた値（表示する文字列など）を返します。アニメーションは元の値のまま行うので、途中で値が変わっても、その時点の値から続けられます。変えた値が前と同じ（`Object.is`）なら、再レンダリングを省きます（整数で表示するカウントアップなら、表示が変わるフレームでだけ再レンダリングします）
- `interpolate`・`duration`・`ease` は、アニメーションを始めるときの値を使います。変えても再生し直しません。`formatter` を変えると、アニメーションしている間は次のフレームから、していないときは描画の後に今の値を変え直して、新しいものを使います
- `disabled` を `true` にすると、アニメーションせず、値が変わった描画でそのまま新しい値を返します（`duration` に `0` を渡す場合は、次のフレームで新しい値になります）。アニメーションしている間に `true` にすると、止めて新しい値にします。`false` に戻すと、次に値が変わったときから、その時点の値を起点にアニメーションします
- OS の「視差効果を減らす」などの設定（`prefers-reduced-motion`）は見ません。設定に合わせるときは、`disabled` に `true` を渡すか、`duration` に `0` を渡します（例: `duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800`）
- 日付は、時刻が同じなら同じ値とみなします。それ以外は `Object.is` で比べるので、比較が毎回 `false` になる値（レンダリング中に作るオブジェクトや配列など）を渡すと、再レンダリングが止まらなくなります。参照が安定した値を渡すか、`isEqual` を指定してください
- SSR では `value`（`initialValue` を指定した場合は `initialValue`）を `formatter` で変えた値を返します

```tsx
import { stepInterpolator } from '@fringeworks/interpolate';
import { interpolateRgb } from 'd3-interpolate';

const price = useAnimatedValue(total, {
  duration: 800,
  formatter: new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
  }),
});
<span>{price}</span>; // '￥6,600' など

const day = useAnimatedValue(deadline, {
  formatter: new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium' }),
});

// 5段階で飛び飛びに切り替える
const stepped = useAnimatedValue(total, {
  interpolate: (a, b) => stepInterpolator((t) => a + (b - a) * t, 5),
  formatter: (value) => Math.round(value).toLocaleString(),
});

const color = useAnimatedValue(isError ? 'red' : 'green', {
  interpolate: interpolateRgb,
});
```

| オプション      | 型                                | 説明                                                                                                                                                                          |
| --------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `interpolate?`  | `(a: T, b: T) => Interpolator<T>` | 表示している値 `a` と新しい値 `b` から interpolator を作る関数。数値と日付以外の値では必須。数値と日付のデフォルトは線形補間                                                  |
| `formatter?`    | `Formatter<T, R>`                 | アニメーションしている値を、返す値に変える関数。`Intl.NumberFormat`・`Intl.DateTimeFormat` などの `format` メソッドを持つオブジェクトも渡せる。未指定の場合は値をそのまま返す |
| `duration?`     | `number`                          | アニメーションの時間（ミリ秒）。デフォルトは `250`                                                                                                                            |
| `ease?`         | `EasingFunction`                  | 経過時間の割合に適用するイージング関数。デフォルトは線形                                                                                                                      |
| `initialValue?` | `T`                               | マウントしたときに表示する値。指定すると、この値から `value` へアニメーションする（`disabled` のときは使わない）                                                              |
| `isEqual?`      | `EqualityFunction<T>`             | 同じ値とみなす場合に `true` を返す比較関数。未指定の場合は、日付は時刻で、それ以外は `Object.is` で比べる                                                                     |
| `disabled?`     | `boolean`                         | `true` にするとアニメーションせず、値が変わった描画でそのまま新しい値を返す。デフォルトは `false`                                                                             |

### `useAnimationEffect`

```ts
useAnimationEffect<T, R = T>(
  value: T,
  callback: (value: R) => void,
  options?: UseAnimationEffectOptions<T, R>,
): R
```

`value` が変わったときに、前の値から新しい値へアニメーションし、途中の値をフレームごとに `callback` に渡します。途中の値ではレンダリングしないので、DOM に直接書くなど、React を通さずに表示を変えるときに使います。

戻り値は、最後まで再生し終えた値です。アニメーションしている間は前の値のままで、最後まで再生したときにだけ新しい値に変わり、再レンダリングします。

- 初回は `value` を返します。`initialValue` を指定すると、マウントしたときに `initialValue` から `value` へアニメーションし、終わるまで `initialValue` を返します
- アニメーションの途中で値が変わった場合は、その時点の途中の値から新しい値へ向かいます。戻り値は、最後に再生し終えた値のままです。ちょうどその時点の途中の値に変わった場合は、再生せずに戻り値をその値にします
- 戻り値は、interpolator が `t` = 1 で返した値です（ふつうは `value` と同じです）
- `formatter` を指定すると、`callback` に渡す値と戻り値を、`formatter` で変えた値にします。変えた値が前と同じ（`Object.is`）なら、`callback` を呼びません
- `callback` は、呼ぶときの最新のものを使います
- オプションと、補間・比較・SSR の扱いは `useAnimatedValue` と同じです

```tsx
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const settled = useAnimationEffect(
    value,
    (text) => {
      ref.current!.firstChild!.nodeValue = text;
    },
    { duration: 800, formatter: new Intl.NumberFormat('ja-JP') },
  );

  return <span ref={ref}>{settled}</span>;
}
```

DOM に直接書くときは、React が描いているものとぶつからないようにしてください。

- React が描いている要素の `textContent` に代入しないでください。React が作ったテキストのノードが置き換わり、React が値を描き直しても画面に反映されなくなります。上の例のように、テキストのノードの `nodeValue` を書き換えると、最後まで再生したときに React が同じノードへ戻り値を書きます
- React が `style` で描いているプロパティを直接書かないでください。React は前回の props との差分だけを書くので、直接書いた値が残ることがあります。CSS 変数など、React が描いていないプロパティに書いてください

### `useChangeEffect`

```ts
useChangeEffect(
  dependencies: ChangeDependencies | undefined,
  callback: () => void,
): void
```

`xxxOn` のプロパティ（例: `refreshOn`）を受け取る側の hook です。受け取った依存の値（Change Dependencies）が変わったときに、`callback` を実行します。処理は画面に表示した後（`useEffect`）に実行します。

測り直しや再計算など、結果が入力だけで決まる操作を、利用者が渡した値の変化に合わせて実行するために使います。回数や payload に意味がある命令は、Execution Request（`useExecutionAt`・`useExecutionEffect`）を使います。

- 1段目のプロパティを `Object.is` で比べ、どれかが変わったときに実行します。プロパティが増えた・減った場合も変化とみなします。値が `undefined` のプロパティは、無いものとして比べます（`{ a: undefined }` と `{}` は同じ）。
- 比べるのは1段目だけです。プロパティの値がオブジェクトの場合は参照で比べるため、その場で作ったオブジェクト（`{ style }` など）を入れると、毎回変化とみなします。
- 依存の値そのものは、その場で書いたオブジェクトを渡してかまいません。
- 初回（マウントしたとき）は実行しません。
- `dependencies` が `undefined` の場合は、プロパティの無いオブジェクトとして扱います。省略できるプロパティをそのまま渡せます。
- `callback` は最新のものを呼びます。`callback` の参照が変わっても実行しません。
- Execution Request（`useExecutionAt` の値）をプロパティに入れると、要求のたびに実行します。

```tsx
// 渡す側
<WrappedComponent refreshOn={{ className, theme }} />;

// 受け取る側
type Props = { refreshOn?: ChangeDependencies };

function WrappedComponent({ refreshOn }: Props) {
  const instance = useConstant(() => createInstance());
  useChangeEffect(refreshOn, () => {
    instance.refresh();
  });
  // ...
}
```

| 引数           | 型                                | 説明                                 |
| -------------- | --------------------------------- | ------------------------------------ |
| `dependencies` | `ChangeDependencies \| undefined` | 受け取った依存の値                   |
| `callback`     | `() => void`                      | 依存の値が変わったときに実行する処理 |

### `useChangeLayoutEffect`

```ts
useChangeLayoutEffect(
  dependencies: ChangeDependencies | undefined,
  callback: () => void,
): void
```

`useChangeEffect` の、処理を画面に表示する前（`useLayoutEffect`）に実行する版です。測り直しなど、結果を画面に表示する前に反映したい処理に使います。依存の値の扱いと引数は `useChangeEffect` と同じです。

### `useCombinedRefs`

```ts
useCombinedRefs<T = unknown>(
  ...refs: (Ref<T> | undefined)[]
): RefCallback<T>
```

渡したすべての ref に同じ値を設定する callback ref を返します。`forwardRef` で受け取った ref と、コンポーネント内の ref を1つのエレメントに渡したい場合に使います。

- 返す関数の参照は、渡す ref がすべて変わらない限り変わりません。
- `null`・`undefined` の ref は無視します。省略できる `ref` のプロパティをそのまま渡せます。
- 渡す ref の数は、レンダリングをまたいで変えられません。変わった場合はエラーになります。
- React 19 では、返す callback ref がクリーンアップ関数を返します。callback ref が返したクリーンアップ関数はそのまま呼び、返さなかった callback ref には `null` を渡します。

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

初回のレンダリングで `factory` を呼んで作った値を、アンマウントされるまで返し続けます。

`useMemo` はパフォーマンスを最適化するための hook で、キャッシュが破棄されないことは保証されていません。状態を持つインスタンスなど、同じものであることが動作の前提になる値は、この hook で保持します。

同じ値を返し続けることを保証するのは、**コミットした後**だけです。`factory` はレンダリング中に呼ばれるため、コミットする前に複数回呼ばれ、作った値が捨てられることがあります。

- StrictMode（開発時）では、レンダリングが2回行われ、一方の結果は捨てられます。
- トランジションの中断や Suspense で捨てられたレンダリングで作った値も、捨てられます。

捨てられた値の後片付けは行われません。`factory` では、外部に影響を与える処理（DOM の操作、イベントの登録、タイマー、通信など）をしないでください。そのような処理を伴うインスタンスは、エフェクトの中で作り、エフェクトの後片付けで破棄します。

### `useControllableState`

```ts
useControllableState<T, A extends unknown[] = []>(
  options: UseControllableStateOptions<T, A>,
): [T, ControllableStateSetter<T, A>]
```

制御（`value`）と非制御（`defaultValue`）の両方で受け付ける状態を扱います。今の値と、値を変える関数を返します。

| オプション       | 型                               | 説明                                                                                          |
| ---------------- | -------------------------------- | --------------------------------------------------------------------------------------------- |
| `value?`         | `T`                              | 制御するときの値。`undefined` 以外なら制御、`undefined` なら非制御として扱う                  |
| `defaultValue?`  | `T`                              | 非制御のときの初期値。最初の描画でだけ使い、後から変わっても反映しない                        |
| `onValueChange?` | `(value: T, ...rest: A) => void` | 値を変えたときに呼ぶ関数。制御のときも呼ぶ。値を変える関数の2つ目以降の引数をそのまま受け取る |

- 制御かどうかは描画のたびに判定します。`null` は「空の値」として制御に含めます。値を読み込むまで `undefined` を渡しておくと、それまでは非制御で動き、値が来たら制御になります。
- 制御から非制御に戻ると、hook が持っている値（初期値か、非制御のときに最後に設定した値）に戻ります。
- 値を変える関数を呼ぶと、制御・非制御にかかわらず `onValueChange` を呼びます。今の値と `Object.is` で同じなら何もしません。制御のときは、親が `value` を変えるまで返す値は変わりません。
- 制御のときに比べる相手は、最後に描画した `value` です。同じイベントの中で続けて呼んでも、前の呼び出しの値とは比べません。
- 値を変える関数には値だけを渡します（`useState` のように関数は受け付けません）。参照は常に同じです。
- `defaultValue` を渡すと戻り値の値は `T`、渡さないと `T | undefined` になります。部品の既定値は `defaultValue: props.defaultValue ?? []` のように補います。

開閉など主な値以外の状態に使うときは、名前を付け替えて渡します。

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

// 2つ目の引数は、そのまま onValueChange に渡る
setValue([...value, item], { type: 'add' });
```

### `useExecutionAt`

```ts
useExecutionAt<P = void>(): UseExecutionAtResult<P>
```

命令的な API を持つ部品をラップしたコンポーネントで、プロパティを通じてそのメソッドを実行するための hook です。Execution Request プロパティ（`undoAt` のように `At` で終わるプロパティ）に渡す値と、実行のきっかけになる関数を返します。

- `request` は初期状態では `undefined`（まだ要求していない）で、`execute` を呼ぶたびに新しい要求（`{ at, payload }`）になります。受け取る側は `useExecutionEffect` / `useExecutionLayoutEffect` で処理を実行します。
- payload の要らない操作（`focus()` など）は、`P` を省略します（`useExecutionAt()`）。
- `P` が `undefined` を含まなければ、`execute` の payload は必須です。省略できるようにする場合は、`P` に `undefined` を含めます（`useExecutionAt<number | undefined>()`）。
- `execute` の参照は常に同じです。
- 次のレンダリングまでに `execute` を複数回呼んだ場合は、最後の要求だけが渡ります。別々のイベントで出した要求は、どれも実行されます。1つのハンドラーの中で続けて出す操作を、回数・順序どおりに実行したい場合は、ref（`useImperativeHandle`）を使うか、1つの要求の payload にまとめます。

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

`useExecutionAt`・`createExecutionRequest` と対になる、受け取る側の hook です。Execution Request プロパティで要求されたときに、`callback` を実行します。処理は画面に表示した後（`useEffect`）に実行します。

- payload を使う操作は `ExecutionRequest<P>` を受け取り、`callback` に payload を渡します。payload を使わない操作は `AnyExecutionRequest`（payload の型を問わない要求、または自分で作る `ExecutionMark`）を受け取ります。
- 印（`request.at`、または `ExecutionMark` の値）が変わったときだけ実行します。`payload` は比べません。
- マウントしたときは、まだどの部品も実行していない要求（`useExecutionAt`・`createExecutionRequest` で作ったもの）を実行します。部品を描くのと同時に要求した操作（編集を始めて入力欄にフォーカスする、など）も実行されます。
- マウントしたときに、ほかの部品が実行済みの要求や、`ExecutionMark` は実行しません。`key` を変えて作り直した部品や、隠した後にまた表示した部品が、古い要求を実行し直すことはありません。
- 印が `0`（まだ要求していない）の場合は実行しません。
- 次のレンダリングまでに複数回要求した場合は、最後の要求だけを実行します。1つのイベントの中で要求した別々の操作は、要求した順ではなく、受け取る部品の hook の順に実行します。
- 同じ要求をマウントしている複数の部品に渡すと、それぞれが実行します。同じ要求を受け取る部品が同時に複数マウントされた場合は、先の1つだけが実行します。
- `callback` は最新のものを呼びます。`callback` の参照が変わっても実行しません。
- `request` が `undefined` の場合は、要求なしとして扱います。省略できるプロパティをそのまま渡せます。

操作の効果は、部品や包んだインスタンスを作り直すと残りません。作り直した後にも残したいもの（スクロールの位置、絞り込みなど）は、値のプロパティで渡します。インスタンスの初期化は、インスタンスを作るエフェクトの中で、プロパティで受け取った値から行います。

グループが中の部品に要求を渡すときは、要求のオブジェクトをそのまま渡し（写したり `at` だけを取り出したりしない）、渡す先は添字ではなく変わらないキー（payload に名前や id を入れる）で選びます。添字で選ぶと、並びが変わった後に、その位置に来た部品が古い要求を受け取って実行します。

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

| 引数       | 型                                                                      | 説明                                                                                         |
| ---------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `request`  | `ExecutionRequest<P> \| undefined` / `AnyExecutionRequest \| undefined` | 受け取った Execution Request プロパティの値                                                  |
| `callback` | `(payload: P) => void` / `() => void`                                   | 要求されたときに実行する処理。`request` が `ExecutionRequest<P>` の場合は payload を受け取る |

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

`useExecutionEffect` の、処理を画面に表示する前（`useLayoutEffect`）に実行する版です。スクロールの位置を合わせる、計測し直すなど、結果を画面に表示する前に反映したい処理に使います。要求の扱いと引数は `useExecutionEffect` と同じです。

### `useIsHydrated`

```ts
useIsHydrated(): boolean
```

ハイドレーションが終わっているかを返します。クライアントにしか無い値（`window`・`localStorage`・画面の幅など）を、ハイドレーションの不一致を起こさずに描画するために使います。

- サーバーの描画とハイドレーション中は `false`、その後は `true` を返します。
- ハイドレーションの後にマウントしたコンポーネントや、クライアントだけで描画した場合は、最初から `true` を返します。
- `typeof window` による判定と違い、クライアントでもハイドレーション中は `false` になります。そのため、サーバーの HTML と食い違いません。

```tsx
const isHydrated = useIsHydrated();

<p>{isHydrated ? navigator.userAgent : ''}</p>;
```

### `useIsMounted`

```ts
useIsMounted(): () => boolean
```

マウントされているかどうかを判定する関数を返します。非同期処理が終わったときに、アンマウント済みのコンポーネントを更新しないようにする場合などに使います。

- DOM へのコミット時（`useLayoutEffect`）に `true` になり、アンマウント時に `false` になります。
- レンダリング中に呼んだ場合は、初回のマウントが完了するまで `false` を返します。
- 返す関数の参照は常に同じです。

### `useLatestRef`

```ts
useLatestRef<T>(value: T): LatestRef<T>
```

最新の値を保持する参照を返します。参照は常に同じオブジェクトなので、依存配列に含めずに、イベントハンドラーやエフェクトの中から最新の値を参照できます。

- 値はコミット時（`useInsertionEffect`）に更新されるため、`useLayoutEffect` / `useEffect` の中からも最新の値を参照できます。
- レンダリング中には参照しないでください（コミット前のため、前回の値になります）。

### `usePreviousValue`

```ts
usePreviousValue<T = unknown>(
  value: T,
  options?: UsePreviousValueOptions<T>,
): T | undefined
```

前回の値を返します。値が一度も変わっていない間は `initialValue` を返します。

値が変わったときは、レンダリング中のステート更新で前回値を更新します（余分なコミットやエフェクトの実行は起きません）。そのため、比較が毎回 `false` になる値（レンダリング中に作るオブジェクトや配列など）を渡すと、再レンダリングが止まらなくなります。参照が安定した値を渡すか、`isEqual` を指定してください。

| オプション      | 型                    | 説明                                                                   |
| --------------- | --------------------- | ---------------------------------------------------------------------- |
| `initialValue?` | `T`                   | 値が一度も変わっていない間に返す値                                     |
| `isEqual?`      | `EqualityFunction<T>` | 同じ値とみなす場合に `true` を返す比較関数。未指定の場合は `Object.is` |

### `useRerender`

```ts
useRerender(): () => void
```

再レンダリングだけを起こす関数を返します。値を持たずに描画し直したい場合（外部の状態を読み直して表示するときなど）に使います。

- 返す関数の参照は常に同じです。

### `useStableCallback`

```ts
useStableCallback<A extends unknown[], R>(
  callback: (...args: A) => R,
): (...args: A) => R
```

参照が変わらず、呼ぶと最新の `callback` を実行する関数を返します。子のコンポーネントに渡すイベントハンドラーの参照を変えずに、中身は常に最新にする場合に使います。

- 返す関数の参照は常に同じです。
- 最新の `callback` はコミット時に反映されます。レンダリング中には呼ばないでください（古い `callback` が呼ばれます）。イベントハンドラーやエフェクトの中から呼びます。
- React 19.2 の `useEffectEvent` はエフェクトの中から呼ぶ専用ですが、この hook が返す関数は子のコンポーネントにも渡せます。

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

配列の要素数が、初回のレンダリングから変わっていないことを確認します。変わった場合はエラーをスローします。可変長の配列を hook の依存配列に使う場合などに使います。

### `applyDefaultProps`

```ts
applyDefaultProps<P extends object, const Ds extends readonly (Partial<P> | SkippedDefaults)[]>(
  props: P,
  ...defaults: Ds,
): AppliedProps<P, Ds>
```

`props` のプロパティが `undefined` または `null` で、デフォルト値が `undefined` 以外の場合に、デフォルト値を反映した新しいオブジェクトを返します。元の `props` は変更しません。

- `defaults` は複数渡せます。キーごとに見ると `props[key] ?? d1[key] ?? d2[key] ?? ...` と同じように動作し、先の引数ほど優先されます。
- `null` / `undefined` / `false` を渡した場合はスキップします。`isCompact && compactDefaults` のように、条件付きのデフォルト値を書けます。
- 戻り値の型では、確実にデフォルト値があるキーから `null` / `undefined` が取り除かれます。
- `props` に無いキーを `defaults` に書くと型エラーになります。

```ts
const { size, color } = applyDefaultProps(
  props,
  isCompact && { size: 'small' },
  { size: 'medium', color: 'primary' },
);
```

制限事項:

- `defaults` のキーは文字列のものだけを反映します（symbol のキーは無視します）。
- `props` の型がユニオン型の場合、`defaults` に書けるのはすべての型に共通するキーだけです。

### `createExecutionRequest`

```ts
createExecutionRequest<P>(payload: P): ExecutionRequest<P>
createExecutionRequest<P = void>(...args: ExecutionArgs<P>): ExecutionRequest<P>
```

Execution Request を作ります。ストア（Redux など）や設定で動くランタイムなど、hook の外で要求を作る場合に使います。`useExecutionAt` の `execute` と同じく、まだ実行されていない要求として作るので、受け取る部品が後からマウントされた場合も、マウントしたときに実行されます。

- イベントのハンドラーやストアの action の中で作ります。レンダリングの途中で作ると、描くたびに新しい要求になります。
- 作った要求は、そのまま渡します。写した要求や `at` だけを渡した場合も、マウントしている部品は実行しますが、マウントしたときには実行しません。
- 不要になった要求は `undefined` に戻します。ストアは部品より長く残るので、まだ実行されていない要求が、後から描かれた部品で実行されることがあります。
- 要求を取り消すときも、`undefined` に戻します。
- `P` が `undefined` を含まなければ、payload は必須です。

```ts
// ストアの action
set({ focusAt: createExecutionRequest() });
set({ scrollToRowAt: createExecutionRequest(50) });
```

### `ensureComponent`

```ts
ensureComponent<C extends ElementType>(
  component: C,
): ComponentType<ComponentPropsWithRef<C>>
```

組み込みタグ（`'div'` など）を、props と ref をそのまま渡すコンポーネントに変換して返します。コンポーネントを渡した場合はそのまま返します。

- 同じタグには同じコンポーネントを返します。
- `displayName` は `ensureComponent(タグ名)` です。

### `extendElement`

```ts
extendElement<P extends ExtendableProps>(
  element: ReactElement<P>,
  overrideProps?: Partial<P>,
  ...children: ReactNode[]
): ReactElement<P>
```

`overrideProps` を反映してエレメントを複製します（`cloneElement`）。`key` と `ref` は元のエレメントのものを引き継ぎます。

| プロパティ  | 反映方法                                                            |
| ----------- | ------------------------------------------------------------------- |
| `className` | 元の `className` の後ろに空白区切りで追加する（空文字は無視する）   |
| `style`     | 元の `style` にプロパティ単位で上書きする（`undefined` は無視する） |
| それ以外    | 上書きする（値が `undefined` のプロパティは無視する）               |

| 引数             | 型                | 説明                                       |
| ---------------- | ----------------- | ------------------------------------------ |
| `element`        | `ReactElement<P>` | 複製するエレメント                         |
| `overrideProps?` | `Partial<P>`      | 反映するプロパティ                         |
| `...children`    | `ReactNode[]`     | 子要素。省略した場合は元の子要素を引き継ぐ |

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

Fragment を透過して `children` を順に処理します。`forEachContent` はエレメント・文字列・数値を、`forEachElement` はエレメントだけを処理します。`null` / `undefined` / 真偽値は処理しません。

- 配列や iterable も展開します。
- `index` は、Fragment をまたいだ連番です。

### `getComponentName`

```ts
getComponentName(Component: ElementType): string
```

HOC の `displayName` などに使う、コンポーネントの名前を返します。

- 組み込みタグ（`'div'` など）はそのまま返します。
- `displayName` を関数名より優先します。
- どちらも無い（空文字の）場合は `Unknown` を返します。

### `setRefCurrent`

```ts
setRefCurrent<T = unknown>(
  value: T | null,
  ...refs: (RefCallback<T> | RefObject<T | null> | null | undefined)[]
): () => void
```

object ref には `current` を設定し、callback ref は `value` を渡して呼びます。`null` / `undefined` は無視します。

戻り値のクリーンアップ関数を呼ぶと、object ref には `null` を設定します。callback ref は、呼んだときにクリーンアップ関数を返した場合はそれを呼び、返さなかった場合は `null` を渡して呼びます。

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

`forEachContent` / `forEachElement` と同じ順で `children` を処理し、`callback` の戻り値の配列を返します。

`Children.map` と異なり、key の付け直しは行いません。別々の Fragment の中に同じ key があると、戻り値の配列の中で key が重複します。戻り値をそのまま描画する場合は、`callback` の中で key を付けてください。

```tsx
const items = transformElement(children, (element, index) => (
  <li key={index}>{element}</li>
));
```

### 型

| 型                                  | 説明                                                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AnyExecutionRequest`               | payload を使わない操作が受け取る Execution Request。payload の型を問わない要求、または `ExecutionMark`                                                 |
| `AppliedProps<P, Ds>`               | `applyDefaultProps` の戻り値の型                                                                                                                       |
| `ChangeDependencies`                | `xxxOn` のプロパティに渡す依存の値（1段目のプロパティを `Object.is` で比べる）                                                                         |
| `ControllableStateSetter<T, A>`     | `useControllableState` が返す、値を変える関数                                                                                                          |
| `CSSPropertiesWithVars`             | CSS 変数（`--name`）を書ける `CSSProperties`                                                                                                           |
| `EasingFunction`                    | `useAnimatedValue`・`useAnimationEffect` の `ease` の型 `(t: number) => number`（`@fringeworks/types` の型）                                           |
| `EqualityFunction<VALUE>`           | `useAnimatedValue`・`useAnimationEffect`・`usePreviousValue` の `isEqual` の型 `(a, b) => boolean`（`@fringeworks/types` の型）                        |
| `ExecutionArgs<P>`                  | Execution Request を作る関数の引数（`P` が `undefined` を含まなければ payload は必須）                                                                 |
| `ExecutionFunction<P>`              | `useExecutionAt` が返す、実行のきっかけになる関数                                                                                                      |
| `ExecutionRequest<P>`               | `useExecutionAt`・`createExecutionRequest` が作る Execution Request（`at`・`payload`）                                                                 |
| `ExecutionMark`                     | payload の要らない操作に、自分で作って渡す実行の印（実体は数値。要求のたびに異なる値にする。`0` はまだ要求していない。マウントしたときには実行しない） |
| `ExtendableProps`                   | `extendElement` に渡せるエレメントの props（`className`・`style`）                                                                                     |
| `FormatFunction<VALUE, RESULT>`     | 値を文字列などにする関数（`@fringeworks/types` の型）                                                                                                  |
| `FormatObject<VALUE, RESULT>`       | 値を文字列などにする `format` メソッドを持つオブジェクト（`@fringeworks/types` の型）                                                                  |
| `Formatter<VALUE, RESULT>`          | `useAnimatedValue`・`useAnimationEffect` の `formatter` に渡す関数、または `format` メソッドを持つオブジェクト（`@fringeworks/types` の型）            |
| `Interpolator<VALUE>`               | `useAnimatedValue`・`useAnimationEffect` の `interpolate` が返す関数の型 `(t: number) => VALUE`（`@fringeworks/types` の型）                           |
| `LatestRef<T>`                      | `useLatestRef` が返す参照                                                                                                                              |
| `SkippedDefaults`                   | `applyDefaultProps` でスキップされる値（`null`・`undefined`・`false`）                                                                                 |
| `UseAnimatedValueOptions<T, R>`     | `useAnimatedValue` のオプション                                                                                                                        |
| `UseAnimationEffectOptions<T, R>`   | `useAnimationEffect` のオプション                                                                                                                      |
| `UseControllableStateOptions<T, A>` | `useControllableState` のオプション                                                                                                                    |
| `UseExecutionAtResult<P>`           | `useExecutionAt` の戻り値の型                                                                                                                          |
| `UsePreviousValueOptions<T>`        | `usePreviousValue` のオプション                                                                                                                        |

## ライセンス

MIT
