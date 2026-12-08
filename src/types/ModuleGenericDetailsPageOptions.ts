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

import type { ModulePageOptions } from './ModulePageOptions';
import type {
  AclConfig,
  AclRule,
  FormatterConfiguration,
} from '@linagora/lin-pulsar-core';
import type { InformationCardType } from './InformationCard';

/**
 * Configuration for formatting a specific entity attribute field.
 *
 * Associates a field name with a formatter to customize how the attribute value is displayed
 * in the details section.
 */
export interface FieldFormatter extends FormatterConfiguration {
  /**
   * Name of the entity attribute field to format.
   */
  field: string;

  /**
   * Rendering type of the field value, forwarded to the InformationCard.
   * @default 'text'
   */
  type?: InformationCardType;

  /**
   * Link destination with `type: 'link'`, defined as a Nunjucks template rendered with the entity
   * (`entity`), forwarded to the InformationCard.
   */
  to?: string;

  /**
   * Paths of the values the `to` template needs (e.g. `["entity.managerId"]`), forwarded to the
   * InformationCard: while any is empty the value is displayed as text instead of a link.
   */
  routeDependencies?: string[];

  /**
   * ACL rule of the link with `type: 'link'`, evaluated with the entity and forwarded to the InformationCard: when it is
   * refused, the value is displayed as text instead of a link.
   */
  linkAcl?: AclRule;
}

/**
 * Configuration of a single details section displayed on the generic details page.
 *
 * Each section is rendered as its own details card, allowing the entity attributes to be grouped
 * by category.
 */
export interface DetailSection {
  /**
   * Unique key of the section.
   *
   * Used to resolve the section translations (title and attribute labels) and its UI design
   * namespace.
   */
  key: string;

  /**
   * Formatters applied to the entity attributes displayed in the section.
   *
   * Each formatter is associated with a specific field and customizes how the attribute value
   * is rendered in the details card.
   */
  formatters?: FieldFormatter[];

  /**
   * Ordered list of entity attribute keys displayed in the section.
   */
  fieldOrder: string[];

  /**
   * Whether the section also displays the entity attributes not listed in any `fieldOrder`.
   *
   * Defaults to `false`.
   */
  showRemainingFields?: boolean;
}

/**
 * Configuration options for a generic entity details page.
 *
 * Defines how the details of a single entity are rendered, including the sections grouping its
 * attributes and the optional actions available from the page.
 */
export interface ModuleGenericDetailsPageOptions extends ModulePageOptions {
  /**
   * Sections grouping the displayed entity attributes by category.
   *
   * Sections are rendered in the declared order.
   */
  sections: DetailSection[];

  /**
   * Nunjucks template of the edit page path, rendered with the loaded entity (`entity`), the parameters
   * of the current route (`params`) and the current query string (`query`) as context, for example
   * `/applications/{{ entity.id }}/edit`.
   *
   * When set, the page renders an edit button redirecting to the rendered path.
   */
  editPath?: string;

  /**
   * Whether the header actions bar (back button, edit button and the `header.actions` zone) is
   * rendered.
   *
   * Disable it when the page hosts its own navigation, for example an EntityProfilePanel carrying
   * a back button in the `side-left` zone.
   * @default true
   */
  enableActions?: boolean;

  /**
   * UI event keys triggering a reload of the entity data.
   *
   * When an event with one of these keys is emitted on the UI event bus, the page reloads the
   * entity from the backend.
   */
  reloadDetailsOn?: string[];

  /**
   * Optional ACL of the page, evaluated with the loaded entity: either a rule applied to all its actions, or a rule per
   * ACL type. ACL types: `edit` (edit button, displayed only with `editPath`), `actions` (components of the
   * `header.actions` zone; the back button stays displayed) and `view` (display of the loaded entity). Actions are
   * displayed only when `enableActions` is enabled too. No ACL allows every action.
   *
   * `view` is only read from an explicit key: the array form and `default` never apply to it. When it is refused, as
   * when the API answers 404 or 403, the user is notified (`notFoundOrAccessDenied` message) and redirected to their
   * landing route. The access to the page before its entity is loaded is set by the `acl` of the module.
   */
  acl?: AclConfig;
}
