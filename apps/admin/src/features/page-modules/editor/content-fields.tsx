import { memo, type ReactNode } from "react";

import {
  type FieldDefinition,
  longTextValue,
  textValue,
  urlValue,
} from "@analemma/contract";

import { Branch } from "../ui/branch";
import { FieldAnchor } from "../ui/editor/field-anchor";
import { ArticleCollectionField } from "./article-collection-field";
import { BoundContentGroup } from "./bound-content-group";
import { ContentImageField } from "./content-image-field";
import type { EditorField, EditorForm } from "./hooks/use-editor-form";
import { fieldAnchorId } from "./logic/field-anchor";
import { RepeatField } from "./repeat/repeat-field";

import { createFieldGuide } from "@/components/forms/logic/field-guide";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 同じ段にあるフィールドに渡す値。 */
export type ContentFieldsProps = {
  /** フィールドの定義。 */
  fields: readonly FieldDefinition[];
  /** 親の場所。 */
  prefix: string;
  /** フィールドを登録するフォーム。 */
  form: EditorForm;
  /** ここまでの group と repeat の要素名。 */
  parentLabel?: string;
  /** 値の変更を知らせる関数。 */
  changed: (name: string) => void;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** group の直下のフィールドか。 */
  inGroup?: boolean;
};

/** 入力欄のレンダリングに要る、フィールドの定義と文言。 */
type InputOptions = {
  /** エラーを購読するフィールドの場所。 */
  readonly name: string;
  /** フィールドの定義。 */
  readonly definition: Exclude<
    FieldDefinition,
    Record<"fields", readonly FieldDefinition[]>
  >;
  /** 操作するフィールドと、そこまでの group や repeat の要素名。 */
  readonly target: string;
  /** 固定タグを管理する画面の行き先。 */
  readonly manageTagsHref: string;
  /** テキスト系の各フィールドの補足。 */
  readonly guides: {
    /** 短いテキストのフィールドの補足。 */
    readonly text: string | undefined;
    /** 長いテキストのフィールドの補足。 */
    readonly longText: string | undefined;
    /** URL のフィールドの補足。 */
    readonly url: string | undefined;
  };
};

const drawInput = (
  field: EditorField,
  { name, definition, target, manageTagsHref, guides }: InputOptions,
): ReactNode => {
  const required = definition.optional !== true;
  const { label } = definition;

  switch (definition.type) {
    case "text":
      return (
        <field.TextField
          description={guides.text}
          label={label}
          isRequired={required}
        />
      );
    case "image":
      return (
        <ContentImageField
          name={name}
          label={label}
          required={required}
          target={target}
          value={
            typeof field.state.value === "string" ? field.state.value : null
          }
          onChange={field.handleChange}
        />
      );
    case "articleCollection":
      return (
        <ArticleCollectionField
          name={name}
          label={label}
          required={required}
          target={target}
          manageTagsHref={manageTagsHref}
          value={
            typeof field.state.value === "string" ? field.state.value : null
          }
          onChange={field.handleChange}
        />
      );
    case "url":
      return (
        <field.TextField
          description={guides.url}
          isRequired={required}
          label={label}
        />
      );
    case "longText":
      return (
        <field.TextArea
          description={guides.longText}
          label={label}
          isRequired={required}
        />
      );
    case "number":
      return <field.NumberField label={label} isRequired={required} />;
    case "boolean":
      return <field.Checkbox label={label} />;
    case "date":
      return <field.DateField label={label} isRequired={required} />;
    case "select":
      return (
        <field.Select
          label={label}
          isRequired={required}
          options={definition.options}
        />
      );
  }
};

const ContentFieldsContent = ({
  fields,
  prefix,
  form,
  changed,
  manageTagsHref,
  parentLabel = "",
  inGroup = false,
}: ContentFieldsProps): ReactNode => {
  const t = useTranslate();
  const guide = createFieldGuide(t, useLocale());

  const guides = {
    text: guide(textValue),
    longText: guide(longTextValue),
    url: guide(urlValue.in, { hint: t("pageModuleEditor.guide.url") }),
  };

  const target = (label: string) =>
    parentLabel === "" ? label : parentLabel + " / " + label;

  const draw = (definition: FieldDefinition): ReactNode => {
    const path = prefix + definition.key;
    const name = `content.${path}` as const;

    if ("fields" in definition) {
      const nested = (parent: string, label?: string) => (
        <ContentFields
          fields={definition.fields}
          prefix={parent + "/"}
          parentLabel={target(label ?? definition.label)}
          form={form}
          changed={changed}
          manageTagsHref={manageTagsHref}
          inGroup={definition.type === "group"}
        />
      );

      return (
        <FieldAnchor id={fieldAnchorId(name)} key={path}>
          <BoundContentGroup
            name={name}
            inGroup={inGroup}
            kind={definition.type}
            label={definition.label}
          >
            {definition.type === "group" ? (
              nested(path)
            ) : (
              <RepeatField
                form={form}
                path={path}
                definition={definition}
                changed={changed}
              >
                {nested}
              </RepeatField>
            )}
          </BoundContentGroup>
        </FieldAnchor>
      );
    }

    const label = definition.label;

    return (
      <FieldAnchor id={fieldAnchorId(name)} key={path}>
        <form.AppField
          name={name}
          listeners={{
            onChange: () => {
              changed(name);
            },
          }}
        >
          {(field) =>
            drawInput(field, {
              name,
              definition,
              target: target(label),
              manageTagsHref,
              guides,
            })
          }
        </form.AppField>
      </FieldAnchor>
    );
  };

  return fields.map((definition, index) => {
    const element = draw(definition);

    if (!inGroup) return element;

    const isLast = index === fields.length - 1;

    return (
      <Branch
        key={prefix + definition.key}
        isLast={isLast}
        parent="group"
        target={"fields" in definition ? "heading" : "field"}
      >
        {element}
      </Branch>
    );
  });
};

/** 定義の順に、中身の各フィールドをレンダリングする。 */
export const ContentFields = memo(ContentFieldsContent); // repeat の要素を動かしても、中の repeat を再レンダリングしない
