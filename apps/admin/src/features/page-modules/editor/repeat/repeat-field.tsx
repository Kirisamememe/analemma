import { type ReactNode, useCallback, useRef } from "react";

import { type FieldDefinition, REPEAT_MAX_ITEMS } from "@analemma/contract";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";

import { Branch } from "../../ui/branch";
import type { ContentFieldsProps } from "../content-fields";
import { toFlatContent } from "../logic/flat-content";
import {
  addRepeatItem,
  collectRepeatKeys,
  isRepeatFull,
  moveRepeatItem,
  removeRepeatItem,
  type RepeatChange,
  type RepeatFocus,
  repeatFocusKey,
} from "../logic/repeat-items";
import { RepeatItem } from "./repeat-item";

import { useTranslate } from "@/i18n/use-translate";

type RepeatFieldProps = Pick<
  ContentFieldsProps,
  "form" | "changed" | "errors"
> & {
  /** repeat の定義。 */
  definition: Extract<
    FieldDefinition,
    Record<"fields", readonly FieldDefinition[]>
  >;
  /** repeat の場所。 */
  path: string;
  /** 各要素の項目を描く関数。 */
  children: (path: string, label: string) => ReactNode;
};

/** ID ごとに項目を描き、追加・削除・並べ替えを扱う。 */
export const RepeatField = ({
  form,
  path,
  definition,
  changed,
  errors,
  children,
}: RepeatFieldProps): ReactNode => {
  const t = useTranslate();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const name = `items.${path}` as const;

  const remember = useCallback(
    (focus: RepeatFocus) => (element: HTMLButtonElement | null) => {
      const key = repeatFocusKey(focus);

      if (element === null) buttons.current.delete(key);
      else buttons.current.set(key, element);
    },
    [],
  );

  const apply = useCallback(
    (change: RepeatChange | undefined) => {
      if (change === undefined) return;

      form.setFieldValue(name, change.ids);
      changed("content." + path);
      requestAnimationFrame(() =>
        buttons.current.get(repeatFocusKey(change.focus))?.focus(),
      );
    },
    [form, name, changed, path],
  );

  const onMove = useCallback(
    (id: string, direction: -1 | 1) => {
      apply(moveRepeatItem(form.getFieldValue(name), { id, direction }));
    },
    [apply, form, name],
  );

  const onRemove = useCallback(
    (id: string) => {
      const change = removeRepeatItem(form.getFieldValue(name), id);

      if (change === undefined) return;

      const stale = collectRepeatKeys(form.state.values, { path, id });

      apply(change);

      for (const key of stale.content) {
        form.deleteField(`content.${key}`);
      }

      for (const key of stale.items) {
        form.deleteField(`items.${key}`);
      }
    },
    [apply, form, name, path],
  );

  const add = (ids: readonly string[]): void => {
    const id = crypto.randomUUID();
    const change = addRepeatItem(ids, id);

    if (change === undefined) return;

    const added = toFlatContent(definition.fields, {
      nextId: () => crypto.randomUUID(),
      prefix: path + "/" + id + "/",
    });

    for (const [key, value] of Object.entries(added.content)) {
      form.setFieldValue(`content.${key}`, value);
    }

    for (const [key, value] of Object.entries(added.items)) {
      form.setFieldValue(`items.${key}`, value);
    }

    apply(change);
  };

  return (
    <form.Field name={name}>
      {(field) => {
        const ids = field.state.value;

        return (
          <>
            {ids.map((id, index) => (
              <RepeatItem
                key={id}
                id={id}
                path={path}
                label={definition.label}
                position={index + 1}
                isLast={index === ids.length - 1}
                error={errors["content." + path + "/" + id]}
                onMove={onMove}
                onRemove={onRemove}
                remember={remember}
              >
                {children}
              </RepeatItem>
            ))}
            <Branch
              parent="repeat"
              target="add"
              isLast
              note={
                isRepeatFull(ids)
                  ? t("pageModuleEditor.addLimit", { limit: REPEAT_MAX_ITEMS })
                  : undefined
              }
            >
              <Button
                ref={remember("add")}
                size="sm"
                tone="secondary"
                isDisabled={isRepeatFull(ids)}
                onPress={() => {
                  add(ids);
                }}
              >
                <Icon name="plus" size="md" weight="bold" />
                {t("pageModuleEditor.add", { label: definition.label })}
              </Button>
            </Branch>
          </>
        );
      }}
    </form.Field>
  );
};
