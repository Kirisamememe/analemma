# CommonMark 0.31.2 の適合テスト

Markdown のソースと HTML の全652例は John MacFarlane の CommonMark Spec 0.31.2 による。原典と、ここで公開用に変更した期待値は CC BY-SA 4.0 の条件で利用できる。[仕様と著作者の表示](https://spec.commonmark.org/0.31.2/) · [ライセンス](https://creativecommons.org/licenses/by-sa/4.0/)

テストでは `commonmark-spec@0.31.2` の Markdown のソースをそのまま使い、仕様がタブの表示に使う矢印を元のタブへ戻す。番号・節・Markdown のソース・HTML の配列の SHA-256 を、公式 JSON から同じ4項目を同じ順で取り出した値と照合する。[公式 JSON](https://spec.commonmark.org/0.31.2/spec.json)

公式 HTML との比較では、例の末尾の改行を1つ除き、HTML 断片を公開用と同じ表記で文字列にする。これで `<br />` と `<br>`、文字参照、HTML の暗黙の終了タグなどをそろえる。テキスト内の空白・タブ・改行やコードブロック末尾の改行は比較に含める。

[テストの `expectations`](../__tests__/commonmark.test.ts) は、公開用の文法や HTML の許可リストが公式と異なる例について、元の番号ごとに期待する HTML 全文を記したもの。見出しはその理由を示す。テストはどの例も公開用の解析と描画を通し、出力をそのまま文字列で比較する。
