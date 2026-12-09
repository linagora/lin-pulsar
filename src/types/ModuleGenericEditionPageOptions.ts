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
  AclRule,
  LinPulsarAttributeConfiguration,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
} from '@linagora/lin-pulsar-core';
import type { ModulePageOptions } from './ModulePageOptions';

/**
 * Configuration options for a generic entity edition page.
 */
export interface ModuleGenericEditionPageOptions extends ModulePageOptions {
  /**
   * The key used to identify data. Used for detail route.
   */
  idKey: string;

  /**
   * Configuration for edit forms with sections and field ordering.
   * Defines how fields are grouped and ordered in the forms.
   */
  formSections: FormSection[];

  /**
   * Optional ACL rule deciding whether the loaded entity can be edited, evaluated with it. When it is refused, the page
   * displays the `editionDenied` message instead of its form, notifies it, and sends the user back to the parent path,
   * rendered with the loaded entity.
   * The access to the page before its entity is loaded is set by the `acl` of the module.
   */
  acl?: AclRule;
}

/**
 * Configuration for a section in edit forms.
 */
export interface FormSection {
  /**
   * Unique identifier for the section.
   */
  id: string;
  /**
   * List of field names to include in this section, in the desired order.
   */
  fields: LinPulsarAttributeConfiguration[];
}

/**
 * UI props for the GenericEditionPage component, keyed by form section id.
 */
export interface GenericEditionPageUIProps {
  /**
   * The UI properties for the card of each form section.
   */
  card: Record<string, LinPulsarQCardProps>;
  /**
   * The UI properties for the header section (title and description) of each form section.
   */
  headerSection: Record<string, LinPulsarQCardSectionProps>;
  /**
   * The UI properties for the section holding the fields of each form section.
   */
  fieldsSection: Record<string, LinPulsarQCardSectionProps>;
}
