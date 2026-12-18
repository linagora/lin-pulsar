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

import type { CommonComponentProps, DisplayAclProps } from './common';
import type { FieldFormatter } from './ModuleGenericDetailsPageOptions';

/**
 * Props definition for the EntityDetailsCard component.
 *
 * This interface describes the configuration used to render
 * a list of entity attributes in a structured and ordered manner.
 */
export interface EntityDetailsCardProps
  extends CommonComponentProps, DisplayAclProps {
  /**
   * Identifier of the instance, given to the components of the `header-actions` zone, such as for the API validation
   * rules of a form dialog.
   */
  instanceId?: string;

  /**
   * Entity object containing the attributes to display.
   * Keys represent attribute names, values represent attribute values.
   */
  entity: Record<string, unknown>;

  /**
   * Ordered list of attribute names to display first.
   * The order of this array defines the display order.
   */
  fieldOrder?: string[];

  /**
   * Formatters applied to the entity attributes displayed in the section.
   *
   * Each formatter is associated with a specific field and customizes how the attribute value
   * is rendered in the details card.
   */
  formatters?: FieldFormatter[];

  /**
   * Indicates whether entity attributes not listed in `fieldOrder`
   * should also be displayed after the ordered fields.
   * @default false,
   */
  showRemainingFields?: boolean;

  /**
   * Indicates whether the component is in a loading state.
   * When true, attribute values may be replaced with placeholders.
   * @default false,
   */
  isLoading?: boolean;

  /**
   * Whether the entity is loaded. The `header-actions` zone waits for it, so that its actions never act on an empty
   * entity, and stays rendered while a loaded entity is reloaded.
   * @default true
   */
  isEntityLoaded?: boolean;
}
