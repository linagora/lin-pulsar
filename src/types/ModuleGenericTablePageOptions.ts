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
  LinPulsarFilter,
} from '@linagora/lin-pulsar-core';
import type { QTableColumn } from 'quasar';
import type { ModulePageOptions } from './ModulePageOptions';

/**
 * Represents a column configuration for a generic table page.
 * Extends Quasar's QTableColumn with additional properties for formatting.
 */
export interface GenericTableColumn
  extends QTableColumn, FormatterConfiguration {
  /**
   * Whether the column zone is rendered once per item of the array resolved
   * from `itemPath`, each instance receiving the item as its `entity` prop
   * instead of the row.
   */
  multiItem?: boolean;

  /**
   * Dotted path to the array rendered by a multi-item column, resolved
   * against `{ entity: row }` (e.g. `entity.data.items`). A value that does
   * not resolve to an array renders nothing.
   */
  itemPath?: string;
}

/**
 * Initial sort of a generic table, kept until the user sorts a column.
 */
export interface GenericTableDefaultSort {
  /**
   * Column sent to the backend as the sort column, in the `sort=<sortBy>,<direction>` query parameter.
   * The table header shows it as sorted when it matches the `name` of a sortable column.
   */
  sortBy: string;

  /**
   * Whether the sort is descending (`true`) or ascending (`false`).
   * @default false
   */
  descending?: boolean;
}

/**
 * Configuration options for a generic table page.
 *
 * Defines how a table-based page is rendered, including its columns,
 * row identifier, and optional actions available from the page.
 */
export interface ModuleGenericTablePageOptions extends ModulePageOptions {
  /**
   * The key used to identify data. Used for detail route.
   */
  idKey: string;

  /**
   * The columns configuration for the table.
   * Each column should follow Quasar's QTableColumn definition.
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
   * Whether the actions card should be displayed on the page.
   *
   * When enabled, the page renders the actions section containing actions
   * such as entity creation.
   */
  enableActions: boolean;

  /**
   * Whether the per-row "see" button should be displayed in the table.
   *
   * Optional. The button is shown unless this is explicitly set to `false`.
   */
  enableSeeButton?: boolean;

  /**
   * Route path used by the creation action.
   *
   * When set, the page renders a create button redirecting to this path; without it, the page has no create button.
   * This should correspond to a valid route exposed by the module.
   *
   * Supports Nunjucks template interpolation with a `params` variable holding the parameters of the
   * current route and a `query` variable holding the current query string (e.g.
   * `"/structures/{{ params.structureId }}/hierarchies/new"`); a plain path is used as is.
   */
  creationPagePath?: string;

  /**
   * URL query parameter keys to preserve when filter state is synced to the URL.
   * Keys listed here are kept as-is. All other keys are replaced with the serialized filter values.
   *
   * Use this when the page shares the URL with other components that own
   * their own query parameters (e.g. A tree panel that writes a `node` key).
   */
  keepQueryParams?: string[];

  /**
   * Filter definitions exposed through the LinPulsarSmartFilter component.
   *
   * When provided and non-empty, the smart filter is rendered above the
   * table, filter changes are reflected in the URL query params, and the
   * table data is reloaded with the active filters. When omitted or empty,
   * no smart filter is rendered.
   */
  filters?: LinPulsarFilter[];

  /**
   * UI event keys triggering a reload of the table data.
   *
   * When an event with one of these keys is emitted on the UI event bus, the page reloads the
   * items from the backend, keeping the current pagination and filters.
   */
  reloadTableOn?: string[];

  /**
   * Optional ACL of the actions of the page: either a rule applied to all its actions, or a rule per ACL type. ACL
   * types: `create` (create button, evaluated without entity) and `see` (see button of the rows, evaluated with the
   * row). An action is displayed only when its options allow it too (`enableActions` and `creationPagePath` for the
   * create button, `enableSeeButton` for the see button). The access to the page itself is set by the `acl` of the
   * module. No ACL allows every action.
   */
  acl?: AclConfig;
}
