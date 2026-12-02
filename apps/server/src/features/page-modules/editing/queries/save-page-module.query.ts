import { and, eq, ne, sql } from "drizzle-orm";

import { pageModule } from "@/db/schema/page-module";
import type { PageModuleRow } from "@/features/page-modules/queries/page-modules.query";
import type { DatabaseExecutor } from "@/platform/database";

/** 保存するページモジュールの値。 */
export type PageModuleSave = {
  /** 書き換えるページモジュールの ID か、新しいページを表す undefined。 */
  readonly id: string | undefined;
  /** 種類の名前(新しく作るときだけ使う)。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
  /** タイトル。 */
  readonly title: string;
  /** 種類の定義で検査した中身。 */
  readonly content: Record<string, unknown>;
  /** 保存した日時。 */
  readonly now: Date;
};

/** 保存したページモジュールの行。 */
export type SavedPageModule = {
  /** どの結果か。 */
  readonly _tag: "Saved";
  /** 保存した行。 */
  readonly row: PageModuleRow;
};

/** slug が、ほかのページモジュールに使われていること。 */
export type SlugTaken = {
  /** どの結果か。 */
  readonly _tag: "SlugTaken";
};

/** すでにあるページモジュールの保存。 */
type ExistingPageSave = PageModuleSave & {
  /** 書き換えるページモジュールの ID。 */
  readonly id: string;
};

const SLUG_TAKEN: SlugTaken = { _tag: "SlugTaken" };

const isSlugTaken = async (
  db: DatabaseExecutor,
  { id, slug }: PageModuleSave,
): Promise<boolean> => {
  const rows = await db
    .select({ id: pageModule.id })
    .from(pageModule)
    .where(
      id === undefined
        ? eq(pageModule.slug, slug)
        : and(eq(pageModule.slug, slug), ne(pageModule.id, id)),
    );

  return rows.length > 0;
};

const insertPage = async (
  db: DatabaseExecutor,
  { content, kind, now, slug, title }: PageModuleSave,
): Promise<PageModuleRow | undefined> => {
  const [row] = await db
    .insert(pageModule)
    .values({
      kind,
      slug,
      title,
      content,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing({ target: pageModule.slug })
    .returning();

  return row;
};

const updatePage = async (
  db: DatabaseExecutor,
  { content, id, now, slug, title }: ExistingPageSave,
): Promise<PageModuleRow> => {
  const [row] = await db
    .update(pageModule)
    .set({
      slug,
      title,
      content,
      updatedAt: sql`case
        when ${pageModule.slug} is distinct from ${slug}
          or ${pageModule.title} is distinct from ${title}
          or ${pageModule.content} is distinct from ${JSON.stringify(content)}::text::jsonb
        then ${now}::timestamptz
        else ${pageModule.updatedAt}
      end`,
    })
    .where(eq(pageModule.id, id))
    .returning();

  if (row === undefined) {
    throw new Error("ロックしたページモジュールの行を書き換えられなかった");
  }

  return row;
};

/** ページモジュールの中身を書く、ただ1つの関数。 */
export const savePageModule = async (
  db: DatabaseExecutor,
  save: PageModuleSave,
): Promise<SavedPageModule | SlugTaken> => {
  if (await isSlugTaken(db, save)) {
    return SLUG_TAKEN;
  }

  if (save.id !== undefined) {
    return {
      _tag: "Saved",
      row: await updatePage(db, { ...save, id: save.id }),
    };
  }

  const row = await insertPage(db, save);

  return row === undefined ? SLUG_TAKEN : { _tag: "Saved", row };
};
