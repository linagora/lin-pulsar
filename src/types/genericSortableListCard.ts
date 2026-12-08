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
  FormatterConfiguration,
  LinPulsarAttributeConfiguration,
  LinPulsarDraggableProps,
  LinPulsarQBtnProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQIconProps,
  LinPulsarQItemLabelProps,
  LinPulsarQItemProps,
  LinPulsarQItemSectionProps,
  LinPulsarQListProps,
  LinPulsarQScrollAreaProps,
} from '@linagora/lin-pulsar-core';
import type { CommonComponentProps } from './common';

/**
 * Defines a field displayed in the GenericSortableListCard component.
 * The `label` is an i18n key resolved under the component scope.
 */
export interface GenericListField extends FormatterConfiguration {
  /** Unique identifier of the field, used as the item property key. */
  name: string;
  /** Translation key resolved under the component i18n scope and displayed as the field label. */
  label: string;
}

/**
 * Props definition for the GenericSortableListCard component.
 */
export interface GenericSortableListCardProps extends CommonComponentProps {
  /**
   * Identifier of the instance used for contextual data (e.g. API validation rules)
   * by the creation form dialog fields.
   */
  instanceId?: string;

  /**
   * Entity provided to the Nunjucks context when rendering the endpoints.
   * Typically injected by the zone hosting the component.
   */
  entity?: Record<string, unknown>;

  /**
   * Form fields rendered in the creation form dialog, defined as an array of
   * LinPulsarAttributeConfiguration objects (see FormDialog).
   */
  formFields: LinPulsarAttributeConfiguration[];

  /**
   * API endpoints used to fetch, create, delete and update items.
   */
  endpoints: GenericSortableListCardEndpoints;

  /**
   * Name of the item property used as unique item key in the list.
   * @default 'id'
   */
  itemKey?: string;

  /**
   * Name of the item property used to store the sort order index when saving the item order.
   */
  orderKey: string;

  /**
   * Fields rendered for each item, as one item section per field, and as a header row above the list.
   *
   * The field `label` holds an i18n key resolved under the component scope.
   */
  fields: GenericListField[];

  /**
   * Number of items fetched per page when paginating through the find endpoint.
   * @default 50
   */
  itemsQuerySize?: number;

  /**
   * Optional function applied to each item after fetching, used to transform or normalize
   * item data before it is stored and rendered.
   * @default (item) => item
   */
  itemMapperFn?: (item: Record<string, unknown>) => Record<string, unknown>;

  /**
   * When set, the card subscribes to `uiEventSubject` and applies local item updates for events
   * matching this key. When absent, no subscription is created.
   */
  listenToItemUpdate?: string;

  /**
   * When set, the card emits an event with this key on `uiEventSubject` after a batch of pending
   * changes has been saved, fully or partially. Lets a hosting page react to a save, for example
   * reloading its entity through the `reloadDetailsOn` option of a details page.
   */
  emitOnSave?: string;

  /**
   * When set, the card emits an event with this key on `uiEventSubject` after an item has been
   * successfully created, with the created item (transformed by `itemMapperFn`) as data. Lets a
   * hosting page react to a creation, for example reloading its entity through the
   * `reloadDetailsOn` option of a details page.
   */
  emitOnCreate?: string;

  /**
   * Optional ACL of the actions of the card, evaluated with `entity`: either a rule applied to all its actions, or a
   * rule per ACL type. ACL types: `create` (add button), `update` (edit buttons and reordering of the items), `delete`
   * (delete buttons of the items). The save button is displayed when `update` or `delete` is allowed. It does not apply
   * to the display of the card. No ACL allows every action.
   */
  acl?: AclConfig;
}

/**
 * API endpoints used by the GenericSortableListCard component.
 *
 * Each endpoint is a Nunjucks template rendered with a context containing `entity`.
 * The `delete` and `update` endpoints context additionally contains `item`, the item being removed/updated.
 */
export interface GenericSortableListCardEndpoints {
  /**
   * Endpoint used to fetch the items (GET).
   */
  find: string;

  /**
   * Endpoint used to create a new item (POST). The submitted form data is sent as the request body.
   */
  create: string;

  /**
   * Endpoint used to delete an item (DELETE). The item being removed is available in the
   * template context as `item`.
   */
  delete: string;

  /**
   * Endpoint used to update an item (PUT). Used both for individual item edits and for saving
   * the sort order. The item being updated is available in the template context as `item`.
   * The submitted form data or the reordered item (with its new order index) is sent as the request body.
   */
  update: string;
}

/**
 * Defines the events emitted by the GenericSortableListCard component.
 */
export type GenericSortableListCardOutputs<T = Record<string, unknown>> = {
  /**
   * Emitted with the submitted form data after a successful creation.
   */
  created: [item: T];

  /**
   * Emitted with the items successfully removed once a batch of pending changes has been saved.
   * Not emitted when the save included no successful deletion.
   */
  deleted: [items: T[]];

  /**
   * Emitted with the full reloaded item list once a batch of pending changes (edits, reordering,
   * deletions) has been saved, fully or partially.
   */
  updated: [items: T[]];
};

/**
 * UI props for GenericSortableListCard component.
 */
export interface GenericSortableListCardUIProps {
  /**
   * The UI properties for the card container.
   */
  card: LinPulsarQCardProps;
  /**
   * The UI properties for the header section holding the title and the actions.
   */
  headerSection: LinPulsarQCardSectionProps;
  /**
   * The UI properties for the section displaying the unsaved changes hint.
   */
  unsavedChangesSection: LinPulsarQCardSectionProps;
  /**
   * The UI properties for the section wrapping the sortable list.
   */
  listSection: LinPulsarQCardSectionProps;
  /**
   * The UI properties for the scroll area wrapping the sortable list.
   */
  scrollArea: LinPulsarQScrollAreaProps;
  /**
   * The UI properties for the sortable list.
   */
  list: LinPulsarQListProps;
  /**
   * The UI properties for each list item.
   */
  item: LinPulsarQItemProps;
  /**
   * The UI properties for the header row rendered above the sortable list.
   */
  headerItem: LinPulsarQItemProps;
  /**
   * The UI properties for the section wrapping each field label in the header row.
   */
  fieldLabelSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for each field label displayed in the header row.
   */
  fieldLabel: LinPulsarQItemLabelProps;
  /**
   * The UI properties for the section wrapping each field value in a list item.
   */
  fieldValueSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for each field value displayed in a list item.
   */
  fieldValue: LinPulsarQItemLabelProps;
  /**
   * The UI properties passed to the vuedraggable container (animation, handle, scroll, etc.).
   */
  draggable: LinPulsarDraggableProps;
  /**
   * The UI properties for the icon item section (avatar).
   */
  iconSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for the icon in icon item section (avatar).
   */
  icon: LinPulsarQIconProps;
  /**
   * The UI properties for the no-data icon item section (avatar).
   */
  noDataIconSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for the no-data label item section.
   */
  noDataLabelSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for the no-data icon in icon item section (avatar).
   */
  noDataIcon: LinPulsarQIconProps;
  /**
   * The UI properties for the item actions section.
   */
  itemActionsSection: LinPulsarQItemSectionProps;
  /**
   * The UI properties for the edit button.
   */
  editButton: LinPulsarQBtnProps;
  /**
   * The UI properties for the delete button.
   */
  deleteButton: LinPulsarQBtnProps;
  /**
   * The UI properties for the add button.
   */
  addButton: LinPulsarQBtnProps;
  /**
   * The UI properties for the save button.
   */
  saveButton: LinPulsarQBtnProps;
}

/**
 * An item pending persistence, paired with its current index in `items.value`.
 */
export interface ChangedItem {
  /** The item itself, as it currently stands in the local list. */
  item: Record<string, unknown>;
  /** The item's current index in `items.value`. */
  index: number;
}
