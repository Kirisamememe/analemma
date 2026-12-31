import { useState } from "react";

import {
  type ChangedField,
  collectChanges,
  type ValuePair,
} from "../changes/logic/changes";
import type { EditorBase, EditorValues } from "../logic/flat-content";
import type { SavedValues } from "./use-saved-values";

import type { ChangedFields, UncommittedInputStore } from "@/components/forms";

/** 保存した値と、フォームの今の値との違いを答える store。 */
export type ChangeTracker = ChangedFields & {
  /** 変えたフィールドを返す。 */
  readonly getChanges: () => readonly ChangedField[];
  /** 比べている、保存した値と今の値を返す。 */
  readonly getPair: () => ValuePair;
  /** 変えたフィールドか、確定前の入力があるかを返す。 */
  readonly hasChanges: () => boolean;
};

/** 違いを調べるのに使う値と store。 */
type Sources = Pick<EditorBase, "fields"> & {
  /** 今の値を持つフォーム。 */
  readonly form: {
    /** フォームの状態。 */
    readonly state: Record<"values", EditorValues>;
    /** 値の変化を知らせる store。 */
    readonly store: {
      /** 変化を購読する。 */
      readonly subscribe: (
        listener: () => void,
      ) => Record<"unsubscribe", () => void>;
    };
  };
  /** 保存した値の store。 */
  readonly saved: SavedValues;
  /** 確定前の入力があるかを尋ねる store。 */
  readonly uncommittedInputs: UncommittedInputStore;
};

const keyOf = (changes: readonly ChangedField[]): string =>
  JSON.stringify(changes.map(({ name, steps }) => [name, steps]));

const createTracker = ({
  fields,
  form,
  saved,
  uncommittedInputs,
}: Sources): ChangeTracker => {
  let compared: ValuePair = { saved: saved.get(), current: saved.get() };
  let changes: readonly ChangedField[] = [];
  let names: ReadonlySet<string> = new Set();

  const read = (): readonly ChangedField[] => {
    const next = { saved: saved.get(), current: form.state.values };

    if (next.saved === compared.saved && next.current === compared.current) {
      return changes;
    }

    compared = next;

    const found = collectChanges(fields, next);

    if (keyOf(found) !== keyOf(changes)) {
      changes = found; // 変えたフィールドが同じ間は同じ配列を返し、一覧を再レンダリングしない
      names = new Set(found.map(({ name }) => name));
    }

    return changes;
  };

  return {
    getChanges: read,
    getPair: () => {
      read();

      return compared;
    },
    hasChanges: () => uncommittedInputs.hasAny() || read().length > 0,
    isChanged: (name) => read().length > 0 && names.has(name),
    subscribe: (listener) => {
      const values = form.store.subscribe(listener);
      const stopSaved = saved.subscribe(listener);
      const stopInputs = uncommittedInputs.subscribe(listener);

      return () => {
        values.unsubscribe();
        stopSaved();
        stopInputs();
      };
    },
  };
};

/** 保存した値と、フォームの今の値との違いを答える store を作る。 */
export const useChangeTracker = (sources: Sources): ChangeTracker => {
  const [tracker] = useState(() => createTracker(sources));

  return tracker;
};
