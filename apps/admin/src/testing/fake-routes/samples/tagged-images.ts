import type { FakeImageSeed } from "../create-image-routes";

type Scene = readonly [
  file: string,
  title: string,
  width: number,
  height: number,
  tags: readonly string[],
];

const scenes: readonly Scene[] = [
  [
    "tag-gallery/dusk-ridge",
    "夕暮れの稜線",
    510,
    339,
    ["山", "夕景", "旅", "稜線", "夕焼け"],
  ],
  [
    "tag-gallery/morning-lake",
    "朝の湖畔",
    245,
    338,
    ["水辺", "山", "朝霧", "湖"],
  ],
  [
    "tag-gallery/night-harbor",
    "港の灯り",
    510,
    300,
    ["水辺", "夕景", "夜景", "港町"],
  ],
  ["tag-gallery/green-hills", "緑の丘", 300, 339, ["山", "草原", "夏"]],
  ["tag-gallery/dunes", "砂丘を歩く", 465, 300, ["旅", "砂丘", "風紋"]],
  [
    "tag-gallery/sea-mist",
    "海霧のパノラマ",
    510,
    245,
    ["水辺", "旅", "海岸", "波"],
  ],
  ["tag-gallery/snow-path", "雪の小径", 223, 338, ["冬", "雪", "参道"]],
  ["tag-gallery/blossom", "春の花", 508, 338, []],
  [
    "tag-sets/mountains/alpine-clouds",
    "雲間の峰",
    412,
    350,
    ["山", "稜線", "遠景"],
  ],
  ["tag-sets/mountains/forest-station", "森の駅", 354, 412, ["旅", "新緑"]],
  [
    "tag-sets/mountains/autumn-pass",
    "秋色の峠",
    411,
    411,
    ["山", "旅", "稜線"],
  ],
  [
    "tag-sets/mountains/two-ridges",
    "重なる山並み",
    412,
    352,
    ["山", "稜線", "遠景"],
  ],
  [
    "tag-sets/mountains/trail-marker",
    "峠の道標",
    350,
    412,
    ["山", "旅", "草原"],
  ],
  [
    "tag-sets/mountains/highland-frost",
    "霜の高原",
    412,
    374,
    ["山", "冬", "草原"],
  ],
  [
    "tag-sets/mountains/evening-hut",
    "夕映えの山小屋",
    412,
    362,
    ["山", "夕景", "夕焼け"],
  ],
  [
    "tag-sets/waterside/tide-pools",
    "潮だまり",
    414,
    414,
    ["水辺", "海岸", "波"],
  ],
  ["tag-sets/waterside/river-bridge", "川にかかる橋", 414, 350, ["水辺", "旅"]],
  [
    "tag-sets/waterside/harbor-boats",
    "港の小舟",
    414,
    350,
    ["水辺", "旅", "港町"],
  ],
  ["tag-sets/waterside/mist-falls", "しぶきの滝", 350, 414, ["水辺", "新緑"]],
  [
    "tag-sets/waterside/blue-inlet",
    "青い入り江",
    414,
    350,
    ["水辺", "海岸", "夏"],
  ],
  ["tag-sets/waterside/golden-reeds", "金色の葦", 350, 414, ["水辺", "夕景"]],
  ["tag-sets/waterside/winter-bay", "冬の湾", 414, 350, ["水辺", "冬", "海岸"]],
  [
    "tag-sets/seasons/temple-snow",
    "雪の寺",
    410,
    355,
    ["冬", "旅", "参道", "雪"],
  ],
  ["tag-sets/seasons/cherry-canal", "桜の水路", 410, 353, ["水辺", "旅", "桜"]],
  ["tag-sets/seasons/rain-alley", "雨の路地", 360, 410, ["旅"]],
  [
    "tag-sets/seasons/lantern-dusk",
    "宵の提灯",
    410,
    355,
    ["夕景", "旅", "薄明"],
  ],
  ["tag-sets/seasons/tea-fields", "茶畑のうねり", 410, 356, ["旅", "新緑"]],
  ["tag-sets/seasons/bamboo-shadows", "竹林の木陰", 354, 410, ["旅"]],
  ["tag-sets/seasons/starlit-road", "星空の一本道", 410, 410, ["旅", "夜景"]],
];

const tagNames = new Set([
  "山",
  "夕景",
  "水辺",
  "旅",
  "冬",
  "プリント候補",
  ...scenes.flatMap(([, , , , tags]) => tags),
]);

const tags = [...tagNames].map((name, index) => ({
  id: `019b0001-0000-7000-8000-${String(index + 1).padStart(12, "0")}`,
  name,
}));

const converting = new Map<string, NonNullable<FakeImageSeed["status"]>>([
  ["tag-sets/seasons/tea-fields", "processing"],
  ["tag-sets/seasons/rain-alley", "unreadable"],
  ["tag-sets/seasons/starlit-road", "interrupted"],
]);

const images = scenes.map(
  ([file, title, width, height, names], index): FakeImageSeed => {
    const status = converting.get(file);
    return {
      title,
      ...(status
        ? { status, deliveryImages: [] }
        : {
            published: index % 5 !== 2,
            deliveryImages: [
              { url: `/media/samples/${file}.webp`, width, height },
            ],
          }),
      tags: tags.filter((tag) => names.includes(tag.name)),
    };
  },
);

/** 一覧、ビューア、タグ管理の間を行き来する story の写真とタグ。 */
export const taggedLibrary = { tags, images };
