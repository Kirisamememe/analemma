# 決めたことと理由(フォーム)

フォームの値と検証は TanStack Form で管理する(ユーザーが決めた)。部品は次の3層に分ける(ユーザーが決めた)。上の2層はデザインシステムにあり、分け方の決まりは `packages/ui/DECISIONS.md` の「入力とフィールドの層」にある。

- 入力(`TextInput`・`CheckboxInput` など)は、操作と見た目だけを持つ。見出しになるラベル・補足・エラーメッセージは持たない。
- フィールド(`TextField`・`Checkbox` など)は、入力にラベル・補足・エラーメッセージを結び付ける。外の状態管理やフォームのライブラリに依存しない。関連付けには React Aria Components の slot を使う。単独の呼び出し元は `defaultValue` と `validate` を使える。外から状態を管理するときは `value`・`onChange`・`onBlur`・`errorMessage` を使う。
- フォームのライブラリとのつなぎ(`field.TextField` など)は、フィールドを TanStack Form の field につなぐ。`@/components/forms` の `useAppForm` は TanStack Form の `createFormHook` で部品を登録する。feature は `form.AppField` の中で、field の値の型に合う部品を選ぶ。`field.TextField` は文字列の field の値・変更・blur と、validator が返した文字列のエラーメッセージを `TextField` に渡す。
- 入力欄が出す決まった文言(「必須」と「任意」、Select の placeholder と「選択なし」、日付が未完のときの知らせ、数値の増減のボタンの名前)は、`field.*` の部品が訳から引いて、デザインシステム(`packages/ui`)の入力欄に渡す。feature は `isRequired` を渡すだけでよい。`field.*` の部品は、Checkbox を除いて、`isRequired` が `true` でない欄に「任意」を渡す。デザインシステムの入力欄を直に使う部品(パスキーの名前の入力欄など)は、自分で文言を渡す。
- 日付の一部入力や数値の確定前入力のように TanStack Form の確定値に反映されない途中入力は、`DateField`・`DateTimeField`・`NumberField` が `uncommittedRef` で「確定前の入力があるか」を返す関数を渡す。`UncommittedInputStore`(`useUncommittedInputStore`)は、保存や離脱の確認で必要になったときに、その関数を呼ぶ。読むのはその時点の1回だけで、変わるたびに知らせても使う所が無い。DOM 属性や `MutationObserver` に依存せず、ほかのフォームでも `form.Form` の `uncommittedInputs` に渡せば使える。
- 欄の値をまとめて戻したときは、`ServerErrorStore` の `clearAround` で、その場所と、その子と親の場所にある誤りを消す。1つの欄の入力では、子の欄を持たないので `clearFor` で足りる。
- 保存した値から変更があることは、`ChangedFieldsContext` に store を渡したフォームだけが表示する。欄は自分の場所を尋ね(`useChangedLabel`)、`packages/ui` の入力欄に「変更あり」の文言を渡す。渡さないフォーム(記事・画像・パスキーなど)の見た目は変わらない。`UncommittedInputStore` の `subscribe` は、確定前の入力が現れたときと消えたときに知らせ、保存を押せるかを替えるのに使う。

フォームは `form.AppForm` の中に `form.Form` を置いて組む。`form.Form` は、送ったときに `form.handleSubmit` を呼び、送信の検証と `onSubmit` の間は Enter で送り直させない。`onSubmit` で `useApiMutation` の `mutateAndWait` を待つと、server の応答と送信後の処理が終わるまで、入力欄の変更と送り直しが止まる。`onSubmit` が応答を待たずに終わるときは、送っている間を `isPending` で渡す。server が断った入力の誤りは、`useServerErrorStore` で作った store を `form.Form` の `serverErrors` に渡し、各入力欄やまとまりが自分の場所の誤りだけを `useServerError` で購読する(`field.*` の入力部品は `useFieldError` の中で購読し、呼び出し元独自の入力欄やまとまりは `useServerError` を直接呼ぶ)。`field.TextField` は React Aria Components の `validationBehavior="aria"` を指定する。必須の状態を伝えながら、ブラウザが送信を先に止めるのを防ぎ、TanStack Form の validator や server のエラーメッセージを入力欄に結び付ける。blur で出た誤りを直した直後の Enter でも、現在の値を検証して送れるように `canSubmitWhenInvalid` を使う。

```tsx
import { Button } from "@analemma/ui/primitives/button";

import { useAppForm } from "@/components/forms";

const form = useAppForm({
  canSubmitWhenInvalid: true,
  defaultValues: { title: "" },
  onSubmit,
});

return (
  <form.AppForm>
    <form.Form>
      <form.AppField name="title">
        {(field) => <field.TextField isRequired label={titleLabel} />}
      </form.AppField>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button
            isPending={isSubmitting}
            pendingLabel={pendingLabel}
            type="submit"
          >
            {saveLabel}
          </Button>
        )}
      </form.Subscribe>
    </form.Form>
  </form.AppForm>
);
```

送るボタンを中に持たない入力欄の集まり(記事の編集の画面の記事情報の欄)は、`form.Form` で包まず、`FieldsScope` で `ServerErrorStore` と `UncommittedInputStore` だけを渡す。入力欄は同じく `useServerError` で自分の場所の誤りを購読し、途中入力を `UncommittedInputStore` から尋ねられるように登録する。誤りの欄へ focus を移すことは、`form` の要素が無いので行わない。

blur で出る誤りと、送信時に受け取る誤りと、入力すると送信時の誤りが消えることを試せる story は、Storybook のアプリの `components/forms/form.stories.tsx` に置く。

## 送信の検証で止めたときの focus

送信の検証で止めたら、`form.Form` が、最初の誤りの欄を見える位置までスクロールし、その欄に focus を移す(ユーザーが決めた)。画面ごとに書かず、どのフォームにも効かせる。

- 最初の欄は、画面の上にある欄(DOM の並び)にする。TanStack Form の field を登録した順は、並べ替えた repeat などで画面の並びと食い違う。
- 誤りの欄を探して focus を移すのは、primitives の `focusFirstInvalidField`。誤りの欄の外枠に React Aria Components が付ける `data-invalid` を読むので、primitives に置く。欄の中の、Tab で届く要素(Select のボタン、日付の最初の欄など)に移し、Select の隠れた `select` や、数値の入力欄の増減のボタンには移さない。
- TanStack Form の状態が変わってから、React が誤りを描き終えるのを待つため、次の描画の前(`requestAnimationFrame`)に探す。
- スクロールは、欄の外枠(ラベルからエラーメッセージまで)が見える最小の量だけにする(`block: "nearest"`)。見えている欄では動かさない。focus を移すときのスクロールは止める(`preventScroll`)。入力欄だけが見える位置で止まり、ラベルが画面の外に残るため。
- 送ってから server が断った誤りは、`form.Form` の `serverErrors` に渡した store に `replace` で反映する。`form.Form` は、`onSubmit` が終わったときに誤りが残っていれば `focusFirstInvalidField` を呼び、最初の誤りの欄へ focus を移す。`onSubmit` は、`replace` を呼び終えるまで終わらせない(送信の Promise を待つ)。どう知らせるかは `apps/admin/DECISIONS.md` の「知らせの出し分け」。

## 送った後に始める検証

Dialog の名前の入力(パスキーの追加と名前の変更、トークンの発行)は、`checkAfterSubmit` で、最初に送るまでは誤りを出さず、送った後は入力のたびに確かめる。focus が外れたとき(onBlur)に誤りを出すと、入力欄の下に知らせが増えて、その下のボタンが押下の途中で下へずれ、「キャンセル」を押しても押せないことがある。送ってから出すなら、押したボタンは動かない。TanStack Form の `revalidateLogic` でも同じことができるが、features は TanStack Form を直に import できない(`apps/admin/DECISIONS.md` の「features の依存」)ので、`@/components/forms` が validator を作る関数を持つ。

## 送信の途中の入力

`form.handleSubmit` を呼んでから、送信の検証と `onSubmit` が終わるまで(TanStack Form の `isSubmitting`)、`field.*` の部品は入力を受け付けない。送信の検証は、onChange・onBlur・onSubmit の validator を、その時点の値ですべて実行し直す。止めないと、応答を待つ間に変えた入力が、検証した値と異なる値として `onSubmit` に渡る。`isSubmitting` は送信の検証の間も立つので、上の例の `Button` の `isPending` も、検証の応答を待つ間から送信中になる。

入力欄のほかに値を変えるボタン(画像を選ぶ、repeat の要素を足すなど)は、`useIsSubmitting` を読んで `isDisabled` で止める。押したボタンか入力欄に focus があるので、ほかのボタンを無効にしても focus は外れない。

入力欄を止めるときは、部品ごとに読み取り専用(`isReadOnly`)を渡す。`isDisabled`・`fieldset` の `disabled`・`inert` は、focus を外すので使わない。React Aria Components の context で `Form` からまとめて渡す案もあるが、primitives は `isReadOnly` の既定値の `false` を渡し、その `false` が context の値より勝つ。まとめて渡すには primitives が既定値を渡さないように直す必要があり、部品ごとに渡すより差分が大きい。`field.Select` は、React Aria Components の Select が読み取り専用を持たないので、`isDisabled` で止める。Select に focus がある間は Enter で送れず、送るときの focus はほかの欄かボタンにあるので、無効にしても focus は外れない。`field.NumberField` は、読み取り専用でも全選択して貼り付けた値を確定するので、送信の途中の変更を受け取らない。読み取り専用の見た目は primitives のまま変えない(NumberField の増減のボタンは無効の色になる)。

入力や blur で実行される非同期の validator(`onChangeAsync`・`onBlurAsync`)が答えるまでの間は、入力を止めない。止めると、打つたびに入力欄が止まり、続けて打てなくなる。送信のときに検証を実行し直すので、送信の途中だけ止めれば、検証した値と `onSubmit` に渡る値はそろう。送信の途中に6つの部品が入力を受け付けないことを試せる story は Storybook のアプリの `components/forms/submitting.stories.tsx` に置く。

## Checkbox、Select、DateField、DateTimeField

`field.Checkbox` はチェックを外した値を `false` として渡す。値は boolean だけを受け取る(ページモジュールの真偽値のフィールドは、いつも値を持つ)。`field.Select` は選択を解除した値を `null` で渡す。任意の Select では `null` のときも「選択なし」を選択中として表示し、その選択肢から矢印キーで移れるようにする。`field.DateField` は入力した日付を `YYYY-MM-DD` で渡す。`field.DateTimeField` は、分まで入れた日時を UTC の ISO 8601 で渡す。日付の欄とは値の形が違うので、別の部品にした(`packages/ui/DECISIONS.md` の「日時の入力欄」)。

日付が未完の間は、React Aria Components の確定値に直前の日付が残る。`DateField` は、focus が外れた時点で年・月・日の状態を調べ、未完のときだけ React Aria Components の native の検証で送信を止める。TanStack Form が受け取った誤りは、ほかの入力と同じように表示する。呼び出し元が別の日付を渡したら、前の日付の未完の状態は引き継がない。

## NumberField、TextArea

`field.NumberField` は空の欄を `null` として渡す。React Aria Components の NumberField は空を `NaN` で表すので、入力欄に渡すときは `null` を `NaN` に、受け取るときは `NaN` を `null` に替える。`0` は入力した値として残る。`field.TextArea` は `field.TextField` と同じく、空の欄を空の文字列として渡す。

## 再レンダリングの期待

server が断った誤りを購読する `ServerErrorStore` は、場所ごとに listener を分けて持つ。誤りの反映・消去では、内容が変わった場所の入力欄だけを再レンダリングし、フォーム全体や無関係な入力欄を再レンダリングしない(`__tests__/bound-form.test.tsx`・`hooks/__tests__/use-server-error-store.test.ts`)。`UncommittedInputStore` は React の state を持たず、呼ばれたときに入力欄の状態を調べるだけなので、途中入力の開始・終了でフォーム全体や無関係な入力欄を再レンダリングしない。

## 割り切ったこと

- **送信の検証で同期の validator が throw するとき**。TanStack Form 1.33.5 は、送信の検証で同期の validator が throw すると、`isSubmitting` を戻さない。フォームを作り直す(画面を開き直す)まで、入力欄は変更を受け付けない。上の例のようにボタンにも `isSubmitting` を渡していると、ボタンの表示も送信中のままになる。非同期の validator の reject は誤りとして受け取るので、入力を再開できる。今の validator は誤りを文言で返し(zod の `safeParse` など)、throw しない。直すには、送信の状態を戻す処理を `form.Form` に足す必要がある。
- **年 `0000` の日付**。contract が受け付ける年 `0000` は、日付の入力欄では扱わない(ユーザーが決めた)。React Aria Components が日付に使う `CalendarDate` で扱うには、別の入力表現を決める必要がある。
