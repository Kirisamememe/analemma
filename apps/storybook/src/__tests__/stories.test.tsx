import { composeStories, setProjectAnnotations } from "@storybook/react-vite";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { readdir } from "node:fs/promises";
import type { ComponentType } from "react";

import { findFieldGuidesWithPeriods } from "@analemma/admin/test-setup/field-guide";

import preview from "../../.storybook/preview";
import * as collectionsActionList from "../components/action-list/ui/action-list.stories";
import * as collectionsTransitionItem from "../components/action-list/ui/transition-item.stories";
import * as componentsDashedButton from "../components/actions/ui/dashed-button.stories";
import * as componentsBlockingStatusDialog from "../components/blocking-status/ui/status-dialog.stories";
import * as componentsConfirmDialog from "../components/confirm-dialog/ui/confirm-dialog.stories";
import * as componentsFormFields from "../components/forms/form-fields.stories";
import * as componentsForm from "../components/forms/form.stories";
import * as componentsSubmitting from "../components/forms/submitting.stories";
import * as featuresImagesSection from "../components/images/images-section.stories";
import * as imageFieldPanel from "../components/images/ui/field/image-field-panel.stories";
import * as imageRadio from "../components/images/ui/image-radio.stories";
import * as featuresImagesImageRows from "../components/images/ui/image-rows.stories";
import * as imageThumbnail from "../components/images/ui/image-thumbnail.stories";
import * as mediaLabel from "../components/images/ui/media-label.stories";
import * as filterPopover from "../components/list-filters/filter-popover.stories";
import * as tagFilter from "../components/list-filters/tag-filter.stories";
import * as countBadge from "../components/list-filters/ui/count-badge.stories";
import * as filterBandSkeleton from "../components/list-filters/ui/filter-band-skeleton.stories";
import * as tagRailError from "../components/list-filters/ui/tag-rail/tag-rail-error.stories";
import * as tagControls from "../components/list-filters/ui/tag-rail/tag-rail.stories";
import * as patternsPageHeader from "../components/page-header/ui/page-header.stories";
import * as componentsPasskeyNameField from "../components/passkey-name-field.stories";
import * as componentsQueryContent from "../components/query-content.stories";
import * as primitivesAppLogo from "../components/shell/ui/app-logo.stories";
import * as layoutAppShell from "../components/shell/ui/app-shell.stories";
import * as componentsShellNavDrawer from "../components/shell/ui/nav/nav-drawer.stories";
import * as componentsShellNavItem from "../components/shell/ui/nav/nav-item.stories";
import * as componentsShellNavSelect from "../components/shell/ui/nav/nav-select.stories";
import * as shellPageContainer from "../components/shell/ui/page-container.stories";
import * as layoutPageTransition from "../components/shell/ui/page-transition.stories";
import * as patternsSideNav from "../components/shell/ui/side-nav.stories";
import * as componentsEmptyState from "../components/states/ui/empty-state.stories";
import * as patternsErrorState from "../components/states/ui/error-state.stories";
import * as patternsLoadingState from "../components/states/ui/loading-state.stories";
import * as refreshNotice from "../components/states/ui/refresh-notice.stories";
import * as patternsStatePanel from "../components/states/ui/state-panel.stories";
import * as tagSearchField from "../components/tags/tag-search-field.stories";
import * as assignedTag from "../components/tags/ui/assigned-tag.stories";
import * as imageTagPopoverBody from "../components/tags/ui/tag-popover-body.stories";
import * as tagSuggestions from "../components/tags/ui/tag-suggestion.stories";
import * as articlePreview from "../features/articles/preview/article-preview.stories";
import * as articleList from "../features/articles/ui/article-list.stories";
import * as draftShelf from "../features/articles/ui/drafts/draft-shelf.stories";
import * as featuresDeployTokensCopyButton from "../features/deploy-tokens/ui/copy-button.stories";
import * as featuresDeployTokensTokenValue from "../features/deploy-tokens/ui/token-value.stories";
import * as featuresImagesImageDetail from "../features/images/detail/image-detail.stories";
import * as featuresImagesColumnInfoList from "../features/images/ui/info/column-info-list.stories";
import * as featuresImagesStackedInfoList from "../features/images/ui/info/stacked-info-list.stories";
import * as featuresImagesImageCarousel from "../features/images/ui/upload/image-carousel.stories";
import * as UploadImageStatusStories from "../features/images/ui/upload/upload-image-status.stories";
import * as featuresImagesUploadNotice from "../features/images/ui/upload/upload-notice.stories";
import * as UploadProblemStories from "../features/images/ui/upload/upload-problem.stories";
import * as featuresImagesImageViewer from "../features/images/ui/viewer/image-viewer.stories";
import * as uploadImageFields from "../features/images/upload/selected-image/upload-image-fields.stories";
import * as UploadFileInputStories from "../features/images/upload/upload-file-input.stories";
import * as uploadLeaveDialog from "../features/images/upload/upload-leave-dialog.stories";
import * as featuresPageModulesContentGroup from "../features/page-modules/ui/content-group.stories";
import * as pageModuleKindGuide from "../features/page-modules/ui/kind-guide.stories";
import * as unpinBlockedDialog from "../features/tags/dialogs/unpin-blocked-dialog.stories";
import * as routesArticlesPage from "../routes/articles/articles-page.stories";
import * as routesEditArticlePage from "../routes/articles/edit-article-page.stories";
import * as routesEnrollPage from "../routes/auth/enroll-page.stories";
import * as routesLoginPage from "../routes/auth/login-page.stories";
import * as routesDeployTokensPage from "../routes/deploy-tokens/deploy-tokens-page.stories";
import * as routesImagesPage from "../routes/images/images-page.stories";
import * as routesImageViewerPage from "../routes/images/viewer/image-viewer-page.stories";
import * as routesPageModuleEditor from "../routes/page-modules/page-module-editor.stories";
import * as routesPageModulesPage from "../routes/page-modules/page-modules-page.stories";
import * as routesSecurityPage from "../routes/security-page.stories";
import * as routesTagsPage from "../routes/tags/tags-page.stories";
import * as layoutCenter from "../ui/layout/center.stories";
import * as layoutGrid from "../ui/layout/grid.stories";
import * as layoutHStack from "../ui/layout/h-stack.stories";
import * as layoutOverlay from "../ui/layout/overlay.stories";
import * as layoutVStack from "../ui/layout/v-stack.stories";
import * as layoutZStack from "../ui/layout/z-stack.stories";
import * as primitivesBadge from "../ui/primitives/badge.stories";
import * as primitivesButton from "../ui/primitives/button/button.stories";
import * as primitivesPressable from "../ui/primitives/button/pressable.stories";
import * as primitivesReorderableList from "../ui/primitives/collections/reorderable-list.stories";
import * as primitivesFileTrigger from "../ui/primitives/file-trigger.stories";
import * as checkboxList from "../ui/primitives/form-fields/choices/checkbox-list.stories";
import * as primitivesCheckbox from "../ui/primitives/form-fields/choices/checkbox.stories";
import * as radioList from "../ui/primitives/form-fields/choices/radio-list.stories";
import * as primitivesSelect from "../ui/primitives/form-fields/choices/select/select.stories";
import * as primitivesDateField from "../ui/primitives/form-fields/date/date-field.stories";
import * as primitivesDateTimeField from "../ui/primitives/form-fields/date/date-time-field.stories";
import * as primitivesFieldset from "../ui/primitives/form-fields/fieldset.stories";
import * as primitivesLabel from "../ui/primitives/form-fields/label.stories";
import * as primitivesLegend from "../ui/primitives/form-fields/legend.stories";
import * as primitivesNumberField from "../ui/primitives/form-fields/number/number-field.stories";
import * as primitivesTextArea from "../ui/primitives/form-fields/text-area.stories";
import * as primitivesTextField from "../ui/primitives/form-fields/text-field.stories";
import * as primitivesTextInput from "../ui/primitives/form-fields/text-input.stories";
import * as primitivesForm from "../ui/primitives/form.stories";
import * as primitivesIcon from "../ui/primitives/graphics/icon.stories";
import * as primitivesSkeleton from "../ui/primitives/graphics/skeleton.stories";
import * as primitivesSpinner from "../ui/primitives/graphics/spinner.stories";
import * as primitivesInertScope from "../ui/primitives/inert-scope.stories";
import * as primitivesLink from "../ui/primitives/navigation/link.stories";
import * as primitivesNavigationProgress from "../ui/primitives/navigation/navigation-progress.stories";
import * as primitivesScrollView from "../ui/primitives/navigation/scroll/scroll-view.stories";
import * as primitivesNotice from "../ui/primitives/notice.stories";
import * as primitivesDialogFrame from "../ui/primitives/overlays/dialog/dialog-frame.stories";
import * as primitivesDialog from "../ui/primitives/overlays/dialog/dialog.stories";
import * as primitivesFocusScope from "../ui/primitives/overlays/focus-scope.stories";
import * as primitivesModal from "../ui/primitives/overlays/modal/modal.stories";
import * as primitivesOverlayLayer from "../ui/primitives/overlays/overlay-layer.stories";
import * as actionMenu from "../ui/primitives/overlays/popover/action-menu.stories";
import * as menuButton from "../ui/primitives/overlays/popover/menu-button.stories";
import * as popover from "../ui/primitives/overlays/popover/popover.stories";
import * as primitivesSheetFrame from "../ui/primitives/overlays/sheet/sheet-frame.stories";
import * as primitivesSheet from "../ui/primitives/overlays/sheet/sheet.stories";
import * as primitivesToast from "../ui/primitives/overlays/toast/toast.stories";
import * as primitivesTooltip from "../ui/primitives/overlays/tooltip.stories";
import * as primitivesRefAnchor from "../ui/primitives/ref-anchor.stories";
import * as primitivesSeparator from "../ui/primitives/separator.stories";
import * as primitivesVisuallyHidden from "../ui/primitives/visually-hidden.stories";
import * as specimensColors from "../ui/specimens/colors.stories";
import * as specimensTypography from "../ui/specimens/typography.stories";
import * as typographyHeading from "../ui/typography/heading.stories";
import * as typographyText from "../ui/typography/text.stories";

const MODULES = {
  "components/list-filters/filter-popover.stories.tsx": filterPopover,
  "features/articles/preview/article-preview.stories.tsx": articlePreview,
  "features/articles/ui/article-list.stories.tsx": articleList,
  "features/articles/ui/drafts/draft-shelf.stories.tsx": draftShelf,
  "ui/primitives/form-fields/choices/checkbox-list.stories.tsx": checkboxList,
  "ui/primitives/overlays/popover/action-menu.stories.ts": actionMenu,
  "ui/primitives/overlays/popover/menu-button.stories.ts": menuButton,
  "ui/primitives/overlays/popover/popover.stories.tsx": popover,
  "ui/primitives/form-fields/choices/radio-list.stories.tsx": radioList,
  "components/tags/tag-search-field.stories.tsx": tagSearchField,
  "features/tags/dialogs/unpin-blocked-dialog.stories.tsx": unpinBlockedDialog,
  "routes/tags/tags-page.stories.ts": routesTagsPage,
  "components/tags/ui/assigned-tag.stories.ts": assignedTag,
  "components/tags/ui/tag-popover-body.stories.tsx": imageTagPopoverBody,
  "ui/primitives/navigation/scroll/scroll-view.stories.tsx":
    primitivesScrollView,
  "components/list-filters/ui/count-badge.stories.ts": countBadge,
  "components/list-filters/ui/filter-band-skeleton.stories.ts":
    filterBandSkeleton,
  "components/images/ui/media-label.stories.ts": mediaLabel,
  "components/images/ui/field/image-field-panel.stories.ts": imageFieldPanel,
  "components/forms/form.stories.tsx": componentsForm,
  "components/forms/form-fields.stories.tsx": componentsFormFields,
  "components/forms/submitting.stories.tsx": componentsSubmitting,
  "components/query-content.stories.tsx": componentsQueryContent,
  "components/passkey-name-field.stories.ts": componentsPasskeyNameField,
  "features/deploy-tokens/ui/copy-button.stories.ts":
    featuresDeployTokensCopyButton,
  "features/deploy-tokens/ui/token-value.stories.ts":
    featuresDeployTokensTokenValue,
  "components/states/ui/refresh-notice.stories.tsx": refreshNotice,
  "features/page-modules/ui/content-group.stories.tsx":
    featuresPageModulesContentGroup,
  "features/images/upload/selected-image/upload-image-fields.stories.tsx":
    uploadImageFields,
  "features/images/upload/upload-leave-dialog.stories.tsx": uploadLeaveDialog,
  "features/images/detail/image-detail.stories.tsx": featuresImagesImageDetail,
  "components/images/images-section.stories.tsx": featuresImagesSection,
  "features/images/ui/upload/upload-notice.stories.ts":
    featuresImagesUploadNotice,
  "features/images/ui/upload/image-carousel.stories.tsx":
    featuresImagesImageCarousel,
  "components/images/ui/image-radio.stories.tsx": imageRadio,
  "components/images/ui/image-thumbnail.stories.ts": imageThumbnail,
  "components/images/ui/image-rows.stories.tsx": featuresImagesImageRows,
  "features/images/ui/viewer/image-viewer.stories.tsx":
    featuresImagesImageViewer,
  "components/tags/ui/tag-suggestion.stories.ts": tagSuggestions,
  "components/list-filters/tag-filter.stories.tsx": tagFilter,
  "components/list-filters/ui/tag-rail/tag-rail.stories.tsx": tagControls,
  "components/list-filters/ui/tag-rail/tag-rail-error.stories.tsx":
    tagRailError,
  "features/images/ui/info/column-info-list.stories.ts":
    featuresImagesColumnInfoList,
  "features/images/ui/info/stacked-info-list.stories.ts":
    featuresImagesStackedInfoList,
  "features/images/upload/upload-file-input.stories.ts": UploadFileInputStories,
  "features/images/ui/upload/upload-image-status.stories.ts":
    UploadImageStatusStories,
  "features/images/ui/upload/upload-problem.stories.ts": UploadProblemStories,
  "routes/auth/enroll-page.stories.ts": routesEnrollPage,
  "routes/auth/login-page.stories.ts": routesLoginPage,
  "routes/security-page.stories.ts": routesSecurityPage,
  "routes/deploy-tokens/deploy-tokens-page.stories.ts": routesDeployTokensPage,
  "routes/page-modules/page-module-editor.stories.ts": routesPageModuleEditor,
  "routes/page-modules/page-modules-page.stories.ts": routesPageModulesPage,
  "routes/images/viewer/image-viewer-page.stories.ts": routesImageViewerPage,
  "routes/images/images-page.stories.ts": routesImagesPage,
  "routes/articles/articles-page.stories.ts": routesArticlesPage,
  "routes/articles/edit-article-page.stories.ts": routesEditArticlePage,
  "components/shell/ui/app-shell.stories.tsx": layoutAppShell,
  "ui/layout/center.stories.tsx": layoutCenter,
  "components/shell/ui/page-container.stories.tsx": shellPageContainer,
  "ui/layout/grid.stories.tsx": layoutGrid,
  "ui/layout/h-stack.stories.tsx": layoutHStack,
  "ui/layout/overlay.stories.tsx": layoutOverlay,
  "ui/typography/heading.stories.ts": typographyHeading,
  "components/shell/ui/page-transition.stories.tsx": layoutPageTransition,
  "features/page-modules/ui/kind-guide.stories.ts": pageModuleKindGuide,
  "components/action-list/ui/action-list.stories.tsx": collectionsActionList,
  "ui/layout/v-stack.stories.tsx": layoutVStack,
  "ui/layout/z-stack.stories.tsx": layoutZStack,
  "ui/typography/text.stories.ts": typographyText,
  "components/states/ui/empty-state.stories.tsx": componentsEmptyState,
  "components/states/ui/error-state.stories.tsx": patternsErrorState,
  "components/states/ui/loading-state.stories.ts": patternsLoadingState,
  "components/states/ui/state-panel.stories.tsx": patternsStatePanel,
  "components/page-header/ui/page-header.stories.tsx": patternsPageHeader,
  "components/shell/ui/side-nav.stories.tsx": patternsSideNav,
  "components/actions/ui/dashed-button.stories.tsx": componentsDashedButton,
  "ui/primitives/badge.stories.ts": primitivesBadge,
  "ui/primitives/button/button.stories.tsx": primitivesButton,
  "ui/primitives/button/pressable.stories.tsx": primitivesPressable,
  "ui/primitives/file-trigger.stories.tsx": primitivesFileTrigger,
  "ui/primitives/form.stories.tsx": primitivesForm,
  "ui/primitives/notice.stories.ts": primitivesNotice,
  "ui/primitives/inert-scope.stories.tsx": primitivesInertScope,
  "ui/primitives/ref-anchor.stories.ts": primitivesRefAnchor,
  "ui/primitives/separator.stories.tsx": primitivesSeparator,
  "ui/primitives/visually-hidden.stories.tsx": primitivesVisuallyHidden,
  "ui/primitives/collections/reorderable-list.stories.tsx":
    primitivesReorderableList,
  "components/action-list/ui/transition-item.stories.tsx":
    collectionsTransitionItem,
  "ui/primitives/form-fields/choices/checkbox.stories.tsx": primitivesCheckbox,
  "ui/primitives/form-fields/choices/select/select.stories.tsx":
    primitivesSelect,
  "ui/primitives/form-fields/date/date-field.stories.tsx": primitivesDateField,
  "ui/primitives/form-fields/date/date-time-field.stories.tsx":
    primitivesDateTimeField,
  "ui/primitives/form-fields/fieldset.stories.tsx": primitivesFieldset,
  "ui/primitives/form-fields/label.stories.tsx": primitivesLabel,
  "ui/primitives/form-fields/legend.stories.tsx": primitivesLegend,
  "ui/primitives/form-fields/number/number-field.stories.tsx":
    primitivesNumberField,
  "ui/primitives/form-fields/text-area.stories.tsx": primitivesTextArea,
  "ui/primitives/form-fields/text-field.stories.ts": primitivesTextField,
  "ui/primitives/form-fields/text-input.stories.ts": primitivesTextInput,
  "components/shell/ui/app-logo.stories.ts": primitivesAppLogo,
  "ui/primitives/graphics/icon.stories.tsx": primitivesIcon,
  "ui/primitives/graphics/skeleton.stories.ts": primitivesSkeleton,
  "ui/primitives/graphics/spinner.stories.tsx": primitivesSpinner,
  "ui/primitives/navigation/link.stories.ts": primitivesLink,
  "components/shell/ui/nav/nav-drawer.stories.tsx": componentsShellNavDrawer,
  "components/shell/ui/nav/nav-item.stories.tsx": componentsShellNavItem,
  "components/shell/ui/nav/nav-select.stories.tsx": componentsShellNavSelect,
  "ui/primitives/navigation/navigation-progress.stories.ts":
    primitivesNavigationProgress,
  "ui/primitives/overlays/dialog/dialog.stories.tsx": primitivesDialog,
  "ui/primitives/overlays/dialog/dialog-frame.stories.tsx":
    primitivesDialogFrame,
  "components/blocking-status/ui/status-dialog.stories.tsx":
    componentsBlockingStatusDialog,
  "components/confirm-dialog/ui/confirm-dialog.stories.tsx":
    componentsConfirmDialog,
  "ui/primitives/overlays/modal/modal.stories.tsx": primitivesModal,
  "ui/primitives/overlays/focus-scope.stories.tsx": primitivesFocusScope,
  "ui/primitives/overlays/overlay-layer.stories.tsx": primitivesOverlayLayer,
  "ui/primitives/overlays/sheet/sheet-frame.stories.tsx": primitivesSheetFrame,
  "ui/primitives/overlays/sheet/sheet.stories.tsx": primitivesSheet,
  "ui/primitives/overlays/toast/toast.stories.tsx": primitivesToast,
  "ui/primitives/overlays/tooltip.stories.tsx": primitivesTooltip,
  "ui/specimens/colors.stories.ts": specimensColors,
  "ui/specimens/typography.stories.ts": specimensTypography,
};

const STORY_FILE = /\.stories\.tsx?$/v;

setProjectAnnotations(preview);

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute("lang");
  delete document.documentElement.dataset["theme"];
});

const STORIES = Object.entries(MODULES).flatMap(([file, module]) =>
  Object.entries<ComponentType>(composeStories(module)).map(
    ([name, Story]) => ({
      file,
      name,
      Story,
    }),
  ),
);

describe("story", () => {
  test("src の story のファイルを、どれも描く対象に入れている", async () => {
    const files = await readdir(new URL("..", import.meta.url), {
      recursive: true,
    });

    expect(
      Object.values(MODULES).filter(
        (module) => Object.keys(composeStories(module)).length === 0,
      ),
    ).toEqual([]);
    expect(files.filter((path) => STORY_FILE.test(path)).toSorted()).toEqual(
      Object.keys(MODULES).toSorted(),
    );
  });

  test("ツールバーの配色と言語を、html の属性と部品の訳に渡す(見本の文の言語は lang に残す)", () => {
    const { WithDescription } = composeStories(componentsPasskeyNameField, {
      initialGlobals: { theme: "dark", locale: "zh-Hans" },
    });

    render(<WithDescription />);

    expect(document.documentElement.dataset["theme"]).toBe("dark");
    expect(document.documentElement.lang).toBe("ja");
    expect(screen.getByRole("textbox", { name: "通行密钥名称" })).toBeDefined();
  });

  test("Toast の Stacked は、開いた時点で3つの知らせが見える", async () => {
    const { Stacked } = composeStories(primitivesToast);

    render(<Stacked />);
    await screen.findByText("本文を保存しました。");

    expect(screen.getAllByRole("alert")).toHaveLength(3);
  });

  test.each(STORIES)(
    "$file の $name を、誤りを出さずに描ける",
    async ({ Story }) => {
      const errors = spyOn(console, "error");

      try {
        const { container } = render(<Story />);

        await act(async () => {
          await new Promise((resolve) => {
            setTimeout(resolve, 50);
          });
        });

        expect(
          findFieldGuidesWithPeriods(
            document.body,
            document.documentElement.lang,
          ),
        ).toEqual([]);
        expect(container.childElementCount).toBeGreaterThan(0);
        expect(errors).not.toHaveBeenCalled();
      } finally {
        errors.mockRestore();
      }
    },
  );
});
