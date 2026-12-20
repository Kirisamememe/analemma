import {
  type SQL,
  type SQLWrapper,
  and,
  asc,
  desc,
  gt,
  inArray,
  lt,
  ne,
  sql,
} from "drizzle-orm";

import { type ContractInputs, readImageCursor } from "@analemma/contract";

import { image } from "@/db/schema/image";
import { imageTagAssignment } from "@/db/schema/image-tags";
import type { ImageRow } from "@/features/images/queries/images.query";
import { matchTagFilter } from "@/features/tags/queries/match-tag-filter.query";
import type { DatabaseExecutor } from "@/platform/database";

type ListInput = ContractInputs["admin"]["images"]["list"];
type Order = ListInput["order"];
type Direction = "before" | "after";

type OrderedDirection = {
  /** 一覧の並び順。 */
  readonly order: Order;
  /** 基準から画像を探す向き。 */
  readonly direction: Direction;
};

type PageRange = ListInput & {
  /** 一覧で読む画像の数。 */
  readonly limit: number;
};

type Anchor = {
  /** 並びの基準になる画像の ID。 */
  readonly id: string | SQLWrapper;
  /** 並びの基準になる画像の撮影日時(時差を含まない現地の日時)。 */
  readonly takenAt: string | null | SQLWrapper;
};

/** タグの条件に合う画像を選ぶ SQL の条件。 */
export const matchImageTags = (
  db: DatabaseExecutor,
  filter: Pick<ListInput, "tags" | "match">,
): SQL | undefined =>
  matchTagFilter(db, {
    ...filter,
    table: imageTagAssignment,
    itemId: imageTagAssignment.imageId,
    tagId: imageTagAssignment.tagId,
    ownerId: image.id,
  });

/** 読むか数える範囲に入る画像を選ぶ SQL の条件。 */
export const matchImageScope = ({
  excludesUnpublished = false,
}: Pick<ListInput, "excludesUnpublished">): SQL | undefined =>
  excludesUnpublished ? ne(image.status, "unpublished") : undefined;

/** 一覧の範囲と状態の条件に合う画像を選ぶ SQL の条件。 */
export const matchImageStatuses = ({
  statuses = [],
  ...scope
}: Pick<ListInput, "statuses" | "excludesUnpublished">): SQL | undefined => {
  if (statuses.length === 0) return matchImageScope(scope);

  const values = statuses.flatMap<ImageRow["status"]>((status) =>
    status === "failed" ? ["unreadable", "interrupted"] : status,
  );

  return and(matchImageScope(scope), inArray(image.status, values));
};

/** 一覧を指定した向きに読むときの並び順。 */
export const orderImages = (order: Order, direction: Direction): SQL[] => {
  const byId = direction === "after" ? desc(image.id) : asc(image.id);

  if (order !== "taken") return [byId];

  const byTakenAt =
    direction === "after"
      ? sql`${image.takenAt} desc nulls last`
      : sql`${image.takenAt} asc nulls first`;

  return [byTakenAt, byId];
};

/** 基準の画像の手前または先にある画像を選ぶ SQL の条件。 */
export const seekImages = (
  { order, direction }: OrderedDirection,
  anchor: Anchor,
): SQL => {
  const after = direction === "after";
  const byId = after ? lt(image.id, anchor.id) : gt(image.id, anchor.id);

  if (order !== "taken") return byId;

  const boundary = sql`${anchor.takenAt}::timestamp`;

  return after
    ? sql`((${boundary} is not null and (${image.takenAt} is null or ${image.takenAt} < ${boundary} or (${image.takenAt} = ${boundary} and ${byId}))) or (${boundary} is null and ${image.takenAt} is null and ${byId}))`
    : sql`((${boundary} is not null and (${image.takenAt} > ${boundary} or (${image.takenAt} = ${boundary} and ${byId}))) or (${boundary} is null and (${image.takenAt} is not null or ${byId})))`;
};

/** 一覧の条件に合う画像を cursor の先から指定した件数だけ読む。 */
export const listImageRows = (
  db: DatabaseExecutor,
  input: PageRange,
): Promise<ImageRow[]> =>
  db
    .select()
    .from(image)
    .where(
      and(
        matchImageTags(db, input),
        matchImageStatuses(input),
        input.cursor === undefined
          ? undefined
          : seekImages(
              { order: input.order, direction: "after" },
              readImageCursor(input.cursor),
            ),
      ),
    )
    .orderBy(...orderImages(input.order, "after"))
    .limit(input.limit);
