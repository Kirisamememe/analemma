import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, type ReactNode, useState } from "react";

import { UploadImageFields } from "@/features/images/upload/selected-image/upload-image-fields";

type ExampleProps = Pick<
  ComponentProps<typeof UploadImageFields>,
  "values" | "isReadOnly"
>;

const ImageFieldsExample = ({
  values: initial,
  isReadOnly,
}: ExampleProps): ReactNode => {
  const [values, setValues] = useState(initial);

  return (
    <UploadImageFields
      values={values}
      isReadOnly={isReadOnly}
      onChange={(changes) => {
        setValues((current) => ({ ...current, ...changes }));
      }}
    />
  );
};

const meta = {
  title: "features/images/UploadImageFields",
  component: ImageFieldsExample,
  args: {
    values: { title: "", description: "" },
    isReadOnly: false,
  },
  parameters: { stage: "fill", contentLang: null },
} satisfies Meta<typeof ImageFieldsExample>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Editable: Story = {};

export const Saving: Story = {
  args: {
    isReadOnly: true,
    values: { title: "朝の海", description: "水平線に霧が残る" },
  },
};
