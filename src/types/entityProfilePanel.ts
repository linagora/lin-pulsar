/*
 * Copyright (C) 2026 Linagora
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
 * Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
 * any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
 * LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
 * which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
 * of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
 * Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
 * sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
 * as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
 * and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
 * intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
 * <http://www.linagora.com/licenses/> for more details.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
 * LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
 * General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
 * LinOpenFactory software.
 */

import type {
  AclConfig,
  LinPulsarAttributeConfiguration,
  LinPulsarValueTypes,
} from '@linagora/lin-pulsar-core';
import type { CommonComponentProps } from './common';
import type { AvatarOptions } from './diceBear';
import type { FieldFormatter } from './ModuleGenericDetailsPageOptions';

/**
 * Configuration of the avatar image import.
 */
export interface ImportOptions {
  /**
   * Whether the avatar import actions (edit and delete image) are displayed.
   */
  enabled: boolean;
  /**
   * Maximum allowed size of the uploaded image, in megabytes.
   * When absent, the file size is not checked.
   */
  maxFileSize?: number;
  /**
   * Allowed extensions of the uploaded image, without the leading dot (e.g. `["png"]`).
   * When absent or empty, every extension is accepted.
   */
  allowedExtensions?: string[];
  /**
   * Endpoints of the avatar image, defined as Nunjucks templates rendered with a context containing
   * `entity`.
   */
  endpoints: {
    /**
     * Endpoint receiving the uploaded image as a `multipart/form-data` request with a single `file` part.
     * Example: `"/avatars/accounts/{{ entity.id }}"`.
     */
    upload: string;
    /**
     * Endpoint deleting the current image (DELETE request).
     * Example: `"/avatars/accounts/{{ entity.id }}"`.
     */
    delete: string;
  };
}

/**
 * Props for the EntityProfilePanel component.
 */
export interface EntityProfilePanelProps extends CommonComponentProps {
  /**
   * Identifier of the instance used for contextual data.
   */
  instanceId?: string;
  /**
   * Entity containing the profile information to display.
   * @default {}
   */
  entity?: Record<string, unknown>;
  /**
   * Path used by the back button to navigate to the parent page.
   * Passed through Nunjucks with a context containing `entity`, `params` (the parameters of the
   * current route) and `query` (the current query string), so it may contain template expressions
   * such as `{{ entity.groupId }}` or `{{ params.structureId }}`; a plain string with no variables
   * is also valid.
   * When unset, the back button is not rendered.
   */
  parentPath?: string;
  /**
   * Entity property key holding the status value forwarded to StatusBadge.
   * When absent, no status badge is rendered.
   * The badge is rendered inside the avatar section, so this key has no effect when `enableAvatar`
   * is false.
   */
  statusKey?: string;
  /**
   * Ordered list of the field names displayed in the entity details card.
   * The component does not forward `showRemainingFields` to EntityDetailsCard, so this list is
   * exhaustive: an entity attribute that is not listed is never displayed.
   */
  fieldOrder?: string[];
  /**
   * Formatters applied to specific entity attributes before display.
   */
  formatters?: FieldFormatter[];
  /**
   * Indicates whether the component is in a loading state.
   * When true, the attribute values of the details card are replaced with placeholders and the
   * edit button is disabled.
   * @default false
   */
  isLoading?: boolean;
  /**
   * Whether the navigation card section should be displayed on the page.
   * @default true
   */
  enableNavigation?: boolean;
  /**
   * Whether the avatar card section, containing image and status badge,
   * should be displayed on the page.
   * @default true
   */
  enableAvatar?: boolean;
  /**
   * DiceBear avatar generation options.
   * When provided, a deterministic avatar is generated locally from the entity using the configured
   * style and seed templates.
   * When absent, the avatar section shows no image.
   */
  avatarOptions?: AvatarOptions;
  /**
   * Location of the stored avatar image, defined as a Nunjucks template rendered with a context
   * containing `entity`, e.g. `"/avatars/accounts/{{ entity.id }}.png"`.
   * When the image cannot be loaded, the DiceBear avatar generated from `avatarOptions` is displayed
   * instead, without any error.
   * When absent, only the DiceBear avatar is displayed.
   */
  avatarLocation?: string;
  /**
   * Avatar image import configuration.
   * The edit and delete image actions are listed in a menu button placed on the avatar only when
   * provided with `enabled` set to true, and only while the stored image is displayed: it requires
   * `avatarLocation`, without which the panel has no image to replace or delete.
   */
  importOptions?: ImportOptions;
  /**
   * Whether the titles card section, containing title and subtitle,
   * should be displayed on the page.
   * @default true
   */
  enableTitles?: boolean;
  /**
   * Form fields rendered in the edition form dialog, defined as an array of
   * LinPulsarAttributeConfiguration objects (see FormDialog).
   * Only used when `updateEndpoint` is set.
   * @default []
   */
  formFields?: LinPulsarAttributeConfiguration[];
  /**
   * Endpoint used to update detail attributes.
   * The endpoint is a Nunjucks template rendered with a context containing `entity`, the entity
   * merged with the submitted form values.
   * When unset, the edit button is not rendered and the panel is read-only.
   */
  updateEndpoint?: string;
  /**
   * When set, the component emits an event with this key on `uiEventSubject` after a successful update.
   * Lets a hosting page react to a save, for example reloading its entity through the `reloadDetailsOn`
   * option of a details page.
   */
  emitOnUpdate?: string;
  /**
   * JSON payload sent as the update request body. Every nested string property is rendered as a Nunjucks
   * template with a context containing `entity`, the entity merged with the submitted form values —
   * so `{{ entity.email }}` resolves to the value typed in the `email` form field.
   * Only used when `updateEndpoint` is set. When omitted, FormDialogButton falls back to its empty
   * default body `{}`, which sends none of the submitted form values.
   */
  updateBody?: Record<string, unknown>;

  /**
   * Optional ACL of the actions of the panel, evaluated with `entity`: either a rule applied to all its actions, or a
   * rule per ACL type. ACL types: `update` (edit button, displayed only with `updateEndpoint`), `avatar` (upload and
   * deletion menu of the avatar, displayed only when `importOptions` is enabled). It does not apply to the display of
   * the panel. No ACL allows every action.
   */
  acl?: AclConfig;

  /**
   * Types of the `updateBody` values that are not form fields, by the dot-notation path of the
   * context value the template reads (e.g. `{ 'entity.parentId': 'Long' }`). Forwarded to
   * FormDialogButton as its `extraBodyTypes` (see [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)).
   */
  extraUpdateBodyTypes?: LinPulsarValueTypes;
}

/**
 * Outputs (events) emitted by the EntityProfilePanel component.
 */
export interface EntityProfilePanelOutputs {
  /**
   * Emitted when the entity object is updated.
   *
   * Payload: the updated entity object.
   */
  'update:entity': [Record<string, unknown>];
}
