# タグを付け外しする欄

- 画像のタグの欄(ビューアと画像追加)と、記事のタグの欄は、同じ部品を使う。候補の Popover と付けたタグのカプセルを並べる `TagEditor`、候補を探して選ぶ `TagPicker`、付け外しと新しいタグの作成を送る `hooks/use-tag-edit.ts`。見た目と操作の決まりは `features/images/DECISIONS.md` の「画像のタグ」にある。
- 送る相手(画像か記事か、画像追加の入力の保管先か)は、使う側が `useTagEdit` に渡す。付け外しの関数(`apply`)は、相手に断られたら知らせる文言のキーを返し、取り直す取得結果(`refresh`)も使う側が決める。部品は、画像と記事のどちらの API も知らない。
- 固定タグのピンは、使う側が頼んだときだけ添える(`marksPinned`)。記事では、固定タグを外すと公開サイトの一覧から消えるので見分けられるようにし、画像の欄はこれまでの見た目を保つ。

## 再レンダリングの期待

頻繁に変わる state は、候補を探す検索語。件数に比例して増える部品は、候補の行(`TagSuggestion`)と、付けたタグのカプセル(`AssignedTag`)。

- 検索語は `TagPicker` の中だけで持つ。打っても、Popover の外(`TagEditor` の「＋」と付けたタグのカプセル、欄を置いた画面)を再レンダリングしない(`features/images/tags/__tests__/image-tag-editor.test.ts`)。
- 付け外しを送っている間の状態は、`useTagEdit` を呼んだ欄が持つ。欄を置いた画面は再レンダリングしない(記事は `features/articles/editor/__tests__/edit-article-tags.test.tsx`)。

## 割り切ったこと

無し。
