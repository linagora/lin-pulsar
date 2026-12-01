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
import type {
  GenericTableColumn,
  GenericTableDefaultSort,
} from './ModuleGenericTablePageOptions';

/**
 * API endpoints used by the GenericEditableTableCard component.
 *
 * Each endpoint is a Nunjucks template rendered with a context containing `entity`, the entity owning
 * the collection. The `update` and `delete` endpoint contexts additionally contain `item`, the row
 * being edited or removed.
 */
export interface GenericEditableTableCardEndpoints {
  /**
   * Endpoint used to fetch the items (GET).
   */
  find: string;

  /**
   * Endpoint used to create a new item (POST). The submitted form data is sent as the request body.
   *
   * Optional: the add button is only rendered when this endpoint is configured and the component is
   * not in read-only mode.
   */
  create?: string;

  /**
   * Endpoint used to update an item (PUT). The submitted form data is sent as the request body, and
   * the row being edited is available in the template context as `item`.
   *
   * Optional: the per-row edit button is only rendered when this endpoint is configured and the
   * component is not in read-only mode.
   */
  update?: string;

  /**
   * Endpoint used to delete an item (DELETE). The row being removed is available in the
   * template context as `item`.
   *
   * Optional: the per-row delete button is only rendered when this endpoint is configured and the
   * component is not in read-only mode.
   */
  delete?: string;
}

/**
 * Props definition for the GenericEditableTableCard component.
 *
 * This interface describes the configuration used to manage a simple collection
 * inside a card: a table listing the items, an add button opening a form dialog,
 * and a per-row delete action guarded by a confirmation dialog.
 */
export interface GenericEditableTableCardProps extends CommonComponentProps {
  /**
   * Identifier of the instance used for contextual data (e.g. API validation rules)
   * by the creation form dialog fields.
   */
  instanceId?: string;

  /**
   * Entity owning the managed collection, provided to the Nunjucks context when rendering the
   * endpoints. Typically injected by the zone hosting the component.
   */
  entity?: Record<string, unknown>;

  /**
   * Columns of the table. Labels are translated through the component i18n scope.
   * A `table_actions` column is automatically appended when not declared and a row can display an
   * action (edit or delete button allowed, row actions slot, or allowed entry of the `row-actions`
   * zone), to host the per-row actions.
   */
  columns: GenericTableColumn[];

  /**
   * Initial sort of the table, kept until the user sorts a column.
   *
   * Optional. When omitted, no `sort` query parameter is sent until the user sorts a column, and the
   * backend applies its own default order.
   */
  defaultSort?: GenericTableDefaultSort;

  /**
   * Form fields rendered in the creation and edition form dialogs, defined as an array of
   * LinPulsarAttributeConfiguration objects (see FormDialog).
   *
   * Optional when `readOnly` is `true` or when neither `create` nor `update` endpoint is configured,
   * as no form dialog is ever opened in those cases.
   * @default []
   */
  formFields?: LinPulsarAttributeConfiguration[];

  /**
   * Form fields rendered in the edition form dialog instead of `formFields`, defined as an array
   * of LinPulsarAttributeConfiguration objects (see FormDialog). Useful when the edition dialog manages
   * different properties than the creation dialog, such as relationship attributes of the row.
   */
  editFormFields?: LinPulsarAttributeConfiguration[];

  /**
   * JSON payload fully replacing the update request body: only the properties declared here are
   * sent. When omitted, the submitted form data is sent as-is. Every nested string property is
   * rendered as a Nunjucks template with a context containing `entity`, `item` (the row being
   * edited) and `formData` (the submitted form data). A string property holding a single dotted
   * lookup resolving to a plain object is replaced by that object. A value made of a single
   * `{{ formData.<field> }}` lookup of an edition form field (`editFormFields`, or `formFields` when
   * omitted) is converted to the `type` of that field (see [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)).
   */
  updateBody?: Record<string, unknown>;

  /**
   * Types of the `updateBody` values that are not edition form fields, by the dot-notation path of
   * the context value the template reads (e.g. `{ 'item.parentId': 'Long' }` for
   * `'{{ item.parentId }}'`). They are converted like the form fields, and take precedence over the
   * type of a form field read at the same path. Only used with `updateBody`: without it, the form
   * data is sent with its values converted to the `type` of their edition form field.
   */
  extraUpdateBodyTypes?: LinPulsarValueTypes;

  /**
   * API endpoints used to fetch, create, update and delete items.
   */
  endpoints: GenericEditableTableCardEndpoints;

  /**
   * Name of the row property used as unique row key in the table.
   * @default 'id'
   */
  rowKey?: string;

  /**
   * When true, hides all action buttons (add, edit, delete), rendering the card in read-only mode.
   * @default false
   */
  readOnly?: boolean;

  /**
   * When false, hides the entire header actions section (add button, slots and zone renderer).
   * @default true
   */
  enableActions?: boolean;

  /**
   * When false, the `table_actions` column is not appended automatically and the per-row actions
   * section (edit button, delete button, slots and zone renderer) is not rendered.
   * @default true
   */
  enableRowActions?: boolean;

  /**
   * Event keys reloading the items when they are emitted through the UI event subject, typically
   * by components updating the managed collection from outside the card.
   */
  reloadOn?: string[];

  /**
   * Optional ACL of the actions of the card, evaluated with `entity`: either a rule applied to all its actions, or a
   * rule per ACL type. ACL types: `create` (add button), `update` (edit button of the rows), `delete` (delete button of
   * the rows). An action is displayed only when its option allows it too (`readOnly`, `endpoints`). It does not apply
   * to the display of the card. No ACL allows every action.
   */
  acl?: AclConfig;
}

/**
 * Outputs (events) emitted by the GenericEditableTableCard component.
 */
export interface GenericEditableTableCardOutputs {
  /**
   * Emitted with the submitted form data after a successful creation.
   */
  created: [item: Record<string, unknown>];

  /**
   * Emitted with the updated item returned by the API after a successful update.
   */
  updated: [item: Record<string, unknown>];

  /**
   * Emitted with the removed row after a successful deletion.
   */
  deleted: [item: Record<string, unknown>];
}
