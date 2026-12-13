# storybook(Storybook のアプリ)

設計の判断と理由は同じフォルダの `DECISIONS.md` にある。

## 設計の原則

- story の title と export 名はサイドバーの並びと story ID になるため、`DECISIONS.md` の命名規則に従い、理由なく変えない。
- tone・variant・状態(無効・送信中・invalid など)ごとに見比べられる story を置く。
- story の中に管理画面の部品と同じ形を書き写さない。足りない部品や props は管理画面側に足す。
- 画面の story は管理画面の訳を出し、見本の文は訳を通さずに書く。

## 作業を終える前の確認

- story の title や export 名を変えたなら、サイドバーの並びと ID への影響を確かめたか。
- 見た目を作ったり変えたりしたら、Storybook をブラウザで開き、light・dark・各状態・最小幅 360px で並び・中心・余白を目視確認したか。
