# tooling

設計の判断と理由は同じフォルダの `DECISIONS.md` にある。

## 運用上の約束

- `tooling/lint/config/` を直したら、エディタで `Oxc: Restart oxlint Server` を実行する(LSP は `oxlint.config.ts` の変更しか自動監視しない)。
- lint ルールを足す・外す・変えるときは、`tooling/lint/fixtures/` と `tooling/lint/__tests__/` で確かめ、理由を `tooling/DECISIONS.md` に書く。
- TypeScript の検査と lint ルールがぶつかったら TypeScript を優先し、lint 側を見直す。tsrs の不具合が出たらユーザーに報告する。
- `tooling/check/commands.ts` に検査を足したら、`.github/workflows/check.yml` にも足す。`check`・`commit-messages` は ruleset の必須 check 名なので、変えるときはユーザーに相談する。
- `tooling/review/` の観点やモデルを変えたら、`perspectives.ts`・テスト・ルート `AGENTS.md`・各 prompt を合わせて直す。
- コミットメッセージや PR 検査のロジックは `tooling/git-hooks/` に置き、CI 側に重複実装を書かない。
- ほかのリポジトリの名前の一覧はコミットせず、メインの checkout の `.private/other-repositories.txt` に置く。名前そのものはコミットするファイルに書かない。
- フェーズの終わりに1回、cspell で知らない語を確認し、綴りの誤りを直すか `cspell.json` に足す。
