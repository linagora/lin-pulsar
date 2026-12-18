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

import type { AclRule } from '@linagora/lin-pulsar-core';
import type { CommonComponentProps, DisplayAclProps } from './common';

/**
 * Rendering type of an InformationCard value.
 * - `text`: the value is displayed as is.
 * - `json`: the value (object or JSON string) is pretty-printed with syntax highlighting.
 * - `jinja`: the value is displayed as a Jinja template in a monospace block, indented when JSON-shaped.
 * - `link`: the value is displayed as a router link to the destination rendered from `to`.
 * - `list`: the items of a list value are displayed as chips.
 */
export type InformationCardType = 'text' | 'json' | 'jinja' | 'link' | 'list';

/**
 * Props definition for the InformationCard component.
 *
 * This interface describes the configuration used to display
 * a labeled piece of information, optionally enhanced with
 * an icon and a loading state.
 */
export interface InformationCardProps
  extends CommonComponentProps, DisplayAclProps {
  /**
   * Text label describing the displayed information.
   * @default '',
   */
  label?: string;

  /**
   * Value to display when the component is not in a loading state.
   * Ignored if custom content is provided via the default slot.
   * A dash is displayed when the value is empty.
   */
  value?: unknown;

  /**
   * Rendering type of the value.
   * With `json`, an object or a JSON string is pretty-printed with syntax highlighting; a string
   * that is not valid JSON is displayed as text.
   * With `jinja`, a Jinja template is displayed in a monospace block, indented when it is JSON-shaped.
   * With `link`, the value is displayed as a router link to the destination rendered from `to`.
   * With `list`, the non-empty items of a list value are displayed as chips; a list without items is displayed as a
   * dash, and a value that is not a list as text.
   * @default 'text'
   */
  type?: InformationCardType;

  /**
   * Entity used as the `to` template context (`{ entity }`), with `type: 'link'`.
   */
  entity?: Record<string, unknown> | null;

  /**
   * Link destination with `type: 'link'`, defined as a Nunjucks template rendered with `entity`,
   * for example `"/accounts/{{ entity.managerId | urlencode }}"`. Without it, the value is
   * displayed as text.
   */
  to?: string;

  /**
   * With `type: 'link'`, paths of the values the `to` template needs, in the template's own context (e.g.
   * `["entity.managerId"]`): while any is empty the value is displayed as text instead of a link,
   * preventing a navigation to a wrongly rendered destination.
   */
  routeDependencies?: string[];

  /**
   * With `type: 'link'`, optional ACL rule of the link, evaluated with `entity` and forwarded to the EntityLink: when it
   * is refused, the value is displayed as text instead of a link. It does not apply to the display of the card, set by
   * `acl`.
   */
  linkAcl?: AclRule;

  /**
   * Indicates whether the component is in a loading state.
   * When true, the value is replaced by a loading placeholder.
   * @default false
   */
  isLoading?: boolean;
}
