CREATE TEMP TABLE "_tag_truncation" ON COMMIT DROP AS
WITH "measured" AS (
  SELECT
    "t"."id",
    "t"."name",
    "t"."pinned_position",
    "u"."utf16_len",
    regexp_replace(
      "u"."truncated",
      '^[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\s\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$',
      '',
      'g'
    ) AS "target_name"
  FROM "tag" AS "t"
  CROSS JOIN LATERAL (
    SELECT
      COALESCE(SUM("c"."units"), 0) AS "utf16_len",
      COALESCE(
        string_agg("c"."ch", '' ORDER BY "c"."ord") FILTER (WHERE "c"."running_units" <= 16),
        ''
      ) AS "truncated"
    FROM (
      SELECT
        "s"."ch",
        "s"."ord",
        CASE WHEN octet_length(convert_to("s"."ch", 'UTF8')) = 4 THEN 2 ELSE 1 END AS "units",
        SUM(
          CASE WHEN octet_length(convert_to("s"."ch", 'UTF8')) = 4 THEN 2 ELSE 1 END
        ) OVER (ORDER BY "s"."ord") AS "running_units"
      FROM regexp_split_to_table("t"."name", '') WITH ORDINALITY AS "s"("ch", "ord")
    ) AS "c"
  ) AS "u"
)
SELECT
  "id",
  "name",
  "target_name",
  first_value("id") OVER (
    PARTITION BY "target_name"
    ORDER BY
      ("utf16_len" <= 16 AND "name" = "target_name") DESC,
      ("pinned_position" IS NOT NULL) DESC,
      "pinned_position" ASC NULLS LAST,
      "id" ASC
  ) AS "keeper_id",
  MIN("pinned_position") OVER (PARTITION BY "target_name") AS "merged_pinned_position"
FROM "measured";
--> statement-breakpoint
INSERT INTO "image_tag_assignment" ("image_id", "tag_id")
SELECT "a"."image_id", "t"."keeper_id"
FROM "image_tag_assignment" AS "a"
INNER JOIN "_tag_truncation" AS "t" ON "a"."tag_id" = "t"."id"
WHERE "t"."id" <> "t"."keeper_id" AND "t"."target_name" <> ''
ON CONFLICT DO NOTHING;
--> statement-breakpoint
DELETE FROM "image_tag_assignment"
WHERE "tag_id" IN (
  SELECT "id"
  FROM "_tag_truncation"
  WHERE "id" <> "keeper_id" OR "target_name" = ''
);
--> statement-breakpoint
INSERT INTO "article_tag_assignment" ("article_id", "tag_id")
SELECT "a"."article_id", "t"."keeper_id"
FROM "article_tag_assignment" AS "a"
INNER JOIN "_tag_truncation" AS "t" ON "a"."tag_id" = "t"."id"
WHERE "t"."id" <> "t"."keeper_id" AND "t"."target_name" <> ''
ON CONFLICT DO NOTHING;
--> statement-breakpoint
DELETE FROM "article_tag_assignment"
WHERE "tag_id" IN (
  SELECT "id"
  FROM "_tag_truncation"
  WHERE "id" <> "keeper_id" OR "target_name" = ''
);
--> statement-breakpoint
DELETE FROM "tag"
WHERE "id" IN (
  SELECT "id"
  FROM "_tag_truncation"
  WHERE "id" <> "keeper_id" OR "target_name" = ''
);
--> statement-breakpoint
UPDATE "tag"
SET
  "name" = "t"."target_name",
  "pinned_position" = COALESCE("tag"."pinned_position", "t"."merged_pinned_position")
FROM "_tag_truncation" AS "t"
WHERE "tag"."id" = "t"."id"
  AND (
    "tag"."name" <> "t"."target_name"
    OR ("tag"."pinned_position" IS NULL AND "t"."merged_pinned_position" IS NOT NULL)
  );
