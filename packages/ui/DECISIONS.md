# 決めたことと理由(デザインシステム)

管理画面と公開サイト(Amayadori)で、同じデザインシステムを使う(ユーザーが決めた)。色や文字などの役割は `theme.css`、animation の class と keyframes は `animation.css` に置く。アプリごとに変えるのは1層目のパレットだけで、2層目から下(役割の名前・文字の目盛り・状態・規則)はそろえる。公開サイトへの配り方は、まだ決めていない(リポジトリの `AGENTS.md` の「まだ決めていないこと」)。

## package に切り出す

デザインシステムは、管理画面から切り出し、`packages/ui`(`@analemma/ui`。private)に置く(ユーザーが決めた)。コードが増えてきたので、見通しを良くし、境界をはっきりさせるため。

- 依存の向きは、管理画面 → ui、Storybook のアプリ → ui・管理画面だけ。ui は、管理画面・Storybook のアプリ・contract を import せず、`package.json` にも書かない。相対パスの import は lint の `no-cross-workspace-import`、管理画面の別名やパッケージ名の import は、製品のコードでは lint の `no-restricted-imports`、テストでは型検査が止める。`package.json` に書かないことは、`tooling/structure/` のテストが止める。
- ビルドしない(`dist` を作らない)。管理画面と Storybook のアプリが、ソースのまま読む。npm には出さない。
- import は `@analemma/ui/<パス>`(例:`@analemma/ui/primitives/button`。フォルダの入口は `@analemma/ui/layout`)で書く。管理画面・Storybook のアプリ・ui の、それぞれの tsconfig の `paths` が、`@analemma/ui/*` を `packages/ui/src/*` に向けて解決する(ui 自身は自分の `src/*`)。`package.json` に `exports` を持たせないのは、フォルダの `index.ts` とファイルの両方を、同じ書き方で読んでいるため。`paths` なら、今の解決と同じになる。ui の中の CSS の import(`app.css` の `theme.css` と `animation.css`)は、相対パスで書く。
- `app.css`(Tailwind の入口)は、このフォルダを指す `@source` を持つ。Tailwind は Vite の root(管理画面か Storybook のアプリ)から class を探すので、root の外にある ui の class は、`@source` で足さないと CSS に出ない。
- テストの前処理(`test-setup/`)は ui が持ち、管理画面と Storybook のアプリの `bunfig.toml` が読む。管理画面の `test-setup/` には、管理画面の訳と画面のテストが使う `field-guide.ts` だけが残る。
- 前処理で、happy-dom の `document instanceof Document` を、ブラウザと同じ `true` にする。`false` のままだと、React Aria Components の Dialog が、中の欄に focus があることを見落として自分へ focus を移し、開いたらすぐ打てること(`autoFocus`)をテストできない。
- 前処理で、テストの失敗の文に出す DOM のノードを、要素なら HTML の始めの200字、それ以外ならノードの名前に縮める。`expect(要素).toBeNull()` のような失敗では、bun が画面全体をたどって表示を作り、編集の画面では約20億字・約8GB のメモリと十数秒を使って、マシンを止めかけた。
- 前処理で、`Selection` の `collapse` を、カーソルが今と同じ位置にあるときは何もしないようにする。happy-dom は、位置が変わらなくても `selectionchange` をその場で起こす。日付の欄を押すと、React Aria が `selectionchange` を受けてカーソルを同じ位置に置き直すので、スタックがあふれるまで繰り返し、テストのログに誤りが並ぶ。Chrome では、位置が変わらなければ `selectionchange` は起きず、繰り返さない。
- ui のテストは、i18next を使わない。ui の製品のコードが訳を引かないため(下の「層」の、管理画面の業務と配線を知らない決まり)。

## 考え方

- CSS の変数は土台でしかない。色の組み合わせ・文字の役割・状態の見せ方といった具体的な UI の規則は、部品の層で守る(ユーザーが決めた)。変数を増やして規則を表そうとすると、変数が増えるほど選び方の自由も増え、守らせたいことが守られない。層を増やして、変数の層は柔軟に、部品の層は厳しくする。
- 管理画面では、画面のコードに色も不透明度も選ばせない。画面のコードは `<Badge tone="danger">` のように用途を部品に渡し、どの色をどの不透明度で使うかは、部品の中で用途ごとに1つに決める。公開サイトは決まりから外れる UI が多いので、もっと柔軟にする(公開サイトを作るときに決める)。
- 変数は、エージェントが覚えて選べる数に抑える。

## 層

| 層                    | 置く所                                | 中身                                                                                                                |
| --------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1. パレット           | `theme.css` の `:root`(`@theme` の外) | `--palette-<系統>-<段>`。class にならない。アプリごとに差し替える                                                   |
| 2. 役割               | `@theme static`                       | 色・文字・角丸・影・重ね順・幅・画面の幅・格子・縦横比・動き                                                        |
| 3. utility と variant | `@utility`・`@custom-variant`         | 大きさ(`h-control` など)・状態(`state-hover` など)・`focus-ring`・状態の variant                                    |
| 4. base               | `@layer base`                         | light と dark の切り替え、最小幅(360px)、言語ごとの字体、`th`・`::selection`・`mark`、reduced motion、forced-colors |

- `@theme static` の先頭で `--*: initial` にして、Tailwind の既定の変数を全部消し、要るものだけを書き戻す。既定が残ると、`font-serif`・`tracking-*`・`drop-shadow-*` のような、デザインシステムに無い class が作られる。
- `static` にして、使っていない変数も出力する。役割の色はパレットの変数を `light-dark()` で参照するので、部品の中の `var()` からも読める必要がある。

## 幅

- 対応する最小幅は 360px とし、`theme.css` の `@layer base` で `body` に `min-width: 360px` を当てる(`rem` ではなく `px` にする理由は直下の `DECISIONS.md` の「対応する最小幅」)。360px 未満の画面幅では縮めず横スクロールにする。
- 最大幅は `--max-width-*` に汎用サイズ目盛り(`xs` 20rem・`sm` 24rem・`md` 28rem・`lg` 32rem・`xl` 40rem・`2xl` 72rem)を定義し、`max-w-*` で使う(`--max-width-xs` は `Tooltip` の最大幅)。`OverlayFrame`(`DialogFrame` の `xs`=`max-w-xs`・`md`=`max-w-md`、`Modal` の `xl`=`max-w-xl`・`2xl`=`max-w-2xl`)は、この汎用サイズ目盛りをそのまま `size` の名前として使う。
- レスポンシブはモバイルファーストを原則とし、`max-*:`・`@max-*:` の指定を禁止する。
- viewport のブレークポイント(`sm:` 64rem / 1024px)と container query(`@sm:` 42rem・`@md:` 64rem)は管理画面(`apps/admin/src/app/app.css`)側の責務とし、`packages/ui` には `@container`・`@*:`・`sm:` を置かない。管理画面の基準と段の判断は `apps/admin/src/components/shell/DECISIONS.md`。

## 色

色を26個だけ持ち、`line` のほかは不透明にする。

| 種類                       | 名前                                                                                                                                                                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 面                         | `canvas`(画面の地)・`surface`(カード・ダイアログ・入力欄)・`surface-muted`(面の上の控えめな塗り)・`surface-inset`(面の上に一段沈めた下地)・`surface-raised`(その下地の上に一段浮かせた面)・`surface-strong`(どちらの配色でも暗い面) |
| 文字と線                   | `fg`・`fg-muted`(補足と placeholder)・`line`(装飾の線)・`line-strong`(機能の線)・`focus`                                                                                                                                            |
| 塗り                       | `primary`・`on-primary`・`danger-strong`・`on-danger-strong`(取り消せない操作のボタンと失敗の Toast)                                                                                                                                |
| 強調                       | `accent`(選んでいるものや、目を向けてほしいもの)                                                                                                                                                                                    |
| 意味                       | `info`・`success`・`warning`・`danger` と、その塗りの上の文字の `on-info`・`on-success`・`on-warning`・`on-danger`                                                                                                                  |
| light と dark で変わらない | `scrim`(画像や画面の上に重ねて暗くする色)・`on-media`(画像の上の文字)                                                                                                                                                               |

- `surface-muted` は、面の中に置く内容の下地(トークンの値の欄、中身の無い欄のアイコンの丸、ドラッグしている行など)に使う。light で neutral-100、dark で neutral-800 にする(ユーザーが決めた。dark では `surface` より一段明るい、浮いた下地になる)。この下地の上にも、ほかの面と同じく `fg` と `fg-muted` の文字を載せられる。`fg` は前景(文字・アイコン)の色なので、薄めて面の塗りに使わない(ユーザーが決めた)。
- `surface-inset` と `surface-raised` は組で使う。`surface-inset` は面の上に一段沈めた下地、`surface-raised` はその上に一段浮かせて載せる面で、切り替えやタブのように、下地の上に選んだものを載せる部品に使う(ユーザーが決めた)。今は、この組を使う画面が無く、色の見本とコントラストのテストだけが読む。light は下地が neutral-100、載せる面が白で、`surface-muted` と `surface` と同じ。dark は下地を `canvas` より暗い neutral-950 に沈め、載せる面を neutral-800 に浮かせる。`surface-muted` と `surface` の組のままだと、dark では載せる面の方が下地より暗く、へこんで見えた。載せる面をもっと明るくすると、その上の件数のバッジ(`fg-muted` の文字と、同じ色の 15% の面)のコントラストが下がる。
- 透明度付きの色の変数は、線の `line` のほかに作らない。`line` を半透明にするのは、どの面の上でも、面との濃さの差をそろえるため。薄い色は、部品の中で Tailwind の不透明度の修飾(`bg-danger/10` など)で作る。透明度付きの変数を足していくと、同じような色の変数が増える。
- 面の色は不透明にする。`surface-strong` は狭い画面の sticky の帯にも使うので、下が透けない。
- 意味の色の塗りの上の文字は、色ごとの `on-*`(`on-info` など)にする。今の値はどれも同じ(light では白、dark では黒に近い neutral-950)。dark の意味の色は明るく、白い文字では読めないため。色ごとに名前を分けておき、塗りによって文字の色を変えたくなったときに、部品を書き換えずに済むようにする(ユーザーが決めた)。
- 取り消せない操作(削除・すべてのセッションからのログアウトなど)のボタンと失敗の Toast(どちらも `danger` の tone)は、`danger` と別の塗り `danger-strong`(light で red-600、dark で red-650)に、白い文字 `on-danger-strong` を載せる。dark では、暗い面の上の赤い文字が 4.5:1 に届くには明るい赤(red-400)が要り、塗りの上の白い文字が 4.5:1 に届くには濃い赤が要るので、1つの赤では両立できない。red-400 の塗りに黒い文字では色が薄く見えたので、濃い赤の塗りに白い文字にした(ユーザーが決めた)。赤は、ほかの色となじむよう、彩度を抑えて少し青に寄せる(ユーザーが決めた)。`danger` は、文字・枠・薄い面(`Notice`・`Badge`・入力欄の誤り)の色として残す。名前は `primary` と `on-primary` に合わせる(`on-X` は、`X` の塗りの上に載せる文字の色)。
- `black`・`white` という名前は使わず、用途の名前(`scrim`・`on-media`)にする。`bg-white` をカードに、`text-white` を塗りの上に、と書かれやすく、dark の意味の色の塗りの上の白い文字は、コントラストが 1.7〜2.9:1 しかない。
- パレットの neutral は、わずかに青に寄せた灰色にする(ユーザーが決めた)。色相は、どの段も light の `primary` と同じ 274.67 にそろえ、`accent` の青紫(276)とも合わせる。彩度は中間の明るさを頂点に、白と黒へ向かって滑らかに下げる。段ごとに色相や彩度がずれると、隣り合う面の片方だけが青く見える。隣り合う役割の明るさの差が小さいので、段は 25・850 のように細かく分ける。役割の名前は、自分たちの名前(`canvas`・`surface`・`fg` など)を使う。
- 管理画面の `primary` は、light で黒に近い neutral-700、dark で青紫の indigo-600 にし、どちらも白い文字を載せる(ユーザーが決めた)。ボタンのほかに、Checkbox・Radio・進み具合・置く位置の線にも使う。dark の `primary` は、`canvas` の上で 3.4:1、`surface` の上で 3.1:1 なので、塗りと、その塗りに合わせた線にだけ使い、文字の色にはしない(lint で止まる)。
- `surface-strong` は、画面の配色が light でも dark でも暗い面の色で、今はナビに使う(ユーザーが決めた)。light でも暗いので、ほかの面の値では表せず、役割を分ける。名前は使う場所でなく面の強さで付け、`danger-strong`・`line-strong` とそろえる。面の上の文字や線には新しい色を足さず、面の中を `scheme-dark` にして dark の `fg` をそのまま使う。
- `accent` は、選んでいるものや、目を向けてほしいものを強調する色(ユーザーが決めた)。特定の部品の色にせず、`danger` と同じ形で持つ。文字・アイコン・線と、不透明度を付けた薄い面に使う。
  - `primary` は押す操作と、入力の値が入っていることを示す色。light では黒に近いので、押す操作のそばに置いても、`accent` と見分けられる。`focus` は neutral なので、どちらの配色でも `accent` と見分けられる。
  - `info` は、知らせの種類(`Notice` や `Badge` の状態)を示す色。`accent` は状態を表さない。
  - 線・薄い面・文字を組にするときも、専用の utility を作らず、不透明度の修飾で書く(ユーザーが決めた)。`Button` の `accent` は `border-accent/80 bg-accent/5 text-accent` にする。面を 10% にすると、light で hover を重ねたときに文字が 4.5:1 に届かない。`canvas` と `surface` の上に置く。`surface-muted` のような濃い面の上では、5% でも hover を重ねると届かない(light で 4.36:1)。
- light の意味の色は、薄い面の上の文字でも 4.5:1(WCAG の AA)に届く段にする(red-700・green-800・amber-800・blue-700)。
- コントラストは、theme.css を読むテスト(`packages/ui/__tests__/theme-contrast.test.ts`)で確かめる。塗りと、その上の文字の組(`on-*`)は、hover の重ねも含めて 4.5:1 に届く。意味の色と `accent` は、面(`canvas`・`surface`・`surface-muted`・`surface-inset`・`surface-raised`)と、その上の `/10` の薄い面の上の文字として、light でも dark でも 4.5:1 に届く。`surface-strong` の上の dark の `fg`・`fg-muted` と、`canvas` と `surface` の上の `accent` の `/5` の薄い面に hover を重ねた上の `accent` の文字も、同じく 4.5:1 に届く。OKLCH を sRGB に直し、sRGB に入らない色は 0〜1 に clamp して計算する。計算は役割の色の定義を読むので、同じテストで、役割の色をほかの場所で上書きしないこと(forced-colors のシステムの色を除く)、`on-*` が、`on-` を除いた名前の塗りと組になること(画像の上の `on-media` を除く)、hover の重ねが文字の色を透明と混ぜたものであることも確かめる。上書きは forced-colors の中だけに許し、そこでは塗りを `Highlight` に、その上の文字を `HighlightText` に差し替えること、パレットの色も1か所だけで定義すること、hover の utility が1か所だけであることも確かめる(CSS のコメントは除いて読む)。どれかが崩れると、計算した色と実際の色が食い違う。面の役割は、実際に下に来る面と同じ色にならないこと(1.02:1 以上)を、`line`・`line-strong`・`edge-t` などの線は、決めた面の上で、light と dark の濃さがそろい、決めた濃さになることを、同じテストで確かめる。下に来る面は、使っている組だけを並べる。面を新しい組で重ねるときは、組も足す。
- `fg-muted` は light で neutral-500、dark で neutral-400 にする(ユーザーが決めた)。`fg` と `fg-muted` の文字が、どの面の上でも light と dark で 4.5:1 に届くことを、コントラストのテストで確かめる。
- 文字の選択(`::selection`)は、light で `primary` の 20%、dark で `accent` の 35% を重ねる。dark の `primary` の 20% は、`canvas` との差が 1.2:1 しかなく、選んだ範囲が見えない(`accent` の 35% は 1.8:1)。
- `focus` は、light では `primary` と同じ neutral-700、dark では `fg` と同じ neutral-50 にする(ユーザーが決めた)。選択中を表す `accent` と同じ色だと、選択中の画像やタグに focus が当たっても見分けられない。輪は細い線なので、地に対して 3:1 に届く色が要る。
- **線の色は、装飾と機能の2つに分ける**(ユーザーが決めた)。
  - `line` は装飾の線。カード・ボタン・絞り込みのタグ・区切り・破線の枠など、無くても操作に困らない線に使う。`border` の既定の色で、`surface` の上の濃さは約 1.3:1。`fg` を light で 12%、dark で 9.75% 重ねる。
  - `line-strong` は機能の線。入力欄・Checkbox のように、線が無いと入力できる場所が分からないものと、つかんでいる行に使う。`surface` の上の濃さは約 2.1:1(light で neutral-300、dark で neutral-600)。
  - 太い線と、広い範囲を囲む破線は、意味を伝える線でも `line` で足りる(ユーザーが決めた)。
- **線の濃さは、light と dark で同じコントラストにそろえる**(ユーザーが決めた)。濃さは、線が実際に載る面の上で測る。`border` は自分の面、`edge-*` は面の外の中身の上に載る。
- ボタンの枠に `line-strong` を使わない(ユーザーが決めた)。枠のあるカードの中に置くと、カードよりボタンの枠が目立つ。
- `line-strong` の class を書けるのは `primitives/` だけで、layout・`features/*/ui/`・`components/*/ui/` では書けない(lint で止まる。ユーザーが決めた)。文字の色の `fg-muted` を枠に流用しない(役割を混ぜない。ユーザーが決めた)。
- border の色は、`theme.css` の base の層(`@layer base`)で `line` を既定にする。線を引くときは幅の class(`border`・`border-s`・`border-b` など)だけを書き、`border-line` は書かない。色の class を書くのは、`line` のほかの色(`line-strong`・意味の色・`transparent` など)にするときと、`tv` の variant や状態の variant(`is-*:`)でほかの色にした線を `line` に戻すときだけにする(ユーザーが決めた)。既定と同じ class が並ぶと、どこで色を変えているのかが読み取りにくい。

### 枠と面の境界

線は、どこに引くかで書き方を選ぶ(ユーザーが決めた)。迷ったら `border` でよい。

| 線を引く場所                                       | 書き方                                 |
| -------------------------------------------------- | -------------------------------------- |
| 無地の面を囲む線、無地の面の中の線                 | `border`・`border-t` など              |
| 入力を受ける部品の枠                               | `border border-line-strong`            |
| ほかの中身の上に浮いた面の縁、画像の隣に置く面の縁 | `edge-outer`                           |
| スクロールする中身に接する、領域の1辺              | `edge-t`・`edge-b`・`edge-l`・`edge-r` |
| 並べた2つのものの間                                | `Separator`                            |

- **`border` を既定にする理由**:線のほとんどは無地の面に引く。Tailwind CSS の標準の書き方がそのまま正しければ、書くたびに決まりを調べたり、lint の診断で直したりしないで済む。
- **目的は、色を喧嘩させないこと**(ユーザーが決めた)。画像・色の面・スクロールする中身の隣に引く線は、半透明にして、その中身の上に重ねる。
- **`border` は、半透明の色でも隣の中身には重ならない。** `border` は要素の中に場所を取り、自分の背景の上に描かれるので、隣に画像が来ると、画像と面の間に別の色の筋が見える。`edge-*` は要素の外側に描くので、隣の中身に重なる。
- **`edge-outer`**(4辺)。Dialog・Popover・drawer・ナビ・画像ビューアの帯と情報パネル・画像の上の矢印に使う。`fg` を light で 10%、dark で 14% 重ねる。線は面の外に載るので、面と背後の両方と見分けられる濃さが要る。dark では面が背後より明るく、light と同じ割合だと線が面の色に近づいて消える。背後の色は場所で変わるので1つの値ではそろえきれず、一番見えにくい Dialog と Modal で light とそろえた。
- **`edge-t`・`edge-b`・`edge-l`・`edge-r`**(1辺)。記事のエディタの上段・操作の段・本文・記事情報の欄に使う。`fg` を light で 10%、dark で 9.5% 重ね、`canvas` の上で約 1.25:1 になる。
  - 外側に 1px ずらした `box-shadow` で描く。`shadow-*` とは一緒に使えず(`merge` は後に書いた方だけを残す)、1つの要素に引けるのは1辺で、後から当たった辺が前の辺を消す(`edge-t @sm:edge-b` と書ける)。
  - `box-shadow` は forced-colors で消えるので、そのときだけ同じ辺を `border` で描く。ある幅から先で線を消すときは `@sm:edge-none` を書く。`shadow-none` だけでは、forced-colors の線が残る。
  - 後に描く隣の領域に隠れるときは、`z-sticky` を付ける。
- `edge-outer` は `outline` で描く。focus の ring も `outline` なので、同じ要素で両方は見えない。ring が出ている間だけ縁が消えてよい要素(画像ビューアの情報パネル)には、そのまま付ける。両方を見せたい要素では、縁を `::after` に付ける(ナビの行の `after:edge-outer`)。
- **`Separator`** は、並べた2つのものの間だけに置く(ユーザーが決めた)。領域の縁には使わない。縦の線は `div` なので、ボタンの中のように `span` しか置けない場所では、`span` に `border-s` を付ける。上下の間は横の線(`hr`)、左右の間は `orientation="vertical"` の縦の線にする。隣の入力欄などと間隔をそろえられるよう、線の前後の余白は親の `VStack` などで決める。縦の線の長さは、置く場所ごとに違うので、`Separator` は決めず、置く場所が className で渡す。
- `Modal` の見出しと下端の帯は背景のぼかしで本文との重なりを示し、境目を強めるための線は引かない。中身の上に浮かべる帯や段の背景は、面の色を 80% にした塗りとぼかしの `surface-translucent` で描く。`Modal` の帯のほかに、管理画面で本文の上に浮かべる段でも使うので、部品の名前を付けない。画像に重ねる案内にも、Dialog と同じ面と縁を使う。
- **子の上に重ねる縁**。画像のように色を持つ子を入れた箱の内側に線を引くときは、`::after` を `inset-0` で重ねる。箱に `outline` と負の offset を付ける書き方は、子が `position` か `transform` を持つと子に隠れる。inset の `box-shadow` は、子にも、`<img>` 自身の画像にも隠れる。`<img>` 自身に線を付けるときは、`outline` と負の offset で画像の上に出せる(どれも Chromium で描いて確かめた)。
- **破線の枠**。破線の Button は選択・ドロップできる範囲、EmptyState・ErrorState と、画像を出せない欄やタイルの破線は、中身が置かれる範囲を示す。中身の無い場所には、面を塗らず、破線の枠だけを引く(ユーザーが決めた)。面を塗ると、中身があるように見える。並べ直せる一覧の行は、つかんでいる間だけ枠を `line-strong` の破線にする。
- **Notice と枠付きの Badge**。薄い塗りと同じ色相の線を `border` で引く。無地の面にだけ置き、画像やほかのコンテンツの上に重ねない(ユーザーが決めた)。
- **線が図形や状態を表す場合**。ページモジュールの枝線は項目の親子関係、Spinner の円弧は処理中を表す。画像に使う `drop-target` の青い輪郭は、ファイルを重ねている間だけ、落とすと公開される領域の内側を囲む。強制配色ではシステムの選択色を使う。フォーカスの輪郭には `focus-ring` を使う。forced-colors でも必要な状態が識別できるかを確かめる。ScrollView のつまみは背景色で識別できなくなる forced-colors のときだけ、つまみの辺に線を描く。
- **画像の選択マーク**。選択済みの緑の円には、白い 2px の輪郭を付ける。白い画像では緑の面、緑の画像では白い輪郭で選択状態を識別できる。forced-colors ではシステム色の outline で円を示す。
- lint は、書き間違えると見た目が崩れる次の4つだけを止める。部品ごとに書ける線を許可する一覧は持たない。`border` の既定が正しいので、一覧は正しい線まで止め、部品を足すたびに書き足すことになる。
  - `fg` と `line` の色を `outline` に手書きすること(色の見本を除く)。
  - 画像ビューア(`features/images/ui/viewer/`)で `border`・`divide` を書くこと。線の隣に必ず画像が来る。
  - `Overlay` の直下に `Separator` を置くこと。
  - `line-strong` を `primitives/` の外で書くこと。
- 画像ビューアのほかで、画像の隣に `border` を引く間違いは lint で止まらない。隣に何が来るかは class から分からないので、置いた Story とレビューで確かめる。

## light と dark

- 役割の色は、`light-dark()` で、light と dark にパレットのどの段を使うかを1つの定義に持つ。`dark:` の variant は使わない。1つの定義なら、light だけ直して dark を直し忘れることがない。
- 利用者が配色を選んだら、html の `data-theme` で `color-scheme` を固定する。選んでいなければ OS に従う。
- 部分だけを dark(light)にするときは `scheme-dark`(`scheme-light`)を使う。画面の配色に対して部分だけを逆にするときは `scheme-inverse` を使う。html に `data-theme` があればその配色を、無ければ OS の配色を反転する。`color-scheme` を変えるだけでは、`:root` から継いだ文字の色が評価し直されないので、文字の色も入れ直す。
- Vite の `build.cssTarget` は、管理画面が対応するブラウザ(`apps/admin/DECISIONS.md`)に合わせて `esnext` にする。`build.target` と `build.cssTarget` の両方を書かずに Vite の既定(`baseline-widely-available` の古いブラウザ)に任せると、圧縮のときに Lightning CSS が `light-dark()` を `--lightningcss-light`・`--lightningcss-dark` の変数に書き換え、`scheme-dark` で部分だけを dark にすると効かなくなる。本番のビルドの出力に `--lightningcss-` が無いことを、テスト(`apps/admin/__tests__/vite-config.test.ts`)で確かめる。

## 文字

- 文字の大きさ(`--text-*`)と行間(`--leading-*`)を、同じ名前・同じ値の目盛りにする(`xs` 12・`sm` 14・`base` 16・`lg` 18・`xl` 20・`2xl` 24・`3xl` 28・`4xl` 32・`5xl` 36)。必ず `text-sm/xl`(14px の文字に 20px の行間)のように組で書く。大きさと行間を別々の目盛りにすると、組み合わせを毎回選ぶことになる。
- 本文・見出し・補足といった文字の役割は、CSS の変数にしない。`Text`・`Heading` の部品が、役割ごとに目盛りの組と太さを選んで守る。
- 太さは 400・600・700(`font-normal`・`font-semibold`・`font-bold`)だけ(ユーザーが決めた)。
- 年や日付のように、数字を大きく出す所は、数字の字体(Manrope。`typography` の `numeric`)で組む(数字の字体を入れることは、ユーザーが決めた)。和文の字体の数字は、本文と同じ形で、大きさを変えても見出しと日付の区別が付きにくく、桁の間も広く見えた。Manrope は、数字が締まっていて、幾何学的な形がロゴの字体とも合う。variable font を `@fontsource-variable/manrope` で同じ origin から配る。数字の字体に無い文字(「年」「月」)は、言語ごとの字体で出る。
- 和文を主役に組む。`:lang()` で言語ごとに字体を切り替え、本文を出す要素には本文の言語の `lang` を付ける。`lang` の付いた要素では、字体を一度既定に戻してから言語ごとに上書きする。規則の無い言語(`ko` や繁体字など)が、親の和文の字体を継がないようにするため。
- 禁則(`line-break: strict`)・和文と欧文の間の空き(`text-autospace`)・日本語の文節での改行(`word-break: auto-phrase`)は CSS に任せる。等幅の要素(`code`・`kbd`・`samp`・`pre`)では、空きを入れると桁がずれるので `text-autospace` を切る。日本語では、行頭の始め括弧(「 など)の前の空きを詰める(`text-spacing-trim: trim-start`)。`lang` の付いた要素では既定に戻してから言語ごとに当て(字体と同じ)、等幅の要素では詰めない(桁がずれる)。等幅の要素の指定は、`:lang(ja)` より詳細度を上げる(`:is(code, kbd, samp, pre):lang(ja)`)。要素の名前だけで書くと、`:lang(ja)` の `trim-start` に負けた(Copilot のレビューで見つかった)。既定では行頭の「が全角の幅のままで、「で始まる見出しが、本文より半角ぶん右に寄って見えた(Storybook の Dialog で見つけた)。

## 状態

- hover は、その要素の文字の色(`currentColor`)を薄く重ねる utility(`state-hover`)で表す。塗りのボタンでも、透明な行でも、どの面の上でも同じに働く。`background-image` を使うので、`bg-linear-*` と一緒には使えない。
- pressed は `state-pressed` で、要素の大きさを保ったまま `translate` で 1px 下に沈める。押している間に色を変えると、ナビのリンクを click してから画面が移るまでに色が何度も変わってちらついたので、色は変えない。scale も使わない(どちらもユーザーが決めた)。部品は `transition` で、色と位置を、押したときも離したときも、既定の長さ(120ms)と曲線(`--ease-standard` と同じ値)で動かす。数値の入力欄の増減のボタンは、入力欄の枠の一部なので沈めない(沈めると、枠からずれた)。
- Toast の閉じるボタンのように色の付いた面の上に載る操作は、`focus-ring-current` で文字の色(`currentColor`)の focus の ring を描く。赤い面の上では、`focus` の色が見えにくいため。
- focus の ring は、focus がそこへ移ったと分かるよう、要素の内側から決まった位置まで 200ms で広げる(ユーザーが決めた)。どの ring も同じ動きにする。外側から縮めると、scroll する領域の端で、動いている間の ring が欠ける。
- 状態の variant(`is-hovered`・`is-selected`・`is-disabled` など)は、部品のライブラリが付ける属性に名前を付けたもの。`theme.css` に、勝たせたい順に並べ、無効を最後に置く。生の `data-*:` の variant は名前の順に並ぶので、`data-disabled:` が一番弱くなる。値を持つ属性(並べ替えの向き・placement・orientation など)は variant にせず、部品の render props から渡す。公開サイトでは、そちらの部品のライブラリの属性に合わせて、同じ名前で定義し直す。
- `is-current` は `aria-current` も見るので、`:where()` で包んで、ほかの variant と詳細度をそろえる。包まないと `is-disabled` に勝つ。
- reduced motion では、base で transition を一律に止める。animation は見せ方が部品ごとに違うので、部品が使う class で決める。spinner は `motion-reduce:` で `animate-pulse` に替える。`animation.css` で Dialog の scale を `1` に固定し、引き出したナビと画面が浮かび上がる動きは opacity だけを変え、focus の ring は動かさずに出し、遷移の帯は流さずに、画面の左端に止めて出す(全幅にすると、light では同じ色のナビの上で見えない)。
- forced-colors では、役割の変数をシステムの色(`Highlight` など)に差し替える。塗りの `danger-strong` と、その上の文字は、`primary` と `on-primary` と同じく `Highlight` と `HighlightText` にする。`accent` も、選んでいるものを見分けられるよう `Highlight` にする。

## 部品の層

| 置く所                             | 中身                                                                                                      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `tv.ts`                            | デザインシステムの class の組を設定した `tv` と `merge`                                                   |
| `merge.ts`                         | 配列対応の `ClassName` 型と `merge`                                                                       |
| `typography/`                      | 文字の役割(`styles.ts`)と文字の部品(`Text`・`Heading`)                                                    |
| `primitives/`                      | ボタン・リンク・入力欄・`Notice` など、いちばん小さな部品。React Aria Components を使えるのはここだけ     |
| `layout/`                          | 並べ方(`VStack`・`HStack`・`ZStack`・`Grid`・`Overlay`・`Center`)と、枠の線を中身に重ねる箱(`InsetFrame`) |
| `patterns/`                        | 状態読み上げなど、アプリをまたいで共通の仕組み(`Announcement`・`LoadingStatus`)と、前後の違い(`diff/`)    |
| 管理画面の `features/<名前>/ui/`   | 1つの画面だけの部品(`ui/` と同じ決まり)                                                                   |
| 管理画面の `components/<名前>/ui/` | 複数の feature が使う、管理画面に固有の部品の見た目(`ui/` と同じ決まり)                                   |
| `specimens/`                       | 色と文字の見本。Storybook で見る                                                                          |

- import の向きは、patterns → primitives・layout。layout は primitives と patterns を、primitives は patterns を import しない(lint で止まる)。layout は並べ方と文字だけを持つ層で、操作を持たない。
- `layout/`・`patterns/` と、`primitives/` のボタン(`button/`)・入力欄・図形・ナビ・overlay・並べ直せる一覧(`collections/`)の各フォルダには、フォルダの外から使う部品・hook・型を `index.ts` にまとめる。たとえば、画面では `@analemma/ui/layout` から `VStack` と `HStack` を一度に import できる。各フォルダで部品の実装に使うもの(余白の型、入力欄の枠、`ToastContext` など)は入口に含めない。`primitives/` 直下と `ui/` には、フォルダごとの責務が分かる import を保つため、まとめた入口を置かない。
- React Aria Components(`react-aria`・`@internationalized/date` と、型だけの import も)を import できるのは `primitives/` だけ。primitives は、React Aria Components の props の型を extends せず、自分の props の型を持つ。画面のコードに、ライブラリの props(`className` の関数や、`data-*` の render props など)を見せない。ライブラリを替えるときに直すのは primitives だけになる。
- primitives の props の名前と値は、部品自身の構造と振る舞いを表す。呼び出し元の名前や用途を持ち込むと、同じ配置でも使う場所が増えるたびに variant が増える。
- UI の外部ライブラリは、`ui/` の部品で包む。lucide-react を import できるのは `Icon` の部品(`primitives/graphics/icon.tsx`)だけで、ほかは `Icon` に名前を渡す(ユーザーが決めた)。
- `tailwind-variants` は `tv.ts` だけが import し、ほかは `tv.ts` の `tv` と `merge` を使う(lint で止まる)。管理画面でも `tv` は止めない(ユーザーが決めた)。管理画面に `tv` が広まったのは、部品が `className` を受けず、長い class を `tv` に移すよう案内していたうえに、`tv` で書いた実装が真似られたため。部品が `className` を受け、案内を `merge` に替え、構造ごとの class を表にまとめる書き方を移行で無くせば、真似る元が無くなる。既定の入口の `tv` は theme.css の名前を知らず、`z-sticky z-overlay` のような theme.css の名前の組を merge できずに両方残す(後から渡した class で上書きできない)。
- merge の設定には、`theme.css` と `animation.css` の名前を入れる。名前ごとに「同じ組の2つを渡すと後だけが残る」ことと、`@utility` ごとに組の相手を決めてあることを、CSS を読むテスト(`packages/ui/__tests__/tailwind-merge.test.ts`)で確かめる。名前が1つしかない組(`backdrop-blur-media`)は、Tailwind CSS の既定の class を相手にする。`tv` の variant を通しても merge が効くことを確かめる。`state-pressed` は `translate` の組に入れ、`state-hover` と一緒に渡しても両方残す。`state-disabled` は透明度と押せるかどうかを変えるだけなので、hover や pressed とは組にしない(組にすると、`state-hover state-disabled` で hover の見た目が消える)。
- 文字の役割と組:`body`(`text-sm/xl`・400)・`body-long`(`text-sm/2xl`・400。長い文)・`count`(`text-2xs/base`・400。チップに添える枚数)・`caption`(`text-xs/lg`・400)・`caption-bold`(`text-xs/lg`・700。選択中の並び順・ナビのまとまりの見出し)・`label`(`text-sm/xl`・600)・`section`(`text-base/2xl`・600)・`dialog`(`text-lg/2xl`・700)・`page`(`text-xl/3xl`・700)・`page-header`(`text-2xl/3xl`・700)・`display`(`text-3xl/5xl`・700)。`Text` と `Heading` は、文字の役割を `variant` で受ける(`role` にすると、ARIA の `role` と取り違える)。`Heading` は見出しのレベル(h1〜h3)から役割の既定を決め(レベル 1 は `page`、2 と 3 は `section`)、見た目とレベルを別々に選べる。
- `ui/` は、管理画面の業務と配線を知らない(ユーザーが決めた)。`ui/` の製品のコードが import できるのは、React(`react`・`react-dom`)と、`ui/` の中のモジュールと、上に挙げた場所ごとのライブラリ(React Aria Components・lucide-react・`tailwind-variants`)だけ(ユーザーが決めた。lint で止まる)。`ui/` の中のモジュールは、`@analemma/ui/` か `./` で書く(`../` は、`ui/` の外へ出るかを lint が見分けられないので使わない)。値は props で受ける。部品に業務の知識(アプリのライブラリの状態や型、API の形、決まった文面)を足すのは、`ui/` の外の層(`apps/admin/DECISIONS.md` の「業務の知識を足す層」)。画面の名前も持たない(CSS は、属性と変数の約束だけを持つ)。部品が出す文言(閉じるボタンの名前、送信中や読み込み中を伝える名前、「必須」など)も、`ui/` が訳から引かず、呼ぶ側が props で渡す(ユーザーが決めた)。Toast を閉じるボタンの名前は、`UiProvider` が受ける。文面を自分で持つ部品は、`ui/` に置かない(読み込めなかった欄の `ErrorState` は、`apps/admin/src/components/states/` にある)。
- `UiProvider`(`primitives/ui-provider.tsx`)は、React Aria Components に、言語(`I18nProvider`)と、行き先へ移る関数(`RouterProvider`)を渡す。言語と関数は props で受け、対応する言語の一覧も、router も知らない。Toast を閉じるボタンの名前(`toastCloseLabel`)と、外部から共有する任意のストア(`toastStore`)も props で受けて `ToastProvider` に渡す。今の言語と TanStack Router につなぐのは、アプリの側(`apps/admin/src/app/connected-ui-provider.tsx`)。部品が言語を要るのは、React Aria Components が、内蔵の文言(並べ直しの取っ手、Toast の region)と、日付や数の並びを、言語で決めるため。リンクの行き先(`href`)は、文字列で受ける。どんなパスがあるかは、アプリの知識なので、`ui/` の型に持ち込まない(React Aria Components に、アプリの route の型を登録しない)。route を知っている `routes/` が、行き先を型付きで作って渡す(`apps/admin/DECISIONS.md` の「業務の知識を足す層」)。React Aria Components は行き先を文字列で渡すので、アプリは `href` として TanStack Router に渡し、path を読ませる。

### 部品の決まり

- **スクロール領域**に操作できるバーを出すときは `ScrollView` を使う。スクロールはブラウザに任せ、バーの配置を `scrollbar`、余白を `inset` で選ぶ。余白は既定では付けない(`none`)。
  - `gutter`(既定)は内容の横か下にバーの場所を取る。OS の設定にかかわらずバーは内容に重ならず、内容が収まればバーの分の幅や高さも戻る。`inset="panel"` を指定すると、スクロール方向の両端で、内容の padding・スクロール領域の scroll-padding・レールの margin がパネルの余白にそろう。
  - `overlay` は縦のバーを領域の右端に重ねる。行の右に余白があれば、そこにバーを重ねる。行の幅が変わらず、区切りの線も短くならない。`inset="horizontal"` で領域の左右に padding を取り、右の padding にバーを収める。検索でバーが出入りしても、候補と上の入力欄の位置がずれない。
  - 横方向で `snap` を付けると、`SnapItem` で包んだ中身が1つずつ左端に止まる。`inset="panel"` のときは左の余白にそろう。末尾も同じ位置に止められるように、中身の後ろに領域の幅の余白を足す(`snap-rail-strip`)。
  - 内容が収まればバーを外す。つまみは領域にポインタが入ると表示し、離れてから5秒後に隠す。レールの線は描かず、つまみにポインタを重ねると色を濃くする。キーボードでバーに focus している間もつまみを表示する。端の操作にも focus が見えるよう、内容の中の focus ring は内側に描く(`scroll-focus-inset`)。画像のように、内側に描くと ring が見えない中身では、`focusRing="outside"` で外側に描き、ring が欠けない余白を中身の側に付ける。

- **塗りのボタン**:`border border-transparent` を付ける。forced-colors で、塗りが消えても線として残る。
- **ボタンの中身の上下**:4px 空ける(ユーザーが決めた)。高さの決まったボタンでは見た目が変わらず、文言が折り返して高さを超えたときに、文言とボタンの縁の間に残る。
- **先頭アイコン付きのボタン**:`md` と `sm` のボタンで文言の前に添えるアイコンは `Button` の `icon` で受けられる。`Icon` の SVG は 24×24 の枠の内側に余白を持つため、左右同じ padding だとアイコン側が広く見える。`md` は先頭アイコンを `-ms-1`、`sm` は `-ms-0.5` 寄せ、`gap-1.5` にして左右の見た目の余白をそろえる。ボタン本体の左右 padding は対称に保つので、送信中の spinner の中心もずれない。アイコンの大きさ・太さを個別に指定するボタンは `children` に `<Icon>` を置く。
- **押せない・送信中**:見た目(`state-disabled` など)だけでなく、React Aria Components の props(`isDisabled`・`isPending`)で動きを止める。CSS の `pointer-events` はキーボードの操作を止めない。送信中のボタンは、focus を残したまま押せなくし、spinner を、名前の付いた `ProgressBar` の中に出して、待っていることをスクリーンリーダーに伝える(spinner だけでは、スクリーンリーダーはボタンの名前しか読まない)。名前は、ボタン(`Button`・`NavButton`)が訳を引かず、呼ぶ側が `pendingLabel` で渡す(`isPending` と型で組にしてあり、渡し忘れは型検査で落ちる)。送信中も、ボタンの幅を変えない(ユーザーが決めた)。spinner を文言の横に足すと、幅が spinner と間の分(24px)だけ広がり、右寄せで並んだ隣のボタンが押し出される。文言とアイコンを1つの格子のセルに置き、送信中は `opacity-0` で隠して場所を残し、spinner を同じセルに重ねる。`invisible`(`visibility: hidden`)で隠すと、文言がボタンのアクセシブルな名前から外れ、送信中の名前が「処理中」だけになる(Chrome で確かめた)。spinner は `block` にし、`ProgressBar` の箱を spinner の大きさにして、セルの `place-items-center` で文言の中心にそろえる(`inline-block` では、行の高さの箱の中で baseline に載り、文字より 2〜3px 上にずれる)。React Aria Components は送信中のボタンを `type="button"` に変えるので、入力欄の Enter がフォームを送り直せる。`Form` にも `isPending` を渡し、送信中は送らない(管理画面の「送信中はボタンを無効にする」)。 面の無いボタン(`quiet`)だけは、送信中も文言を隠さない(ユーザーが決めた)。面が無いと、文言を消したときに spinner だけが宙に浮き、どのボタンを待っているのか分からない。先頭アイコンがあれば、その場所だけを spinner に替える。輪は先頭アイコンの枠より 2px 小さく、線は 1.5px にし(`Spinner` の `size`)、アイコンと同じ大きさと太さに見せる。先頭アイコンが無ければ、文言をゆっくり明滅させる(`animate-pulse`)。どちらも幅は変わらない。アイコンだけの `quiet` は、消える文言が無いので、面のあるボタンと同じくアイコンの場所に spinner を出す。 画像の前後へのリンクは、待機中だけ行き先を外し、同じ a 要素に focus を残して無効状態を伝える。React Aria の Link は無効にすると span に変わるため、ここは HTML の a を使う。 画像の切り替え中は3つの操作を fieldset で止め、ボタンの位置と色を保つ。
- **長い語の折り返し**:`Text`・`Heading`・Dialog の見出しは `wrap-anywhere`(`overflow-wrap: anywhere`)にする。 1行に収めたい場所(ファイル名とバッジを並べる行など)では、`Text` の `truncate` で折り返さずに省略し、`HStack` の `wrap={false}` で並びも折り返さない。パスキーの名前のような利用者が付けた文字列は、空白の無い長い英数字でもよいので、語の途中でも折り返し、狭い画面や拡大で横にはみ出さないようにする(flex の中でも、min-content の幅が縮む)。happy-dom は配置を計算しないので、テストでは確かめない。
- **読み上げにだけ渡す中身**(`VisuallyHidden`):画面に出さない名前や補足は `VisuallyHidden` で包み、管理画面では `sr-only` を書かない(lint で止まる)。変わるたびに伝える知らせは `Announcement` を使う。隠し方を1つの部品に集めると、読み上げのための中身と、幅に応じた表示の切り替えを書き方で見分けられる。
- **バッジは縮まない**(`Badge` の `shrink-0`):横に並べた中で、状態を示す短い文言を1文字ずつ折り返させない。縮むかどうかは、置く画面でなくバッジの性質で決まるので、呼ぶ側に任せない。
- **ボタンのサイズ**:`Button` は `sm` と `md` の2種だけを持ち、viewport の幅に依存するサイズ切替を持たない。画像ビューアのヘッダーで狭い画面だけ1段小さくする振る舞いは、管理画面側の `ViewerActionButton` で `Button` を包んで持つ。ほかの文言のあるボタンは、折り返した文言の高さまで伸ばす。小さい画面で文字を拡大したときも、押せる範囲に名前が収まる。
- **一覧の行の名前と補足**:名前(`label`)と補足(`caption`)の間は 4px にする(ユーザーが決めた)。トークン・ページモジュール・パスキー・進み具合の一覧の行と、アップロードの知らせ、行をなぞる読み込み中の骨組みでそろえる。
- **面の内側のボタンの角**:角の丸い面(ページモジュールの要素の帯など)の内側に、間を空けて置くボタンは、角の丸みを `rounded="xs"`(4px)にする。帯の丸み(8px)から間(4px)を引いた丸みにして、外と内の角の曲がり方を連続させる(ユーザーが見つけた)。
- **ボタンのアクセシブルな名前**:並んだ要素ごとの「上へ」「削除」のように、文言だけでは何に対する操作か分からないボタンには、`aria-label` で対象を含めたアクセシブルな名前を付ける(「リンク 2 を上へ」)。名前には見える文言を含め、音声入力で見える文言を言って押せるようにする。文言に対象を書き込むと、同じ対象の名前がボタンごとに並び、見た目が重くなる。文言の代わりにアイコンだけを出すボタン(`children` を渡さず `icon` だけを指定するとき)は、名前が無くなるので `aria-label` を型で必須にし、正方形(`aspect-square`。高さは `size` のまま)にする。
- **縮められるボタン**(`Button` の `shrink`):横に並べた中で、ボタンを中身より狭く縮められるようにする(`min-w-0`)。ボタン自身は中身を省略しないので、省略する文の側に `truncate` を付ける。絞り込みの条件を並べたボタン(`FilterPopover`)が、条件が多いときも狭い画面の幅に収まるようにするため。tone や size と組み合わせるので、縮めるかどうかは別の props にする(`rounded="full"` のタグのチップは、丸みと一緒に縮める)。
- **中身を包むリンク**(`Link` の `variant="block"`):画像と文字のように、まとまった中身を1つのリンクにする。focus の ring は中身の全体を角丸で囲み、押すと沈む。hover の見せ方は中身の側で決められるよう、`group` を付ける(画像の上に `scrim` を薄く重ねるなど)。
- **祖先の全体を押せるリンク**(`Link` の `variant="stretched"`):カードや行の題をリンクにし、リンクの `::after` を、位置の基準になる一番近い祖先(`relative` を付けた要素)いっぱいに広げて、カードや行のどこを押しても開けるようにする。`block` で中身の全体を包むと、リンクの名前に中身の文がすべて入り、カードの中のメニューのボタンもリンクの中に入ってしまう(リンクの中にボタンは置けない)。`stretched` では、リンクの名前は題だけになり、ほかの操作はリンクの外に置ける。広げる祖先には `relative isolate` を付けて、重なりをその中に閉じる。ほかの操作は、DOM でリンクより後ろに置いて `relative` を付け、広げた範囲の上に出す。z-index を持たない位置を持つ要素は文書の順に重なるので、リンクより前に置いた操作は、広げた範囲の下になって押せない。見た目でリンクより上に置く操作(カードの右上のメニューなど)も、DOM ではリンクの後ろに置き、grid の配置で位置を決める。Tab の順は、題のリンクから操作へ進む。focus の ring は題に描く。
- **リンク**:`Link` はアイコンなどの装飾を持たない純粋なリンク部品とする。文の中のリンク(`variant="inline"`)は、いつも下線を付ける(文字と同じ色で描くので、色だけではリンクと分からない)。呼び出し側で独自の見た目やアイコンを組む場合は、focus の ring だけを持つ `variant="none"` を使う。
- **入力欄**:ラベル・補足・誤りの知らせを、React Aria Components の slot で入力欄に結びつけ、補足と誤りを入力欄の説明として読み上げさせる。誤り(invalid)のときは、枠も focus の ring も `danger` にする(forced-colors では、ring をシステムの `Highlight` のままにする。`danger` で上書きすると、focus の前後で見分けられなくなる)。ring だけ `focus` の色のままだと、赤い枠の外に違う色の輪が重なって見えた(Storybook でユーザーが見つけた)。server が断った入力は、`Form` の `validationErrors` で入力欄ごとに出す。入力欄(`TextField`・`TextArea`・`NumberField`)は `primitives/form-fields/` にまとめ、ラベル・補足・誤りの知らせと、枠の見た目を共有する。
- **フォームのラベル・まとまり(`Label`・`Fieldset`・`Legend`)**:`Text` や `Heading` の `layout/` 層とは分け、入力欄との紐付け・一括無効化・誤り状態・ブラウザ既定の最小幅や折り返しを併せ持つ部品として `primitives/form-fields/` に置く。`Label` は React Aria Components の `Label` を包み、`TextField` などの内側では slot として働き、外側では `htmlFor` で任意の入力欄と結び付ける。`Fieldset` は `theme.css` の base(`fieldset { min-width: 0; }`)でブラウザ既定の最小幅を外し、`Legend` は `max-w-full wrap-anywhere` で親の幅を超えないようにする。
- **自動最小幅(`min-w-0`)の吸収**:CSS の Flexbox・Grid・`fieldset` が持つ `min-width: auto` の罠は、`*` や疑似要素に一律で `min-width: 0` を当てると横並びの固定要素が縮んだり 360px 時の折り返しが崩れたりするため、`fieldset` だけを `theme.css` の base で `min-width: 0` にし、レイアウト箱(`VStack`・`HStack`)と省略テキスト(`Text` の `truncate`)が `min-w-0` を内包する。横並びの中で縮める必要がある `Button`・`Link` は既定では縮めず、明示の `shrink` で `max-w-full min-w-0` を付ける。管理画面側では `min-w-0` を禁止し(lint で止める)、必要な幅の上限は `max-w-full` で表す。
- **開いたときの focus**(`TextField` の `autoFocus`):Dialog の中で最初に打つ欄にだけ渡す。React Aria Components の Dialog は、中の欄に focus があればそのまま残し、無ければ Dialog の枠に focus を置く。
- **入力例とガイド**。`TextField`・`TextArea` の `placeholder` には空欄に表示する入力例を渡す。文字数の上下限、使える文字や形式など、入力中も必要な案内は `description` に渡し、欄の下に残す。ラベルで足りる欄では省く。ガイドはできるだけ1行で読める長さにする。英語は簡潔に書き、文にはピリオドを付ける。中国語・日本語・韓国語のガイドは末尾に句点を付けない。入力ガイドの訳にはキーの用途を表す `<画面名>.guide.<入力欄の名前>` を使う。共通の文字数表示は `ui.guide.*` に置く。翻訳カタログでは、中国語・日本語・韓国語のガイドの末尾を検査する。Story のテストでは、実際に描画した言語のガイドに同じ判定を適用する。狭い画面では折り返して条件を最後まで見せる。
- **「必須」と「任意」のラベル**:入力が要る欄のラベルには、文字の「必須」のラベルを添える(ユーザーが決めた。「必須」と「任意」のどちらも、`NecessityBadge` が描く)。`*` だけでは、意味を知らない人に伝わらない。見た目は、`Badge` の `danger` の `soft`(薄い赤の面に赤い文字。線は見せない)にする(ユーザーが決めた)。大きさは `caption` の文字に透明の線を足して 20px の高さになり、ラベルの1行の高さ(`label` の 20px)と同じなので、どちらも上にそろえれば中心がそろう。ラベルが長いと文字だけが折り返し、「必須」や「任意」は1行目の右に残る(文字に `min-w-0` と `wrap-anywhere` を付ける)。読み上げは入力欄の `required`(`aria-required`)が「必須」を伝えるので、「必須」の文字は `aria-hidden` で読み上げから外し、入力欄の名前にも含めない。含めると「名前 必須、必須」と重ねて読まれる。入力が任意の欄には、同じ大きさの「任意」のラベルを添える(ユーザーが決めた)。「必須」だけだと、何も付いていない欄が任意なのか、付け忘れなのかを見分けられない。色は、目立たせない灰色(`Badge` の `neutral` の `soft`)。読み上げからは「必須」と同じく外す(必須でないことは、`required` が無いことで伝わる)。入力欄が `required` を持たない欄(ページモジュールの画像の項目のような、`fieldset` で組んだ欄)は、「必須」を読み上げに含める(`NecessityBadge` の `isSpoken`)。「任意」は、どの欄でも読み上げない。Checkbox には付けない(チェックを入れるかどうかは、もともと選ぶもの)。ラベル付きの入力欄は、「必須」の文言を `requiredLabel` で、「任意」の文言を `optionalLabel` で受け、`requiredLabel` が渡されたときに入力を必須にする(必須の状態と、ラベルの文言を、別々に渡して食い違わせない)。文言は、`ui/` が訳を引かず、呼ぶ側が渡す。Select の placeholder と「選択なし」、日付が未完のときの知らせ、数値の増減のボタンの名前も、props で受ける。
- **「変更あり」のラベルと枠**:保存した値から変えた欄には、`changedLabel` を渡すと、ラベルに緑の `Badge` を添え、入力欄の枠を緑にする(ユーザーが決めた)。枠の緑は utility の `border-changed` で引く。色の役割は増やさず、パレットの緑を `color-mix()` で混ぜて作る(ユーザーが決めた)。light は green-800 と green-400 を 7:3 で混ぜ、dark は green-400 を 60% の不透明度にし、地とのコントラストは約 4.5:1 と約 4.2:1 になる。light も不透明度で薄めると、変えていない欄の灰色の枠と見分けが付かない。誤りのある欄では、誤りの赤い枠を優先する。Checkbox と画像のように枠の無い欄は、ラベルだけにする。変えたことは、欄の外枠が `data-changed` で持ち、ほかの状態と同じ `is-*:` の variant で枠に当てる。ラベルの中のバッジから探すと、ラベルの組み方が1段変わっただけで外れる。
- **前後の違いの色(`diff-*`)**:消した行と足した行の面・文字・違う文字の面・「−」と「+」の色は、`success` と `danger` を薄めて作らず、light と dark で別々に決めて utility にする(ユーザーが決めた)。薄めた色では、light で薄すぎ、dark で文字が沈む。色の名前にせず utility にして、面と文字の組をばらして使えないようにする。
- **前後の違い(`patterns/diff/`)**:管理画面のページモジュールで使い始め、記事の違いを見せるときにも使うので、色と合わせて ui に置く(ユーザーが決めた)。npm の `diff` は、`patterns/diff/logic/` の中でだけ import する。
  - 行で比べてから、対になる行の中を文字で比べる。変えた行と、その前後の1行だけを出し、間は「⋯」にする。違う文字には濃い色を敷く(どれもユーザーが決めた)。長い文章の1か所を直したときも、直した所だけが目に入る。
  - 自分で書いた最長共通部分列は、長い文章で時間とメモリを使い、`diff` の Myers の方法は、違いが少ないほど速い。どちらの比べ方にも編集の回数の上限を付け、超えたら全体を置き換えたとみなす。1万行の書き直しで画面を止めないため。
  - 文字は `Intl.Segmenter` の書記素で数える。組み合わせた絵文字を途中で分けない。
  - 共通の文字が35%より少ない行は、色を敷かずに行ごと出す。偶然同じだった文字だけが抜けて、かえって読みにくい。変えた所に挟まれた1文字も、同じ理由で続けて色を敷く。
  - 空だった値と空にした値には、呼ぶ側が渡す文言(「未入力」など)を出し、文章の中の空の行と区別する。
- **欄を見せる(`showField`)**:欄をスクロールして見せ、最初に操作できる要素へ focus を移す。どの欄を見せるかは呼ぶ側が選び、見せ方だけをそろえる。フォームの送信の誤り(`focusFirstInvalidField`)は、最初の誤りの欄を、見える所まで動かす。名前を押して欄へ移るときは、画面の真ん中に滑らかに動かす。見出しのあるまとまりは、画面より長いことがあるので、見出しを真ん中に見せる。
- **送信の検証で止めたときの focus**(`focusFirstInvalidField`):範囲の中で、React Aria Components が `data-invalid` を付けた最初の欄の外枠を見える位置まで scroll し、欄の中の Tab で届く要素に focus を移す。React Aria Components の部品でないまとまり(ページモジュールの group など)も、外枠に `data-invalid` を付ければ対象になる。外枠が `tabindex` を持つときは、外枠そのものに focus を移し、まとまりの見出しと誤りを読ませる。保存の失敗を知らせる上部の Toast で見出しが隠れないよう、まとまりの見出しを画面の中央に表示する。使い方とつなぎは `apps/admin/src/components/forms/DECISIONS.md` の「送信の検証で止めたときの focus」にある。
- **入力とフィールドの層**:フォームの部品は、入力(`TextInput`・`TextAreaInput`・`NumberInput`・`DateInput`・`SelectInput`・`CheckboxInput`)と、フィールド(`TextField`・`TextArea`・`NumberField`・`DateField`・`DateTimeField`・`Select`・`Checkbox`)に分ける(ユーザーが決めた)。入力は操作と見た目だけを持つ。フィールドは、入力を中に置いて、見出しになるラベル・補足・誤りの知らせを結び付ける。
  - Checkbox の箱に添えるテキストは、見出しのラベルではなく入力の一部とする(ユーザーが決めた)。テキストの無い Checkbox は、何を選ぶのか分からない。テキストが見出しも兼ねるので、`Checkbox` は見出しのラベルを持たず、補足と誤りの知らせだけを足す。
  - `DateField`・`DateTimeField`・`NumberField` は、`uncommittedRef` で「確定前の入力があるか」を尋ねられるようにする(`UncommittedInputHandle`)。日付の一部だけの入力や、数になる前の入力は `value` に出ないので、フォームの側からは分からない。変わるたびに知らせず、尋ねられたときに答える。読むのは保存や離脱の確かめのときだけのため。
  - 入力を単独で使うための部品を、別に作らない。React Aria Components は、値・検証・ラベルの関連付けを入力の外側の root(`CheckboxField`・`Select`・`DateField`・`NumberField`)に持たせる。単独用の部品は root を抱えるので、フィールドの中に置けず、フィールドと同じ組み合わせがもう1つできる。ラベルを描かない所では、`CheckboxList` のように root と入力を組む。
- **1行のテキストの入力欄(`TextInput` と `TextField`)**:`TextInput` は入力操作と枠を持ち、`TextField` がラベル・補足・誤りの知らせを結び付ける。フォームの状態を持つ部品とのつなぎは `apps/admin/src/components/forms/DECISIONS.md` にある。React Aria Components の `isInvalid` に `false` を渡すと、必須の検証や `Form` の誤りの知らせを上書きする。未指定の `value` や `isInvalid` を React Aria Components に渡さないため、入力欄の部品は、指定された props だけを持つオブジェクトを作って spread する。
- **長いテキストの入力欄(`TextArea`)**:初めから4行分の高さを取り、縦に resize できるようにする。入力欄の幅をそろえたまま、利用者が長い文を見渡せるようにする。
- **数値の入力欄(`NumberField`)**:表示は React Aria Components が言語に合わせて整え、`FormData` には桁区切りの無い値を入れる。表示にも桁区切りを入れない。入れると、年のような数が「2,014」と出る。金額のように桁区切りが要る欄を作るときに、その欄で入れるかを決める(ユーザーが決めた)。数値の項目の値には小数の桁数に上限が無いため、入力欄を出るときに Intl の既定で小数が丸まらないよう、有効数字を17桁まで使う。増減はボタンと上下の矢印キーで行い、フォームを scroll するときに値が変わらないよう、ホイールでの増減は切る。入力欄と増減ボタンを1つの枠に収め、どこに focus があっても枠全体で示す。増減ボタンの仕切りの線は、枠の色を受け継ぐ。変えたときの緑も誤りの赤も、枠と一緒に変わる(ユーザーが決めた)。増減ボタンの名前は、呼ぶ側から受け取る。フォームの層(`apps/admin/src/components/forms`)は、管理画面の訳から、どの入力欄の値を増やすか、減らすかを自然な語順で伝える名前を作って渡す。
- **Checkbox**。保存時に反映する真偽値に使う。チェックのマークは、16px の箱に合わせて `viewBox` を 16×16 にした SVG の線(太さ 1.75px)で描き、箱の中心にそろえる。`Icon` の `check`(lucide-react。`viewBox` は 24×24)を箱の大きさに縮めると、線が 1.2px ほどに細くなり、腕が箱の縁の近くまで伸びて、ラベルの太さと釣り合わなかった(ユーザーが見つけた)。テキストを CheckboxButton の中に置き、テキストを押してもチェックを切り替えられるようにする。単独のフォームでは HTML と同じくチェックした値だけを送る。種類の定義の真偽値は `false` も有効な値なので、チェックの必須とは分ける。
- **Select**。選択肢のラベルと値を分け、選択中の行にチェックを付ける。任意の Select には「選択なし」を置き、選んだ後も空に戻せるようにする。選択肢の一覧(`overlays/popover/list-box-popover.tsx`)は、ボタンと同じ幅や文言の幅で開き、画面に収まる高さで scroll させる。独自のトリガーで Select を組むための土台として `SelectRoot` と `SelectValue` を公開し、`SelectRoot` の `containPortal` で Popover を Select 要素の内側へ描く指定(`UNSAFE_PortalProvider`)も `packages/ui` 内に閉じ込める。エラーは React Aria Components の slot でボタンに説明として結び付け、ボタンの枠と focus ring にも同じ状態を反映する。
- **選択肢の一覧(`CheckboxList`・`RadioList`)**:Popover の中で、絞り込みの状態やタグの一致条件のように、選ぶとその場で当たる値を、すべて見せたまま行で選ばせる。`CheckboxList` はいくつでも、`RadioList` は1つを選ぶ。行には、ラベルと、件数のような補足(`detail`)を並べ、補足も選択肢の名前に含めて読ませる(「公開 12」)。保存するときに反映する1つの真偽値の `Checkbox` と、ボタンから開いた一覧で1つを選ぶ `Select` とは分ける。Popover の中で `Select` を使うと、一覧の上にもう1つ一覧が開き、選び直すたびに開き直させる。`CheckboxList` の行は、`Checkbox` と同じ `CheckboxInput` に、行の余白と hover の面を足して描く。`RadioList` の円は、チェックボックスの箱と見た目の設定を共有する(`choice-mark-style.ts`)。
- **`Pressable`・`Spinner`・`Link`**:独自の面や余白を持つ操作を `packages/ui` の外から React Aria Components の境界を壊さずに組めるよう、`primitives/button/` から見た目を持たない論理上のボタン `Pressable`(既定で focus ring のみ持つ)を公開し、`Button` 自身も `Pressable` の上に組んで `AriaButton` の橋渡しを 1 か所にまとめる。あわせて `Link` に `aria-current` と `onPress` を備える。`Spinner` は既定では装飾用(`aria-hidden`)とし、`label` を渡したときだけ React Aria Components の `ProgressBar` として読み上げる。
- **画面の言語と違う言語の文**:選択肢のラベルを画面の言語と違う言語で書くとき(言語の名前など)は、選択肢に `lang` を付け、字体と読み上げにその言語を使う。付けないと、日本語の画面で「简体中文」が和文の字体になる。
- **日付の入力欄(DateField)**。年・月・日を入力する順と読み上げは React Aria Components が言語に合わせる。日付は時刻やタイムゾーンを含まない `YYYY-MM-DD` で渡す。日付の一部だけが入力された状態で欄を出たら、React Aria Components が公開する segment の状態からエラーを出す。直すまでブラウザの検証で送信を止め、欄に見えていない前の日付が保存されるのを防ぐ。日付だけを扱う欄でも、時刻の表し方(`hourCycle`)を 24 に固定する。React Aria Components は、言語ごとに 12時間制と24時間制を選び、それが変わると入力途中の値を作り直すので、年だけ入れた後にナビで言語を替えると、入れた年が消えた。
- **日時の入力欄(DateTimeField)**。時刻まで持つ値の欄。日付の欄とは値の形が違う(日付は時差の無い `YYYY-MM-DD`、日時は時差付きの ISO 8601)ので、部品を分ける。値は時差付きの ISO 8601 で受け、ブラウザの時間帯に直して年・月・日・時・分を出し、変わったら UTC の ISO 8601 で返す。時間帯の変換は `@internationalized/date` に任せ、自前で書かない。時間帯は欄に出さない。空の欄に打ち始めても時間帯の付いた日時になるよう、今日の0時を仮の値にする。欄に出さない秒とミリ秒は、年・月・日・時・分を変えても残す。欄に見えない値を、知らないうちに書き換えないため。空の欄から入れた日時は0秒になる。一部だけ入れた状態の扱いと `hourCycle` は、日付の欄と同じにする。
- **`Notice`**:誤り(`danger`)は `alert` にしてすぐに読み上げ、ほかは割り込まない `status` にする。`Notice` は、その場に残す知らせ(もう無いページ、セッションを確かめられなかった画面など)に使い、操作の結果は、成功も server の応答で分かる失敗も Toast で知らせる。どちらで知らせるかは、`apps/admin/DECISIONS.md` の「知らせの出し分け」にある。
- **`Notice` のアイコン**:`icon` を渡すと、1行目の先頭にアイコンを置く。アイコンは、本文の1行の高さ(20px)の枠の中央に置き、1行目の文字と縦の中心をそろえる。使う側が `HStack` で並べると、アイコン(16px)が行の上端に寄って、文字と中心がずれた(ユーザーが見つけた)。2行目からは、文字の左端をそろえる。
- **`Dialog` と `Modal` を分ける**(ユーザーが決めた):確認や短い入力には `Dialog`(`primitives/overlays/dialog/`)、画像の追加や画像の選択のような、ひとまとまりの作業には `Modal`(`primitives/overlays/modal/`)を使う。1つの部品の variant で両方を賄うと、見出し・本文・フッターの余白が、渡した props の組み合わせで決まり、フッターに何も置かない状態で下の余白が左右とずれた。自由なレイアウトの Dialog を外から組むための最小部品として `DialogFrame` と `DialogTitle` を公開し、標準の `Dialog` もその上に載せる。`DialogFrame` は汎用サイズの目盛り(`xs`=`max-w-xs`・`md`=`max-w-md`)で最大幅だけを提供し、内側の余白や位置の基準は呼び出し側が持つ。backdrop とパネルの面は `OverlayFrame`(`overlay-frame.tsx`)で描く。
- **`Modal`**:見出しと下端の帯の間で本文をスクロールする。見出しは半透明の面で背後の本文をぼかし、右に閉じるボタンを置く。閉じるボタンは、見出しの1行と同じ高さにして上端をそろえる(ユーザーが決めた)。中央にそろえると、見出しが折り返したときに行の間へ落ちる。スクロールして見出しの1行が縮んでも、ボタンの大きさは変えず、1行目と中央をそろえる(ユーザーが決めた)。本文は上下の padding を持たず(ユーザーが決めた)、本文との間隔は見出しと下端の帯が持つ。本文の要素の都合(見出しの面に focus ring が隠れるなど)は、見出しで避けず、その要素か本文の側で避ける(ユーザーが決めた)。本文の余白や並べ方は `contentClassName` で、スクロール領域は `className` で変えられる。下端の帯は、置く内容が無くても必ず描き、本文の下に 24px を空ける(内容が無い帯は landmark にしない)。帯そのものは透明で、`start` と `end` はそれぞれ補足文・リンク・操作など任意の内容を受ける。左右どちらでも、`ModalActions` で包んだ操作のまとまりだけ背景をぼかす。空いた場所では本文が見え、操作やスクロールも届く。透明度を下げる設定ではぼかす面を不透明にする。見出しと帯の高さは scroll-padding に反映し、focus を移した入力欄が帯の下に隠れるのを防ぐ。スクロール領域は `overflow-anchor: none` にする。スクロールに合わせて見出しが縮むと、ブラウザの scroll anchoring が位置を引き戻し、スクロールが細かく揺れるため。本文の両端は `ModalSection` で見出しとそろえる。閉じる動きが終わって画面から消えたことは、`onClosed` で知らせる。閉じるときの focus の戻りを待ってから、次の処理に進む画面で使う。幅は汎用サイズ目盛りの `size`(`xl`=`max-w-xl`・`2xl`=`max-w-2xl`)で選び、画像などを広く一覧する場合は `size="2xl"` を使う。
- 本文のフォームと、`Modal` の下端の帯の送信ボタンは、フォームの `id` とボタンの `form` で関連付ける。入力の検証と送信に通常のフォームと同じ経路を使える。表示領域が低いときはヘッダーとフッターも本文と一緒にスクロールし、拡大表示で入力欄が隠れるのを防ぐ。
- **`Dialog`**(`primitives/overlays/dialog/dialog.tsx`):地の上に重ねる半透明の線と `shadow-overlay` を付け、地を `bg-scrim/40` の backdrop で覆う。dark では scrim がほとんど効かないので、半透明の線で地と分ける。送信中は、Escape と backdrop の押下で閉じない(送った操作の結果を見せるため)。`isDismissable` を `false` にすると、backdrop の押下では閉じず、Escape と閉じるボタンでだけ閉じる。一度だけ見せる token のように、押し損ねで閉じると取り戻せない中身に使う。backdrop の高さは、React Aria Components が渡す見えている高さ(`--visual-viewport-height`。スマートフォンのキーボードを除いた高さ)にし、中身は backdrop の中に収めて縦に scroll させる(低い画面や拡大で、ボタンに届かなくならないように)。focus は React Aria Components が閉じ込め、閉じたら開いたボタンに戻す。
- **`Dialog` の animation**:開くときは 200ms、閉じるときは 150ms。本体は opacity と `0.97` から `1` までの scale で出入りする。backdrop は `background-color` の透明度を変えて、本体とは別に濃さを変える。reduced motion では scale を `1` に固定する。React Aria Components は `is-entering` と `is-exiting` の animation が終わるのを待ち、閉じるときは、終わるまで Dialog を取り除かない。閉じ始めたら中身を `inert` にして再送を防ぐ。
- **`SheetFrame`・`Sheet`**(`primitives/overlays/sheet/`)：`SheetFrame` は画面の先頭か終わりの端から全高で引き出す枠で、開閉・スワイプは React Aria Components に任せる。面と縁は Dialog と同じ `overlayPanel` で描く。地の `bg-scrim/40` はスワイプに合わせて濃さを変える。見出しを置かない場合は `aria-label` で名前を渡す。パネルの幅と背景面は `panelClassName`、中身の配置は `className` で指定できる。既定の幅は `w-sheet`(300px)で、呼ぶ側が `panelClassName` に幅を指定するとその幅を使う。
- **見出し付きのシート**：`Sheet` は `SheetFrame` を画面の終わりの端から開く。見出しと閉じるボタンを両端から16px にそろえ、その下で中身だけが縦にスクロールする。項目の並べ方は呼ぶ側が決める。シートの中身はフォームとは限らないため。happy-dom は scroll を動かさないので、テストではシートから泡立つ `scrollend` で開閉の完了を知らせる。
- **汎用的な `Popover`**(`overlays/popover/popover.tsx`):トリガーを押すと `PopoverPanel` の中に `Dialog` を開くところまでを受け持つ。スクロール領域・見出し・操作の行といった中身は呼び出し側の関心ごととして外に分ける。`SheetFrame` と同じく、パネル面や幅の調整は `panelClassName`(`PopoverPanel` の `className`)、中身の配置は `className` に分ける。
- **Popover の面**(`overlays/popover/popover-panel.tsx`):Popover は、面・縁・影・animation と、角丸・開いたボタンとの間(4px)を `PopoverPanel` で共有する。角丸は、開いたボタンと同じ `rounded-control` にする。行(`rounded-xs`)を `p-1` で囲む一覧では、外の角丸が、行の角丸と余白を足した値になる。幅は汎用名(`trigger`・`content`・`sm`・`md`)から選び、必要なら `className` を渡せる。選択肢と操作の一覧(`ListBoxPopover`・`ActionMenu`)は、一覧の要素そのものをスクロールさせる。キーボードで移った行を見える位置へ送る処理を、React Aria Components が一覧の要素に対して行うため。
- **操作のメニュー**(`ActionMenu`):行やカードの操作を、「…」のボタンから開くメニューにまとめる。送っている間は、開くボタンを `isPending` にして、続けて選ばせない。`isDisabled` にすると、メニューを閉じたときに focus を戻すボタンが押せなくなり、focus が失われる。
- **文字のボタンから開く操作の一覧**(`MenuButton`):値を持たない操作(書式を変えるなど)を、文字のボタンから開く一覧で選ばせる。`Select` は値を選んで持ち続ける部品なので、選んだままにしない操作の一覧に流用しない。一覧の面と行は `ActionMenu` と同じ部品(`overlays/popover/menu-popover.tsx`)で描き、違いは開くボタン(文字か「…」か)・幅・出す向きだけにする。
- **Popover の animation**。`Popover` の面には `overlayPanel({ animated: true })` を使う。Dialog・Modal と同じ animation で、React Aria Components の `--trigger-anchor-point` を拡縮の中心にする。上下の配置が入れ替わっても、開いたボタンの側から広がる。Dialog と Modal は中央が起点になる。同じ面を使う Tooltip には動きを付けず、開閉する部品が animation を選ぶ。reduced motion では opacity だけが変わる。閉じ終わるまでの描画と focus の復帰は React Aria Components に任せ、閉じている間は `isExiting` を中身の `inert` に渡して操作を止める。
- **`Tooltip`**(`primitives/overlays/tooltip.tsx`):アイコンだけの操作に、操作の名前を添える。pointer を重ねて 400ms 後か、キーボードで focus したときに出し、離れたらすぐ隠す。面と縁は Popover と同じ `overlayPanel` で、文字は `caption`。読み上げの名前は、操作の `aria-label` が持つ(吹き出しは、見える利用者に名前を伝えるためのもの)。
- **`overlays/`**:画面に重ねる Dialog・シート・Toast と、Select とナビの選択が開く選択肢の一覧と、Dialog を閉じたときの focus の戻り先を決める `FocusScope` を `primitives/overlays/` にまとめ、`primitives/` の直下を10件に収める。`SheetFrame` とその上に組む `Sheet` は `sheet/` に、Toast の部品と hook は `toast/` に置く。
- **`collections/`**:行を並べて扱う部品(並べ直せる一覧)を `primitives/collections/` に置く。
- **Toast**:操作の結果を `success` と `danger` で知らせ、tone ごとに形の違うアイコンを付ける。`success` の面は、地の上ではっきり見分けられるよう、`scheme-inverse` で画面の配色と逆にし(light では黒い面、dark では白い面)、アイコンに `success` の色を使う。`danger` の面は light でも dark でも `danger-strong` の赤にし、文・アイコン・閉じるボタンを `on-danger-strong` の白にする(どちらもユーザーが決めた)。面と地の色がはっきり分かれるので、半透明の縁の線は付けず、`shadow-overlay` だけを付ける。長い語も折り返し、アイコンと閉じるボタンの中心を文の1行目の中心にそろえる。
- **Toast の focus の ring**:Toast と region の focus の ring は面の外の地の上に描かれるので、地の配色の `focus` で描く。面の配色と塗りは内側の要素に当て、focus を受ける外側の要素は地の配色のままにする。面に `scheme-inverse` を当てると、ring の色も逆の配色で決まり、light の白い地の上で 3:1 に届かなかった。
- **Toast の表示時間と操作**:既定では `success` を読める時間として 5000ms 表示し、`danger` は失敗を読み終えられるよう時間では消さず閉じるまで残す。汎用 UI 部品として既定は `tone` ごとにそろえつつ、文の長さや操作の性質に応じて呼び出し側が表示時間を選べるよう、`duration` で滞留時間(ms)の上書きと `null` による自動クローズ無効化を受け付ける。region に hover や focus を始めると、React Aria Components がその時点で出ている Toast の timer を止める。どちらも、訳した名前の閉じるボタンですぐに閉じられる。
- **Toast の読み上げと queue**:region の訳と landmark、F6 での移動、`alert` の読み上げ、閉じたときの focus の復帰は React Aria Components に任せる。`UiProvider` の下の `ToastProvider` は、既定では描いた `ToastProvider` ごとに `createToastStore()` で独立した queue を持つ(テストや Storybook で知らせを持ち越さないため)。router など React ツリーの外から Toast を操作したい場合は、`createToastStore()` が返す名目型の `ToastStore` を `ToastProvider` の `store`(または `UiProvider` の `toastStore`)に渡して共有できる(1つの `ToastStore` は同時に1つの `ToastProvider` だけに渡す前提とし、内部の `AriaToastQueue` はモジュール内に閉じ込めて React Aria Components の型を外へ出さない)。View Transitions と `flushSync` による DOM 反映は `toast.tsx` のモジュール読み込み時に1度だけ登録し、render 中に共有状態を書き換えない。Toast を操作する側は `useToast` が返す `{ show, close, closeAll }` を使う。`show` に任意の `id` を渡すと、同じ `id` で表示中の Toast を閉じて差し替え、`close(id)` で該当する Toast だけを閉じられる(戻り値の関数でも直接閉じられる)。`closeAll(filter?)` は表示中の Toast をまとめて閉じ、`filter.tone` で対象の用途を絞れる。`id` と表示中の queue キーの対応はストア内部の `Map` に持ち、表示・クローズのたびに参照を変えず再レンダリングを増やさない。
- **Toast の位置**:画面の上の中央に置く(ユーザーが決めた)。狭い画面のナビ(`data-top-bar`)、または幅によらず上端に帯を置く画面(`data-top-bar="always"`。今は画像のビューア)があるときに、帯が占める上端の高さを CSS で `--viewport-top-inset` として渡す。`packages/ui` の `top-toast` は `--viewport-top-inset` の契約だけを読み、viewport のブレークポイントに依存する `data-top-bar` と `data-top-bar="always"` の規則一式はカスケードの順を保つため `apps/admin/src/app/app.css` にまとめて置く。ナビの帯は `h-14` で、CSS の `--size-nav-bar` も同じ高さを表す。幅によらず置く帯は、折り返しを含む実際の高さを `--top-bar-height` で渡す。CSS は画面の名前を知らず、属性と変数の約束だけを持つ。Toast はこの値と上の safe area のうち大きいほうから 1rem 空け、ナビのボタンを覆わないようにする。左右は少なくとも 1rem 空け、幅は `max-w-sm`(24rem)までにする。新しい知らせを上に積む。操作の結果が同じ場所に出て、複数あっても順にたどれるようにする。 ビューアでは ResizeObserver で帯の高さを測り、ルート要素の CSS 変数に設定し、帯を外すときにその値を取り除く。固定を解除する低い画面では帯の高さを足さず、通知を画面内でスクロールできるようにする。
- **Toast の animation**:React Aria Components の Toast には `is-entering` と `is-exiting` が無いので、queue の `wrapUpdate` で View Transitions を始め、DOM の更新を `flushSync` で反映する。snapshot の準備中に queue が続けて変わったときは、1つの transition で反映する。続けて始めると先の transition が中断され、出入りの前後を撮れないため。opacity を変えながら、入るときは0.5rem上から下り、出るときは0.5rem上へ抜ける。入るときと残った Toast が詰まるときは200ms・`--ease-standard`、出るときは Dialog と共通の150ms・`--ease-exit` を使う。reduced motion では出入りの opacity だけを残す。Toast の transition 中は画面全体を snapshot から外して Dialog などの animation を止めず、snapshot は pointer 操作を受けないようにする。
- **遷移の帯**(`NavigationProgress`):画面の上端に、全幅で高さ 2px の帯を重ね、`primary` の色の、幅 40% の帯を左から右へ 1.2 秒で流す。下地は `canvas` で塗る。light の `primary` はナビの面と同じ色なので、下地が無いとナビの上で帯が見えない。動きは `translate` だけにし、main thread が止まっている間も(大きなフォームを描く間など)compositor で流れ続ける。出すときは次のフレームですぐ出し、消すときは 100ms 待ってから 150ms で薄くする。取得の合間に一瞬だけ待ちが切れても(ページモジュールを読んでから種類の定義を読み始めるまで、など)、ちらつかない。消えたら `display: none` にして、流れも止める(`transition-behavior: allow-discrete`)。読み上げは、出ている間だけ、訳した名前の `ProgressBar` を、見た目では隠して置く。reduced motion では流さず、左端に止めて出す(明滅も、待つ間ずっと続くと気を散らす)。
- **入力欄の高さ**:1行の入力欄(`TextInput`・`NumberInput`・`DateInput`・`SelectInput`)とフォームの読み込み中の骨組みは、ボタンやナビ(`--size-control`: 36px / `h-control`)と分けて `--size-field`(40px / `h-field`)にする。ボタンやアイコンの丸の大きさを変えずに、入力欄の押しやすさと視認性を広げるため。
- **骨組み**(`Skeleton`):読み込む中身の形をなぞる。形は、文字の1行(`text`。20px の行に 12px の棒)・補足の1行(`caption`。18px の行に 10px の棒)・入力欄(`control`。40px の `h-field`)・小さいボタン(`control-sm`)・チップ(`chip`。小さいボタンと同じ高さで、両端を丸める)・画像の枠(`media`)の6つで、文字は行の高さを文字の役割と同じにし、中身に替わっても高さがずれない。棒は `surface-muted` で塗り、`fg` の 6% の光を左から右へ 1.6 秒で流す。動きは `translate` だけにし、main thread が止まっても流れ続ける。reduced motion では流さない。スクリーンリーダーには出さない。
- **読み込みの通知**(`LoadingStatus`。`patterns/states/`):読み込み中であることを、画面の名前を持たずに伝える。先に空の `output` を置き、150ms 続いたら文言を入れる。強制配色では骨組みの塗りが背景に溶け込むため、文言を画面にも出す。管理画面の `LoadingState` も、画像のビューアの読み込み中も、これを使う。
- **`FocusScope`**:`FocusScope` の中から開いた Dialog を閉じ終えたとき、Dialog を開いたボタンが消えていれば(行ごと削除したなど)、React Aria Components は外側の `FocusScope` の最初の要素に focus を移す。行と一緒に消えるボタンから Dialog を開く欄は `FocusScope` で包み、欄の最初の要素を戻す先にする。`react-aria-components` は `FocusScope` を export しないので、`react-aria` を依存に足す。バージョンは `react-aria-components` が依存するものにそろえる。ずれると `react-aria` が2つ入り、それぞれが別の `FocusScope` の木を持つので、Dialog が外側の `FocusScope` を見つけられない(パスキーの focus のテストで落ちる)。
- **並べ直せる一覧**(`ReorderableList`):React Aria Components の GridList と drag and drop で作る。マウスでは行をドラッグし、キーボードでは取っ手に focus して Enter で持ち上げ、矢印で動かし、Enter で置く。取っ手はマウスでは行の一部として振る舞う(React Aria Components が取っ手に `pointer-events: none` を当てる)ので、取っ手に hover の見た目を付けない。取っ手の名前・操作の案内・置いた結果の読み上げは React Aria Components に任せる。行の中の操作は Tab でたどり(`keyboardNavigationBehavior="tab"`)、行は矢印で移る。行は `surface` の面に半透明の縁と `shadow-control` を付け、行の間を 0.5rem 空ける。置く位置は、行の間に `primary` の線で示す。線の要素は高さを持たず、上下の負の margin で、線の要素が増やす gap の分を打ち消すので、ドラッグの間も行が動かない。動かしている行は、`surface-muted` の面と点線の縁にする。並びが変わらない置き方では、呼び出し元に知らせない。送っている間などは `isDisabled` で並べ直しを止める(取っ手は押せなくなり、行の中の操作は使える)。止めるのは、ドラッグを終えてからにする。マウスでは、置いた後に dragend が届いてドラッグが終わるので、置いてすぐ(送り始めたとき)に止めると、React Aria Components がドラッグの終わりを受け取れず、置いた行が動かしている見た目のまま残った(Playwright で確かめた)。
- **一覧の間の移動**(`useListTransition` と、管理画面の `TransitionItem`):一覧をまたいで行が移るときは、`list-move` の View Transitions で行の移動と周囲の詰めを滑らかに描く。別の DOM 要素へ移る行を結び付けるため、`--transition-name` で同じ `view-transition-name` を割り当てる(`ReorderableList` の行は `transitionName` で受ける)。画面全体は snapshot から外し、reduced motion では位置の移動を止める。
- **アイコンの大きさ**(`Icon` の `size`):12・14・16・20・24px の5段(`xs`〜`xl`。既定は16px の `md`)。lucide の線の太さは viewBox(24)に対する値なので、小さく描くほど線が細くなる。大きさごとに viewBox の中の太さを決め(`xs`・`sm` は 2、`md` は 1.75、`lg`・`xl` は 1.5)、既定の太さ(`weight="regular"`)では、描いた線を 1〜1.5px に収める。階層の見出しには、28px の丸の中に 16px のアイコンを置く。階層の 2px の線と並べるアイコンは `weight="bold"` にし、どの大きさでも線幅を 1.5px にする(ユーザーが決めた)。16px のアイコンでは既定の約 1.17px は細く、2px は太く見えたため(ユーザーが見つけた)。36px の丸の中に16px で曲線の多いアイコンを描くと、線が 1.2px ほどになり、曲線と短い直線とで太さが違って見えた(ユーザーが見つけた)。
- **バッジ**(`Badge`):状態を短く示す。用途(`tone`)ごとの色の組は、`Notice` と同じく `/10` の面と、同じ色の線と文字。見せ方(`variant`)は、線と薄い面の `outline`(既定)と、薄い面と文字だけの `soft` の2つ(ユーザーが決めた)。`soft` の線は透明にして残し、forced-colors で面が消えても形を残す(塗りのボタンと同じ)。どちらも高さは 20px で、並べても揃う。`neutral` の `soft` は、`fg` の 10% の面に、`outline` と同じ `fg-muted` の文字を置く(ユーザーが決めた)。見せ方によらず、`neutral` の文字は目立たせない灰色にそろう。折り返すか、縮むかは、置く場所が決める。画像の一覧のタイルは幅が狭いことがあるので、`Badge` に `className` で `max-w-full wrap-anywhere` を渡して折り返して収める。画像の上には置かない(画像の上の文言は、管理画面の `MediaLabel`。`apps/admin/src/components/images/DECISIONS.md`)。
- **描く要素を選べる部品**(`as`):`as` の値ごとに switch で要素を描き分ける。要素を変数に入れて描くと、`ref` の型が全部の要素の `ref` を合わせた型になり、キャストなしでは型検査を通らない。枝には、同じファイルの `const` にまとめた属性(`id`・`aria-*` など。`className` と `style` は入れない)を spread し、`tv` に渡す値も1つの `const` にまとめて、各枝で `tv` を呼ぶ。枝ごとに属性を書き写すと、属性を足したときに一部の枝で忘れる。既定の要素と、どの要素で描いても同じ属性・中身・`ref` が付くことは、`src/__tests__/element-choices.test.tsx` で確かめる。テストに並べる要素は、`as` の候補を全部書かないと型検査で止まる。class はテストで確かめない(リポジトリの決まり)。どの枝も同じ `const` で `tv` を呼ぶので、枝ごとに class がずれることはない。
- 選んだ状態とほかの overlay(Popover・Menu など)の決まりは、その部品を足すときに入れる(選んだ状態は hover より強くし、形でも示す)。overlay には `shadow-overlay` を付け、地と近い色の面には半透明の縁の線を重ねる。

## 検査

どの決まりも、文書だけでは守られないので、lint とテストで止める(リポジトリの `DECISIONS.md` の「境界はツールで強制する」)。lint の設定は `tooling/lint/config/admin-classes.ts`、仕組みは `tooling/DECISIONS.md` にある。

### 画面のコード(`ui/` の外)

- 書いてよい class は、子の大きさと見せ方の4つ(`grow`・`shrink-0`・`min-w-0`・`truncate`)だけ。管理画面の `features/*`・`components/*` の `ui/` の外では、class も `style` も書かない(`apps/admin/DECISIONS.md` の「ui/ と業務部品」)。並べ方(`flex`・`grid`・gap・padding)・文字(`text-*`・`font-*`)・色は、部品と props で決める(`<VStack gap={2}>`・`<Text variant="caption">`・`<Badge tone="danger">` など)。許す側の一覧にするので、新しい class を使いたくなったら、部品を足すか、一覧を足すかを決めることになる。
- `className` には、文字列のリテラルと、それをその場の条件(`? :`・`&&`・`||`・`??`)やテンプレートリテラル(補間の前後は空白で区切る)で選ぶ式だけを渡す。変数や関数の値を渡すと、class の検査が中身を読めない。
- `style` は書かない。
- 受け取った props を、JSX にそのまま spread しない(`{...props}`・`{...rest}`)。spread で渡した `className` や `style` は、検査が見ない(部品でも同じ)。spread できるのは、その場か同じファイルの `const` に書いて書き換えない、`className`・`style`・`…ClassName` を含まないオブジェクトと、見た目の props を返さないと確かめた React Aria の hook の値だけ(`tooling/DECISIONS.md`)。

### 部品(ui の package と、管理画面の `features/*/ui/`・`components/*/ui/`)

- `app.css` を入口にした Tailwind CSS の設定で生成できない class(Tailwind CSS の既定の色や目盛りなど)。`app.css` は `theme.css` と `animation.css` を読む。
- `[…]` の付く class(任意の値・任意のプロパティ・任意の variant)。値は theme.css の役割か、部品の props で決める。`[&>svg]:size-icon` のような子を選ぶ variant も止める。子の大きさは、子の部品の props で決める。
- `(--name)` で CSS 変数を直接読むこと。読めるのは、実行時に決まる値を渡す変数(React Aria Components の `--trigger-width`・`--visual-viewport-height`、`--media-aspect`、スクロール領域の上限 `--scroll-view-limit` とつまみの寸法・位置 `--scroll-thumb-size`・`--scroll-thumb-position`)だけ。型の付いた読み方(`w-(length:--scroll-thumb-size)`)も許す。部品が `style` で渡せるのは、`css-variables.ts` で React の型に足した変数だけ。
- `dark:`(light と dark は `light-dark()` で決める。`not-dark:` のような組み合わせた variant の中も)、`!`(variant の後ろも)、生の `data-*:`・`aria-*:`(状態は `is-*:` の variant を使う。生の variant は名前の順に並び、`data-disabled:` が一番弱くなる。打ち間違いも CSS を出すので、無い class でも止まらない。`group-not-aria-*:` のような組み合わせの中も)、数値の `z-*`(`z-10` など)、型を付けた CSS 変数の文字の大きさ(`text-(length:--x)`。色の `text-(color:--x)` は除く)、数値の `font-*`(`font-500` など)、`outline-none`(`outline-hidden` を使う。forced-colors で線が残る)。
- 余白(gap・padding・margin・scroll の padding と margin)の値は 0・0.5・1・1.5・2・3・4・6・8・12(margin は `auto` も)。パネルの見出し・本文・操作とスクロール領域の両端をそろえるときは、padding・margin・scroll-padding の x・y に共通の `panel` を使える。正の上と下の margin(`mt-*`・`mb-*`・`my-*` と、上下にも付く `m-*`)と `space-x/y` は使わず、親の gap で空ける。`0` と `auto` は空きを作らないので許す。子の側で空けると、並べ替えや出し分けのたびに空きが崩れる。縦のスクロールバーを内容と同じ位置から始め、同じ位置で終える `my-panel` は例外。負の margin は、はみ出させるために許す。
- `leading-*` と、行間を付けない `text-*`(文字の大きさ)。文字の大きさと太さ(`text-sm/xl`・`font-semibold` など)は、`typography/styles.ts` の文字の役割の対応にだけ書く。対応の中で使える組は、上の「文字の役割と組」で使うものだけ。`text-sm/5` のような数の行間は、`--spacing` の倍数として通ってしまうので止める。
- `--*: initial` の後も Tailwind CSS が作る class(`duration-150`・`delay-*`・`ease-linear`・`ring-2`・`opacity-50`・`bg-linear-*`・`from-*` など)。`opacity-0` と `opacity-100` は、出入りの動きに使うので許す。
- 色の不透明度の修飾は 5・10・15・20・30・40・60・80 だけ(theme.css の色のほか、`current`・`transparent`・CSS 変数の色にも)。面の色(`canvas`・`surface`・`surface-muted`・`surface-inset`・`surface-raised`・`surface-strong`)には付けない。面は不透明にすると決めているため。
- 色の見本(`specimens/color-specimen.tsx`)だけは、色ごとに使ってよい utility の決まりと、`line-strong` を `primitives/` の外で止める決まりを外す。どの色も `bg-` で塗って並べるため。見本の正方形の縁は、外周の border でなく、塗りの上に重ねる半透明の線(内側に1px の `outline`、`fg` の 10%)で描く。不透明な `line` の border だと、塗りの外に枠が足されて見えた(ユーザーが決めた)。見本が theme.css の色をすべて並べることを、テスト(`specimens/__tests__/color-specimen.test.tsx`)で確かめる。
- 色ごとに、使ってよい utility を決める。`canvas`・`surface`・`surface-muted`・`surface-inset`・`surface-raised`・`surface-strong`・`scrim`・`danger-strong` は `bg-` だけ、`primary` は `bg-` と `border-` だけ、`line` は `border-`・`divide-` だけ、`line-strong` は `border-` だけ、`danger` は invalid の focus の ring のために `outline-` も、`focus` は `focus-ring` の中だけ、など(一覧は `admin-classes.ts` の `COLOR_USAGE`)。色を取る utility を列挙すると漏れる(`ring-offset-*`・`text-shadow-*` など)ので、末尾が色の名前の class をすべて見て、決めた utility の外を止める。角丸の `rounded-surface` と、空白の扱いの `whitespace-pre-line` は、色でないので除く。色を足したら、ここにも決まりを足す(テストで止まる)。
- `className` には、文字列のリテラル・文字列の配列・受け取った `className` の転送・同じファイルの `const` で名前が `…ClassName(s)` の変数(文字列・文字列の配列と、文字列の一覧の引き当て)・`merge` と `tv` で作った関数とその slots の呼び出しを渡す。React Aria Components の render props で値を持つ属性を渡すときは、呼び出しを返す関数(`({ placement }) => popover({ placement })`)にする。これらは、その場の条件(`? :`・`&&`・`||`・`??`)やテンプレートリテラルで選んでもよい(ユーザーが決めた)。`merge` の引数と、`tv` で作った関数と slots に渡す `className` の option も、同じ形にする(ユーザーが決めた)。class の検査は条件の枝の中の文字列も読む。テンプレートリテラルの補間の前後は空白で区切る(補間につなげて作る class は、検査が読めない)。ほかの変数・ほかの関数の戻り値・文字列を返す関数(render props)は、class の検査が中身を読めない(`tooling/DECISIONS.md`)。
- 管理画面では、素の `flex-col`・`flex` および非レスポンシブな variant 付き(`hover:flex` など)を書かず(`inline-flex` は許す)、縦の並べ方は `VStack`、横の並べ方は `HStack` に任せる(ユーザーが決めた。`VStack` や `HStack` の中で使う `packages/ui` は止めない)。ただし管理画面の `ui/` に限り、モバイルファーストで `hidden` から表示を戻すとき(`sm:flex`・`@sm:flex` など)と幅に応じて向きを切り替えるとき(`@sm:flex-col` など)の、レスポンシブ variant(`sm:`・`@sm:`・`@md:`)が単独で付いた上書きだけは許す(ユーザーが決めた)。並べ方を部品に集めると、間隔の目盛りと揃え方が画面ごとにぶれない。
- 1つの文字列に書ける class は8個まで(ユーザーが決めた。`project/max-classes-per-string` で止まる)。長い文字列は、どこからどこまでが並べ方で、どこからが状態かを読み分けにくい。`tv` の設定(`base`・`slots`・`variants`・`compoundVariants`)と、`tv` の関数に渡す `className` の文字列は、配列にし、意味のまとまり(並べ方・箱・色・状態など)ごとの文字列に分ける。整形が、配列の要素を1行ずつに折り返す。JSX の `className` の文字列は、自作の部品には文字列の配列(`ClassName`)で、React の要素には意味のまとまりごとの文字列を `merge` に引数で渡す。入れている tailwind-variants(4.0)は、`base` や `className` に配列を受け、つないでから merge する。分ける前と後で、全部の story を描いた要素の class の組が変わらないことを確かめた。
- 見た目を持つ `packages/ui` の公開コンポーネントはすべて `@analemma/ui/merge` の `ClassName` 型で `className` を受け取れるようにし、抜け漏れを `packages/ui/src/__tests__/public-class-name.test.ts` で検査する。layout や基本部品では ref のためだけのラッパー要素を無くせるよう、型安全な `ref` も公開する。
- `style` には、その場で書いたオブジェクトだけを渡し、キーは `--` で始まる CSS 変数だけにする。見た目は class で書き、`style` は実行時に決まる値を CSS 変数として渡すためだけに使う。画像の縦横比は `width`・`height` の属性で付ける。

### ファイル

- デザインの原本となる CSS(`theme.css`・`animation.css`)は `packages/ui/src/` に置き、管理画面固有のブレークポイント・container query・画像／遷移アニメーション・utility は `apps/admin/src/app/app.css` と `apps/admin/src/app/animation.css` に分離する。パレットの変数(`--palette-*`)を読めるのは `packages/ui/src/theme.css` だけ(`packages/ui/__tests__/theme.test.ts`・`apps/admin/__tests__/theme.test.ts`)。
- `--color-*` と `--text-*` の名前は重ねない。重ねると、`text-<名前>` が色か大きさかを Tailwind CSS が取り違える。文字の大きさと行間は、同じ名前の目盛りにする(同じテスト)。

## 割り切ったこと

- **Modal の中の Tooltip に pointer を移すと閉じる**。React Aria Components は、Modal を開いている間、その外に描いた要素を `inert` にする。Tooltip は Modal の外に描かれるので、ボタンから吹き出しへ pointer を移しても hover を受け取れず、300ms 後に閉じる(Modal の外では、吹き出しの上でも開いたまま)。吹き出しはボタンの 6px 上に出る1〜2語で、ボタンに pointer を置いている間は読める。読み上げの名前は `aria-label` が持つ。直すには、吹き出しを描く先を Modal の中へ移す仕組みが要るので、受け入れる。
- **後から出す `status` の知らせ**:`Notice` の `status`(発行したトークンを一度だけ表示するときの注意など)は、中身と一緒に描くので、スクリーンリーダーによっては読まれない(live region は、中身を変える前からあるものが確実に読まれる)。`Notice` はその場に残す知らせで、スクリーンリーダーへの割り込みは要らないので受け入れる。急ぎの誤りは `alert` で読まれる。
- **層の検査が見ない import**:層の境界の lint は、import 文の名前だけを見る。`import("react-aria-components").LinkProps` のような型の中の import と、ほかの層を通した再 export は見ない。どちらも今のコードに無く、追うには依存の木を解く検査が要る。
- **検査が見ない class の渡し方**:JSX の属性と、`tv`・`merge` などの呼び出しの中と、名前が `…ClassName(s)` の変数の中の文字列だけを検査する。DOM を直に触る `element.classList.add()` や `element.style` は見ない。画像の帯の高さは計測結果を渡すため、ルート要素の `style` に CSS 変数を設定する。部品の `className` に渡す値は検査が読める形に限るが、`tv` の設定に置いた変数や呼び出し(`tv({ base: pick() })`)は、検査が中身を読まず、lint も止めない。今、`tv` の設定に置いている変数と呼び出しは、検査が読む値(名前が `…ClassName` の変数や、ほかの `tv` の設定の値)だけ。参照先まで追う検査は、作る手間に見合わない。
- **入力を受ける部品の枠の濃さ**:入力を受ける部品の枠(`line-strong`)は、地とのコントラストが、部品の枠に要る 3:1 に届かない(`surface` の上で、light も dark も約 2.1:1)。3:1 に届く濃さ(パレットに無い灰色や、`fg-muted` の濃さ)より、この濃さをユーザーが選んだ。入力欄は面(`surface`)と影とラベルでも見分けられ、管理者1人が使う画面なので受け入れる。
- **部品と見本の配色の取り違え**:コントラストのテストは theme.css の色の組を確かめ、部品がどの組を使うかは確かめない。`Button` の `danger` を `bg-danger text-on-danger` に戻しても、テストは通る(どちらの組も lint で許す)。色の見本のテストも、theme.css の色の名前が light と dark の欄にそろっていることだけを確かめ、塗りの色が名前と合っているかは確かめない。happy-dom は CSS を読まないので、描いた色を確かめるにはブラウザでのテストが要り、class の名前で確かめるとマークアップをなぞるテストになる。部品と見本の見た目は Storybook で見る。
- **sRGB に入らない色のコントラスト**:コントラストのテストは、sRGB に入らない色(blue-400 など)を 0〜1 に clamp して計算する。CSS Color 4 の gamut mapping(彩度を落として収める)で計算すると、4.5:1 の境目の色では、コントラスト比が 0.2 ほど変わることがある(light の `danger-strong` の白い文字は hover で 4.51:1 と境目に近いが、sRGB に入る色なので、どちらの計算でも変わらない)。gamut mapping をテストに入れる手間に見合わないので、境目に近い色を足すときは、両方の計算で確かめる(Codex のレビューで見つかった)。
- **等幅の要素の子の行頭の括弧**:日本語の中の `code` などの子要素(`<code><span>「…」</span></code>`)では、`:lang(ja)` の `trim-start` が子に当たり、行頭の括弧が詰まる。今の画面に等幅の中で括弧から始まる文は無く、詰めない指定を子にまで広げると、字体の切り替えの決まりも組み直しになる(Cursor のレビューで見つかった)。
- **閉じ始めた Dialog に遅れて届く click**:タッチで Dialog の確認のボタンを長押しして離すと、ブラウザが click を出さないので、React Aria Components が 80ms 後に `click()` を呼ぶ。その 80ms のうちに Escape か backdrop で閉じると、閉じる animation の間に残ったボタンに `click()` が届き、中身を `inert` にしていても、押した操作が送られる。マウス・キーボード・普通のタップでは起きず、送られるのは確認のボタンで押した操作そのもの(削除なら、再認証の OS の画面で止められる)。起きる条件が狭いので受け入れる(ユーザーが決めた)。
- **hover の間に足した Toast の timer**:region に hover や focus を始めると、React Aria Components はその時点で出ている Toast の timer を止めるが、その後に足した Toast の timer は止めない。Toast に pointer を置いたまま、ほかの操作の成功が届くと、後から出た `success` の Toast は5秒で消える。起きるのは、Dialog で送った操作の応答を待つ間に、画面の上の Toast へ pointer を動かしたときだけで、消えるまでの5秒は読め、操作の結果は一覧の変化でも分かる。止めるには React Aria Components の timer の作りに逆らう作りが要るので、受け入れる。
- **ログアウトした後に残る `success` の Toast**:Toast の queue は、ログインの前と後で共通の `UiProvider` の下にある。パスが変わる遷移で `danger` の Toast は自動で閉じるが、`success` の Toast は削除後の遷移などで残すため、`success` の Toast が出ている5秒の間にログアウトすると、ログインの画面にもその Toast が残る。残るのは5秒以内で、中身は利用者自身の操作の結果なので受け入れる。
- **閉じる animation の間の Tab**:Dialog を閉じ始めると、中身を `inert` にして focus が外れ、React Aria Components は背後の画面の `inert` と focus の閉じ込めを外す。開いたボタンに focus を戻すのは、閉じる animation が終わって Dialog を取り除いたとき。その間(150ms)に Tab を押すと、focus は開いたボタンの次でなく文書の先頭の側へ移り、開いたボタンには戻らない(Chrome と WebKit で確かめた)。閉じる animation の間も focus を Dialog に残すには React Aria Components の振る舞いに逆らう作りが要り、150ms のうちに Tab を押すことは少ないので受け入れる(ユーザーが決めた)。
- **数値として成立しない入力の送信**:数値の入力欄で、保存済みの値を `-` のような未完成の入力に置き換えて送ると、入力欄は直前に確定した値に戻り、その値が送られる(React Aria Components の仕様。Chrome と WebKit で確かめた)。送られる値は、戻った入力欄に見える値と同じで、画面と保存した値はずれない。必須の欄を空にした場合は、必須の誤りになり、送られない。直すには、入力中の文字列を自分で持って検査する必要があり、ライブラリに任せる作りに逆らうので、受け入れる。
- **桁区切りを含む数の貼り付け**:数値の入力欄は桁区切りを入れないので、React Aria Components は桁区切りを含む値を数として読まない。欄の値を全部選んで `1,234.5` のような値を貼り付けると、入力欄は直前に確定した値に戻り、知らせは出ない(React Aria Components の仕様。Chrome で確かめた)。戻った値は入力欄に見え、送られるのもその値なので、画面と保存した値はずれない。桁区切りの無い値を貼り付け直せば入る。表示に桁区切りを入れずに、貼り付けた桁区切りだけを読むには、React Aria Components の貼り付けの処理に逆らって値を読み直す作りが要るので、受け入れる。
- **長いテキストの改行コード**:`CRLF` や `CR` を含む保存済みの本文を `TextArea` の `defaultValue` に渡すと、ブラウザの textarea が改行を `LF` にそろえるので、編集せずに送っても `LF` の本文が送られる(Chrome と WebKit で確かめた)。管理画面で入力した本文は `LF` だけなので、`CRLF` や `CR` が入るのは API で直に保存した本文に限り、文字は変わらず、改行の表し方だけが変わる。元の文字列を持って比べる作りは、textarea の仕様に逆らうので、受け入れる。
- **`surface-muted` と dark の `surface-raised` の上の `neutral` の `soft`**:この組では、`fg-muted` の文字と薄い面のコントラストが light で 4.26:1、dark で 4.06:1 で、4.5:1 に届かない(`canvas` と `surface` の上では、どちらの配色でも 4.52:1 以上)。今はこのバッジをこの面の上に置く画面が無い。部品をどの面の上に置くかはテストで確かめられず、確かめる仕組みを足す手間に見合わないので、直さない。
- **Windows の和文の太さ**:Windows の和文の字体には 600 が無いものがあり、600 と 700 の区別がつかないことがある(実機では確かめていない)。管理画面は管理者1人が Mac で使うので、受け入れる(ユーザーが決めた)。公開サイトは、作るときに決める。
