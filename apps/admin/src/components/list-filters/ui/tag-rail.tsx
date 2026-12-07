import {
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";

import { Cluster } from "@analemma/ui/layout/cluster";
import { merge } from "@analemma/ui/merge";
import { Button } from "@analemma/ui/primitives/button";
import { Fieldset } from "@analemma/ui/primitives/form-fields";
import { Popover, Tooltip } from "@analemma/ui/primitives/overlays";

const pixels = (value: string): number => Number(value.replace("px", "")) || 0;

type Props = {
  /** Popover を開くボタンの名前。 */
  moreLabel: string;
  /** 全タグを表示するボタンの名前。 */
  expandLabel: string;
  /** タグを一行に戻すボタンの名前。 */
  collapseLabel: string;
  /** 絞り込み欄の名前。 */
  title: string;
  /** Popover に表示する候補。 */
  options: ReactNode;
  /** 管理画面で決めた順のチップ。 */
  chips: readonly ReactElement[];
};

const chipClassName = "max-w-full shrink-0 *:max-w-full @max-sm:*:px-2";

/** 先頭の一行からタグを選び、収まらないタグをその場で展開できる欄。 */
export const TagRail = ({
  options,
  moreLabel,
  expandLabel,
  collapseLabel,
  title,
  chips,
}: Props): ReactNode => {
  const id = useId();
  const actions = useRef<HTMLDivElement>(null);
  const rest = useRef<HTMLFieldSetElement>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const toggleLabel = expanded ? collapseLabel : expandLabel;
  const cut = limit ?? chips.length;

  const attach = (row: HTMLElement | null) => {
    const menu = actions.current;
    const tail = rest.current;

    if (!row || !menu || !tail) return;

    const cells = () => [
      ...Array.from(row.children).filter((el) => el !== menu && el !== tail),
      ...tail.children,
    ];

    const measure = () => {
      const style = getComputedStyle(row);

      const padding =
        pixels(style.paddingInlineStart) + pixels(style.paddingInlineEnd);

      const width = row.getBoundingClientRect().width - padding;

      if (width <= 0) return;

      const gap = pixels(style.columnGap);

      const available = width - menu.getBoundingClientRect().width - gap;
      let used = 0;
      let firstRow = 0;

      for (const item of cells()) {
        used += item.getBoundingClientRect().width + (used > 0 ? gap : 0);

        if (used <= available) firstRow++;
      }

      const fits = used <= width;
      setLimit(fits ? null : firstRow);

      if (fits) setExpanded(false);
    };

    const observer = new ResizeObserver(measure);

    const observe = () => {
      observer.disconnect();
      observer.observe(row);
      observer.observe(menu);

      for (const item of cells()) observer.observe(item);

      measure();
    };

    const changes = new MutationObserver(observe);
    changes.observe(row, { childList: true });
    changes.observe(tail, { childList: true });
    observe();

    return () => {
      changes.disconnect();
      observer.disconnect();
    };
  };

  return (
    <Cluster
      as="section"
      aria-label={title}
      gap={2}
      ref={attach}
      wrap={expanded}
      className={merge(
        "relative -mx-1 min-w-0 p-1 @max-sm:gap-1",
        !expanded && "overflow-x-clip",
      )}
    >
      {chips.slice(0, cut).map((tag) => (
        <Cluster
          key={tag.key}
          as="span"
          className={merge(chipClassName)}
          gap={0}
          inline
          wrap={false}
        >
          {tag}
        </Cluster>
      ))}
      <div
        ref={actions}
        className={merge(
          "ms-auto inline-flex shrink-0 items-center gap-1",
          limit === null && "invisible absolute inset-e-0 top-0",
        )}
        inert={limit === null}
        aria-hidden={limit === null || undefined}
      >
        <Popover
          label={title}
          placement="bottom start"
          trigger={
            <Button
              aria-label={moreLabel}
              icon="ellipsis"
              size="sm"
              tone="quiet"
            />
          }
        >
          {options}
        </Popover>
        <Tooltip label={toggleLabel}>
          <Button
            size="sm"
            tone="quiet"
            icon={expanded ? "chevron-up" : "chevron-down"}
            aria-label={toggleLabel}
            aria-controls={id}
            aria-expanded={expanded}
            onPress={() => {
              setExpanded(!expanded);
            }}
          />
        </Tooltip>
      </div>
      <Fieldset
        aria-hidden={!expanded || undefined}
        aria-label={moreLabel}
        className="contents"
        id={id}
        inert={!expanded}
        ref={rest}
      >
        {chips.slice(cut).map((tag) => (
          <Cluster
            key={tag.key}
            as="span"
            gap={0}
            inline
            wrap={false}
            className={merge(
              chipClassName,
              !expanded && "invisible absolute inset-s-0 top-0",
            )}
          >
            {tag}
          </Cluster>
        ))}
      </Fieldset>
    </Cluster>
  );
};
