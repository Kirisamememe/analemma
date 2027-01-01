import { describe, expect, test } from "bun:test";

import { findExclusiveBooleanProps } from "../exclusive-boolean-props";

describe("排他的な boolean props の検出", () => {
  test("JSX で、一方の値がもう一方の否定(x と !x)になっている boolean props を検出すること", () => {
    const findings = findExclusiveBooleanProps([
      {
        path: "apps/admin/src/components/action-list/ui/row.tsx",
        text: `
          type Props = { card?: boolean; framed?: boolean; };
          export const Row = ({ card, framed }: Props) => <div />;
        `,
      },
      {
        path: "apps/admin/src/features/tags/tag-row.tsx",
        text: `
          export const TagRow = ({ pinned }: { pinned: boolean }) => {
            const isFramed = !pinned;
            return <Row card={pinned} framed={isFramed} />;
          };
        `,
      },
    ]);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.pair).toEqual(["card", "framed"]);
  });

  test("コンポーネントの中で同じプレフィックスの class を切り替え、JSX で同時に true にならない組を検出すること", () => {
    const findings = findExclusiveBooleanProps([
      {
        path: "apps/admin/src/components/box/ui/box.tsx",
        text: `
          type Props = { compact?: boolean; spacious?: boolean; };
          export const Box = ({ compact, spacious }: Props) => (
            <div className={merge(compact && "gap-x-2", spacious && "gap-x-6")} />
          );
        `,
      },
      {
        path: "apps/admin/src/features/demo/demo.tsx",
        text: `
          export const Demo = () => (
            <>
              <Box compact />
              <Box spacious />
            </>
          );
        `,
      },
    ]);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.pair).toEqual(["compact", "spacious"]);
  });

  test("制御用と非制御用の boolean props(defaultOpen / isOpen)で、JSX で同時に true にならない組を検出すること", () => {
    const findings = findExclusiveBooleanProps([
      {
        path: "packages/ui/src/primitives/overlays/pop.tsx",
        text: `
          type Props = { defaultOpen?: boolean; isOpen?: boolean; };
          export const Pop = ({ defaultOpen, isOpen }: Props) => <div />;
        `,
      },
      {
        path: "apps/admin/src/features/demo/demo.tsx",
        text: `
          export const Demo = ({ open }: { open: boolean }) => (
            <>
              <Pop defaultOpen />
              <Pop isOpen={open} />
            </>
          );
        `,
      },
    ]);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.pair).toEqual(["defaultOpen", "isOpen"]);
  });

  test("直交する boolean props(同時に true になり得る、または互いに無関係)は誤検出しないこと", () => {
    const findings = findExclusiveBooleanProps([
      {
        path: "apps/admin/src/components/list-filters/ui/chip.tsx",
        text: `
          type Props = { pinned?: boolean; selected?: boolean; isDisabled?: boolean; };
          export const Chip = ({ pinned, selected, isDisabled }: Props) => (
            <button disabled={isDisabled} className={selected ? "bg-primary" : "bg-surface"}>
              {pinned && <span />}
            </button>
          );
        `,
      },
      {
        path: "apps/admin/src/features/demo/demo.tsx",
        text: `
          export const Demo = () => (
            <>
              <Chip pinned selected />
              <Chip isDisabled />
            </>
          );
        `,
      },
    ]);

    expect(findings).toEqual([]);
  });
});
