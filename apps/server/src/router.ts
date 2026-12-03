import { implement } from "@orpc/server";

import { contract } from "@analemma/contract";

import type { RequestContext } from "@/context";
import {
  addArticleTag,
  countArticles,
  createArticle,
  deleteArticle,
  getArticle,
  getPublishedArticle,
  listArticles,
  listDrafts,
  publishArticle,
  removeArticleTag,
  unpublishArticle,
  updateArticle,
} from "@/features/articles";
import {
  getReauthenticationOptions,
  getSession,
  logOut,
  logOutAllSessions,
} from "@/features/auth/current-session";
import {
  enrollPasskey,
  getEnrollmentOptions,
} from "@/features/auth/enrollment";
import { getLoginOptions, logIn } from "@/features/auth/login";
import {
  addPasskey,
  deletePasskey,
  getPasskeyOptions,
  listPasskeys,
  renamePasskey,
} from "@/features/auth/passkeys";
import {
  issueDeployToken,
  listDeployTokens,
  revokeDeployToken,
} from "@/features/deploy-tokens";
import {
  authorizeDropbox,
  connectDropbox,
  disconnectDropbox,
  getDropboxConnection,
  getDropboxImport,
  listDropboxPhotos,
  startDropboxImport,
} from "@/features/dropbox";
import { getHealth } from "@/features/health/get-health";
import {
  addImageTag,
  removeImageTag,
  deleteImage,
  getPublishedImage,
  getImage,
  getImageNeighbors,
  getBrowseNeighbors,
  countImages,
  listImages,
  publishImage,
  unpublishImage,
  updateImage,
  uploadImage,
} from "@/features/images";
import { getKind, listKinds, pushKinds } from "@/features/kinds";
import {
  createPageModule,
  deletePageModule,
  updatePageModule,
  getPageModule,
  listPageModules,
  getPublishedPageModule,
  listPublishedPageModules,
  publishPageModule,
  unpublishPageModule,
} from "@/features/page-modules";
import {
  createTag,
  deleteTag,
  listTags,
  pinTag,
  renameTag,
  reorderPinnedTags,
  unpinTag,
} from "@/features/tags";
import {
  adminProcedures,
  authProcedures,
  deployProcedures,
} from "@/procedures";

/** 全 feature の procedure を束ねたルーター。 */
export const router = implement(contract)
  .$context<RequestContext>()
  .router({
    admin: adminProcedures.router({
      articles: {
        list: listArticles,
        drafts: listDrafts,
        counts: countArticles,
        get: getArticle,
        create: createArticle,
        update: updateArticle,
        publish: publishArticle,
        unpublish: unpublishArticle,
        addTag: addArticleTag,
        removeTag: removeArticleTag,
        delete: deleteArticle,
      },
      deployTokens: {
        list: listDeployTokens,
        issue: issueDeployToken,
        revoke: revokeDeployToken,
      },
      dropbox: {
        get: getDropboxConnection,
        authorize: authorizeDropbox,
        connect: connectDropbox,
        disconnect: disconnectDropbox,
        photos: listDropboxPhotos,
        startImport: startDropboxImport,
        getImport: getDropboxImport,
      },
      pageModules: {
        list: listPageModules,
        get: getPageModule,
        create: createPageModule,
        update: updatePageModule,
        publish: publishPageModule,
        unpublish: unpublishPageModule,
        delete: deletePageModule,
      },
      images: {
        list: listImages,
        get: getImage,
        upload: uploadImage,
        neighbors: getImageNeighbors,
        browseNeighbors: getBrowseNeighbors,
        counts: countImages,
        update: updateImage,
        publish: publishImage,
        unpublish: unpublishImage,
        addTag: addImageTag,
        removeTag: removeImageTag,
        delete: deleteImage,
      },
      kinds: { list: listKinds, get: getKind },
      passkeys: {
        list: listPasskeys,
        registrationOptions: getPasskeyOptions,
        register: addPasskey,
        rename: renamePasskey,
        delete: deletePasskey,
      },
      session: {
        get: getSession,
        reauthenticationOptions: getReauthenticationOptions,
        logOut,
        logOutAll: logOutAllSessions,
      },
      tags: {
        list: listTags,
        create: createTag,
        rename: renameTag,
        pin: pinTag,
        unpin: unpinTag,
        reorderPinned: reorderPinnedTags,
        delete: deleteTag,
      },
    }),
    auth: authProcedures.router({
      enrollment: { options: getEnrollmentOptions, register: enrollPasskey },
      login: { options: getLoginOptions, verify: logIn },
    }),
    deploy: deployProcedures.router({ kinds: { push: pushKinds } }),
    public: {
      articles: { get: getPublishedArticle },
      pageModules: {
        list: listPublishedPageModules,
        get: getPublishedPageModule,
      },
      health: { get: getHealth },
      images: { get: getPublishedImage },
    },
  });
