# 決めたことと理由(shell)

管理画面の共通の枠(`AppShell`・`SideNav`・`NavDrawer`・`NavLink`・`NavButton`・`NavSelect`・`BackLink`・`ContentContainer`・`PageContainer`・`PageWithBar`・`PageTransition`・`AppLogo`)を置く。

## ナビと本文

- ナビは、画面の配色が light でも dark でも暗い面(`surface-strong`)に置き、隣の本文は `canvas` の地にそのまま並べる(ユーザーが決めた)。面の色の差だけでナビと本文が分かれるので、本文を角丸・影・縁で浮かせず、周りに余白も置かない(ユーザーが決めた)。dark では面の差が小さいので、ナビの面に、drawer と同じ `edge-outer` の縁を重ねて分ける。縁はナビの外側に載るので、ナビに `z-sticky` を付け、記事のソースエディタのように面を塗った本文に隠れないようにする。本文は document と一緒に scroll し、ナビは sticky で残して中だけ scroll できるようにする。狭い画面では、同じ暗い面の sticky の帯の下に全幅の本文を置き、ナビは左の全高の drawer に収める。drawer の見出しは広い画面のナビと同じ左端に置き、閉じるボタンは右端に置く(ユーザーが決めた)。狭い画面では、focus した要素と ring が帯に隠れないよう、document の scroll-padding-top に帯の高さと ring の幅・offset を足した分を取る。ナビの各行(`NavLink`・`NavButton`・`NavSelect`)の設計は、下の「ナビの項目」に置く。
- **暗い面(`NavSurface`)**:外側の要素に `surface-strong` を塗り、内側の要素を `scheme-dark` にする。縁も内側に付けるので、light では白に近く、地に溶けて見えない。`surface-strong` は画面の配色で値が変わるので、1つの要素に両方を付けると、light の画面でも dark の値になる。広い画面のナビと狭い画面の帯で使う。drawer は `SheetFrame` が同じ2つの要素を持つので、class を渡す。
- **アプリのロゴ(`AppLogo`)**:角丸の四角と文字を文字の色で塗り、四角の中の S は切り抜いて下の面を見せる。面ごとに色を渡さずに、暗い面の上で白い四角になる。

## ナビの項目(`ui/nav/`)

- **管理画面側へ置く理由**:`NavLink`・`NavButton`・`NavSelect` は管理画面のサイドナビ専用の形(暗い面の上で現在地を示す行、必須アイコン、下段の言語・配色選択など)を持つため、`packages/ui` の汎用部品(`Link`・`Pressable`・`Spinner`・`SelectRoot`・`SelectValue`・`ListBoxPopover`)の上に管理画面側で組む。
- **狭い画面のナビ(`NavDrawer`)**：サイドナビと同じ幅(`w-60`)、背景面(`bg-surface-strong`)、ロゴの段の高さ(`h-14`)を使うため、管理画面側で `SheetFrame` の中にロゴとナビを置く。画面の先頭の端から引き出す動きと backdrop はシートに任せる。ログアウトを送信している間は、押したボタンで進行中であることを示し続けるため、閉じるボタンを無効にし、外の押下・スワイプ・Escape による閉じる操作も止める。
- **ナビの左端**:広い画面では、まとまりの見出しとリンクのアイコンを左から24px にそろえ、リンクの文言を48px にそろえる。アプリのロゴは、角丸の四角を左から20px に置き、四角(24px)の中心をリンクのアイコン(16px)の中心にそろえる(ユーザーが決めた)。ロゴの SVG は、左右に同じ幅の余白(24px の高さで 4px)を持ち、`px-4` の中に置く。狭い画面では、本文の左端と開くボタンのアイコンを24px にそろえる。
- **ナビのまとまりの見出し**:`caption-bold` の文字を、行の文字と同じ `fg` の 60% で描き、リンクとの間を 8px 空ける(ユーザーが決めた)。
- **今いる場所(`NavLink`)**:`aria-current="page"` を付け、行を `fg` の 10% で塗って半透明の縁を重ね、文字を `label` にする(ユーザーが決めた)。hover の行は `fg` の 5% にし、今いる場所より弱くする。`fg` は面の塗りに使わない決まりだが、暗い面の色は配色で変わり、どちらの面にも同じ強さで重ねるため、ナビの行だけは半透明の `fg` で塗る。縁は `::after` に描き、行の focus ring と両方見えるようにする。行の塗りの外に出ると塗りと同じ濃さに見えるので、1px 内側に描く。forced-colors でも縁を残す。focus ring は、ほかの部品と同じ `focus-ring` で描く。ナビは `scheme-dark` なので、light でも暗い面の上で見える。
- **ナビの選択(`NavSelect`)**:ナビの下の段で、言語と配色のような、選ぶとその場で当たる値を選ばせる。行はナビのリンクと同じ形にし、アイコン・今の値・上下の矢印(`chevrons-up-down`)を並べる。何を選ぶ行か(「言語」「配色」)は行に書かず、アイコンと開いた一覧の見出しで示す(ユーザーが決めた。名前まで並べると一番長い値で行が幅いっぱいになり、ほかの行と形がそろわないため)。選択肢が増えても形が変わらないよう `ToggleButtonGroup` にはしない(アイコンだけのボタンでは「自動」の意味が伝わりにくいため)。React Aria Components は一覧を開いている間もボタンを押した状態にするので、`nav-item-style.ts` の `opensList` ではほかのナビの行のように沈めず hover と同じ見た目にする。一覧は行の上に開き、`SelectRoot` の `containPortal` で同じ Select の中に描くことで、ボタンを再クリックして閉じる間も hover が続いて点滅しないようにする。ナビの暗い面の中に描かれるので、一覧の面も、画面の配色によらず dark の配色になる。今の値を選び直したときも、別タブで保存した値とのずれを上書きできるよう、`ListBoxPopover` の `onOptionPress` で確定を受け取って保存する。

## 前の画面へ戻るリンク(`BackLink`)

- 管理画面の編集・詳細画面で一覧へ戻るためのリンクは、管理画面側の `BackLink`(`ui/back-link.tsx`)として `Link`(`variant="none"`)の上に組む。文言の前に chevron を置き、下線を付けない(ユーザーが決めた)。chevron で戻るリンクと分かり、下線は svg に引けないので、付けると文言の下だけで途切れる。色は `fg-muted` にし、hover で `fg` にする。chevron は名前に入れない。chevron は 16px の枠の真ん中に細く描かれるので、枠を左へ 4px(`-ml-1`)はみ出させ、字面の左端を見出しの左端に寄せる(ユーザーが決めた)。文言との間には `gap-1` を置く。chevron の枠内の余白と合わせると、ナビのアイコンと文言の間隔にそろう。

## ページ幅

- `PageContainer` は管理画面の画面種別に応じた最大幅(`narrow`=`max-w-sm`・`form`=`max-w-xl`・`page`=`max-w-2xl`)で中身を中央に寄せる。`form-with-panel` は、狭い間は `form` と同じ幅、`@md:` からは、`form` と同じ幅の欄(608px)と右の情報の欄(280px)を 48px 空けて並べた幅にする。
- `packages/ui` の `theme.css` には汎用サイズ目盛り(`--max-width-xs`〜`2xl`)だけを置き、`OverlayFrame`(`Modal` の `xl`=`max-w-xl`・`2xl`=`max-w-2xl`)とフォーム幅・一覧幅をそろえる前提で同じ目盛りを参照する。

## 画面の高さに収める画面

- 記事の編集の画面のように、中身が自分でスクロールする画面は、`AppShell` の `fill` で、本文の領域を画面の高さに収め、上下左右の余白を外す。ページ全体をスクロールさせると、エディタのツールバーと保存の状態が本文と一緒に流れるため。
- `fill` にするかは、route の `staticData` の `fillsScreen` で、画面ごとに決める。サインイン後の枠(`SignedInLayout`)は、移り終えた画面の値を読む。枠のほかの部分は同じなので、別の部品に分けない。

## 画面の上の帯(`ui/page-bar/`)

- ページモジュールの作成と編集の画面は、前の画面へ戻るリンクと画面の操作を、上に貼り付く 48px の帯に置く。帯は本文の領域の端まで伸ばし、中身の左右は下の本文とそろえる(ユーザーが決めた)。ボタンは、記事のエディタの帯と同じ `sm` にする。
- 画面の見出しが帯の下に隠れている間は、戻るリンクの文言を画面の名前に替える(ユーザーが決めた)。リンクのアクセシブルな名前は、行き先のままにする。
- 帯とリンクは `PageWithBar` が持ち続け、画面の名前と操作は、画面の中身が `BarHeading` と `BarActions` で portal を通して出す。読み込みの前後で中身が替わっても、リンクに移した focus が残る。名前の portal は `pointer-events-none` にし、押した先をリンクにする。portal の中で押すと、React のイベントがリンクに届かず、ブラウザがページを読み込み直す。
- 帯を持つ画面は、route の `staticData` の `hasPageBar` で決め、`AppShell` が余白を外す(`flush`)。スクロールは document のままにする。帯の高さは `scroll-padding-top` と Toast の位置に足し(`app/app.css`)、focus した欄と知らせが帯と重ならないようにする。
- 見出しが隠れたかは、スクロールのたびに見出しと帯の位置を比べて決める。`IntersectionObserver` の `rootMargin` は作るときに決まり、狭い画面のヘッダーの有無で帯の位置が変わると作り直しが要る。

## 画面が浮かび上がる動き(`PageTransition`)

- opacity と 20px の上昇を、300ms の ease-out で動かす(ユーザーが決めた)。Dialog と同じ `--ease-standard` の 200ms では、出た瞬間にほぼ見えてしまい、不自然だった(ユーザーが見つけた)。終わった後に位置を残さない(`animation-fill-mode` を付けない。`translate` が残ると、中の要素の重ね順と `position: fixed` の基準が変わる)。

## container query の基準と段

- 管理画面の `@container` 定義は `ContentContainer` 1 箇所だけに閉じ込め、名前付きコンテナ(`@container/*`)は禁止する。
- container query の段は `@sm:`(42rem / 672px・タブレット〜PC 標準のメイン境界)と `@md:`(64rem / 1024px・大画面 PC 向けの保険)の 2 段に統一する。
- `Modal` は `AppShell` の `main` の外に描かれるため、内部で `@sm:` を使うページ幅モーダル(`ImagePickerBody` など)の中身では `ContentContainer` で包み直す。

## 再レンダリングの期待

- `SideNav` は狭い画面で drawer を開閉するための `isOpen` だけを持つ。開閉で再レンダリングするのは `SideNav` とその配下のナビ項目だけで、画面本体(`AppShell` の `children`)には影響しないため、追加の memo 化は行わない。
- `PageWithBar` は、見出しが隠れているかを持つ。切り替わるときに再レンダリングするのは、帯と、帯の context を読む見出しと操作だけで、フォームは再レンダリングしない。

## 割り切ったこと

特になし。
