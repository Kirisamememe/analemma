import type { ApiOutputs } from "@/api/api-types";

type DeliveryImage =
  ApiOutputs["admin"]["images"]["get"]["deliveryImages"][number];
type Scene = readonly [
  directory: string,
  title: string,
  width: number,
  height: number,
  tags: readonly string[],
];

const scenes = {
  "dusk-ridge": [
    "tag-gallery",
    "夕暮れの稜線",
    510,
    339,
    ["山", "夕景", "旅", "稜線", "夕焼け"],
  ],
  "morning-lake": [
    "tag-gallery",
    "朝の湖畔",
    245,
    338,
    ["水辺", "山", "朝霧", "湖"],
  ],
  "night-harbor": [
    "tag-gallery",
    "港の灯り",
    510,
    300,
    ["水辺", "夕景", "夜景", "港町"],
  ],
  "green-hills": ["tag-gallery", "緑の丘", 300, 339, ["山", "草原", "夏"]],
  dunes: ["tag-gallery", "砂丘を歩く", 465, 300, ["旅", "砂丘", "風紋"]],
  "sea-mist": [
    "tag-gallery",
    "海霧のパノラマ",
    510,
    245,
    ["水辺", "旅", "海岸", "波"],
  ],
  "snow-path": ["tag-gallery", "雪の小径", 223, 338, ["冬", "雪", "参道"]],
  blossom: ["tag-gallery", "春の花", 508, 338, []],
  "alpine-clouds": [
    "tag-sets/mountains",
    "雲間の峰",
    412,
    350,
    ["山", "稜線", "遠景"],
  ],
  "forest-station": ["tag-sets/mountains", "森の駅", 354, 412, ["旅", "新緑"]],
  "autumn-pass": [
    "tag-sets/mountains",
    "秋色の峠",
    411,
    411,
    ["山", "旅", "稜線"],
  ],
  "two-ridges": [
    "tag-sets/mountains",
    "重なる山並み",
    412,
    352,
    ["山", "稜線", "遠景"],
  ],
  "trail-marker": [
    "tag-sets/mountains",
    "峠の道標",
    350,
    412,
    ["山", "旅", "草原"],
  ],
  "highland-frost": [
    "tag-sets/mountains",
    "霜の高原",
    412,
    374,
    ["山", "冬", "草原"],
  ],
  "evening-hut": [
    "tag-sets/mountains",
    "夕映えの山小屋",
    412,
    362,
    ["山", "夕景", "夕焼け"],
  ],
  "tide-pools": [
    "tag-sets/waterside",
    "潮だまり",
    414,
    414,
    ["水辺", "海岸", "波"],
  ],
  "river-bridge": [
    "tag-sets/waterside",
    "川にかかる橋",
    414,
    350,
    ["水辺", "旅"],
  ],
  "harbor-boats": [
    "tag-sets/waterside",
    "港の小舟",
    414,
    350,
    ["水辺", "旅", "港町"],
  ],
  "mist-falls": [
    "tag-sets/waterside",
    "しぶきの滝",
    350,
    414,
    ["水辺", "新緑"],
  ],
  "blue-inlet": [
    "tag-sets/waterside",
    "青い入り江",
    414,
    350,
    ["水辺", "海岸", "夏"],
  ],
  "golden-reeds": [
    "tag-sets/waterside",
    "金色の葦",
    350,
    414,
    ["水辺", "夕景"],
  ],
  "winter-bay": [
    "tag-sets/waterside",
    "冬の湾",
    414,
    350,
    ["水辺", "冬", "海岸"],
  ],
  "temple-snow": [
    "tag-sets/seasons",
    "雪の寺",
    410,
    355,
    ["冬", "旅", "参道", "雪"],
  ],
  "cherry-canal": [
    "tag-sets/seasons",
    "桜の水路",
    410,
    353,
    ["水辺", "旅", "桜"],
  ],
  "rain-alley": ["tag-sets/seasons", "雨の路地", 360, 410, ["旅"]],
  "lantern-dusk": [
    "tag-sets/seasons",
    "宵の提灯",
    410,
    355,
    ["夕景", "旅", "薄明"],
  ],
  "tea-fields": ["tag-sets/seasons", "茶畑のうねり", 410, 356, ["旅", "新緑"]],
  "bamboo-shadows": ["tag-sets/seasons", "竹林の木陰", 354, 410, ["旅"]],
  "starlit-road": [
    "tag-sets/seasons",
    "星空の一本道",
    410,
    410,
    ["旅", "夜景"],
  ],
} satisfies Record<string, Scene>;

/** Storybook で使う生成画像の名前。 */
export type SamplePhotoName = keyof typeof scenes;

const tagNames = new Set([
  "山",
  "夕景",
  "水辺",
  "旅",
  "冬",
  "プリント候補",
  ...Object.values(scenes).flatMap(([, , , , names]) => names),
]);

/** 画像の story で選べる、未使用のものを含む、作った順のタグ。 */
export const SAMPLE_TAGS = [...tagNames].map((name, index) => ({
  id: `019b0001-0000-7000-8000-${String(index + 1).padStart(12, "0")}`,
  name,
}));

const photo = (
  name: string,
  [directory, title, width, height, names]: Scene,
) => ({
  name,
  title,
  tags: SAMPLE_TAGS.filter((tag) => names.includes(tag.name)),
  deliveryImages: [
    { url: `/media/samples/${directory}/${name}.webp`, width, height },
  ] satisfies [DeliveryImage],
});

/** 画像の名前から見本の画像とタグを返す。 */
export const sampleScene = (name: SamplePhotoName) => photo(name, scenes[name]);

/** 画像の名前から実寸と配信用 URL を返す。 */
export const samplePhoto = (name: SamplePhotoName) =>
  sampleScene(name).deliveryImages;

/** 見本の画像と、それぞれに付けるタグ。 */
export const photoCatalog = Object.entries(scenes).map(([name, scene]) =>
  photo(name, scene),
);
