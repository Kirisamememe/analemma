/** 入れ子のまとまりと階層線で共有する寸法と余白の class。 */
export const NEST_GEOMETRY = {
  /** 見出しの丸の大きさ。 */
  markerSize: "size-7 @max-3xs/nested-form:size-5",
  /** 見出しの丸の列と中身の間の余白。 */
  columnGap: "gap-1 @max-3xs/nested-form:gap-0.5",
  /** 子の中身を親の名前の列にそろえる左の列の幅。 */
  indentColumn: "w-7 shrink-0 @max-3xs/nested-form:w-3",
  /** repeat の要素の帯・中身・追加ボタン・上限の補足をそろえる左の余白。 */
  itemInset: "ps-3 @max-3xs/nested-form:ps-1",
  /** repeat の要素の帯で名前と操作を隔てる余白。 */
  barGap: "gap-2 @max-3xs/nested-form:gap-1",
  /** 親の丸の中心を通る縦線の左オフセット。 */
  parentColumn: [
    "-inset-s-4.75",
    "@max-3xs/nested-form:-inset-s-nested-branch",
  ],
  /** 親の縦線から子の丸や帯へ伸びる枝の幅。 */
  elbowWidth: ["w-4.75", "@max-3xs/nested-form:w-nested-branch"],
  /** group 内の子どうしの隙間を通る縦線の高さ。 */
  gapUnderGroup: "h-6",
  /** repeat 内の子どうしの隙間を通る縦線の高さ。 */
  gapUnderRepeat: "h-8",
  /** group 内の通常の項目へつなぐ枝の寸法。 */
  elbowToField: "h-3 w-2 @max-3xs/nested-form:w-1",
  /** group 内の通常の項目の枝の先端に置く丸の位置と寸法。 */
  fieldDot: "-inset-e-1.75 -bottom-1.25 size-2 @max-3xs/nested-form:hidden",
  /** 子の group・repeat の丸の中心までの枝の高さ。 */
  elbowToHeading: "h-3.75 @max-3xs/nested-form:h-nested-heading",
  /** repeat の要素の帯の1行目の中心までの枝の高さ。 */
  elbowToItem: "h-5.25 @max-3xs/nested-form:h-nested-item",
  /** 追加ボタンの左端までの枝の幅。 */
  elbowToAdd: "w-7.75 @max-3xs/nested-form:w-nested-add",
} as const;
