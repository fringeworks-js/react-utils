import type {
  EasingFunction,
  EqualityFunction,
  Formatter,
  Interpolator,
} from '@fringeworks/types';

// useAnimationEffect・useAnimatedValue のオプションの型（@fringeworks/types の型）。
// interpolate が返す Interpolator、formatter の Formatter（とその中の FormatFunction・FormatObject）、
// ease の EasingFunction、isEqual の EqualityFunction。
// 利用者が `@fringeworks/types` を入れずに使えるよう、ここから export する
export type {
  EasingFunction,
  EqualityFunction,
  FormatFunction,
  FormatObject,
  Formatter,
  Interpolator,
} from '@fringeworks/types';

/**
 * `useAnimationEffect` のオプション
 *
 * `T` はアニメーションする値、`R` は `formatter` で変えた値（`formatter` が無ければ `T`）の型
 */
export type UseAnimationEffectOptions<T, R = T> = {
  /**
   * 2つの値から、`t`（0 〜 1）に応じた値を返す関数（interpolator）を作る関数。
   * d3-interpolate の `interpolate` や `interpolateRgb`、@fringeworks/interpolate の関数を包んだものなどを渡せる。
   * 数値と日付の場合は省略でき、省略すると線形に補間する（日付は時刻の数値で補間する）。
   * 省略した場合、どちらかの値が有限の数でない（`NaN`・`Infinity`・無効な日付）ときは補間せず、最初のフレームで新しい値にする。
   * 渡した関数では、有限の数でない値の扱いはその関数に任せる
   * @param a 再生を始める時点の値（途中で値が変わった場合は、その時点の途中の値）
   * @param b 新しい値
   * @returns `t` に応じた値を返す関数
   */
  interpolate?: (a: T, b: T) => Interpolator<T>;

  /**
   * アニメーションしている値を、返す値（表示する文字列など）に変える関数。
   * `Intl.NumberFormat`・`Intl.DateTimeFormat` などの `format` メソッドを持つオブジェクトも渡せる。
   * 変えた値が前と同じ（`Object.is`）なら、更新やコールバックを省く。未指定の場合は値をそのまま返す。
   * 変えると、再生している間は次のフレームから、再生していないときは描画の後に今の値を変え直して、新しいものを使う
   */
  formatter?: Formatter<T, R>;

  /**
   * 再生する時間（ミリ秒）。`NaN` や負の値は 0 として扱う
   *
   * @default 250
   */
  duration?: number;

  /**
   * 経過時間の割合（0 〜 1）に適用するイージング関数。未指定の場合は線形
   */
  ease?: EasingFunction;

  /**
   * マウントしたときの値。指定すると、この値から `value` へ再生する（`disabled` のときは使わない）
   */
  initialValue?: T;

  /**
   * `true` にすると再生せず、値が変わった描画でそのまま新しい値（`formatter` で変えた値）を返す。
   * 再生している間に `true` にすると、止めて新しい値にする。
   * `false` に戻すと、次に値が変わったときから、その時点の値を起点に再生する
   *
   * @default false
   */
  disabled?: boolean;

  /**
   * 値の比較関数。未指定の場合は、日付は時刻で、それ以外は `Object.is` で比較する
   * @param oldValue 前の値
   * @param newValue 新しい値
   * @returns 同じ値とみなす場合は true
   */
  isEqual?: EqualityFunction<T>;
};
