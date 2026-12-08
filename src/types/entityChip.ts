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

/**
 * Props of the `EntityChip` component.
 */
export interface EntityChipProps
  extends Pick<CommonComponentProps, 'i18nScope'>, DisplayAclProps {
  /**
   * Base UI namespace of the local design, shared by all the chips under `[uiNamespace].entity-chip` and by the chips
   * of a type under `[uiNamespace].entity-chip.[TYPE]`, which overrides the global design. Falls back to `instanceId`
   * when absent.
   */
  uiNamespace?: string;

  /**
   * Module instance identifier, used as UI namespace and i18n scope fallback.
   */
  instanceId?: string;

  /**
   * Item displayed by the chip, and interpolated in its label. Injected by the hosting zone: in a multi-item table
   * column, it is the current array item, which may be a primitive.
   */
  entity?: unknown;

  /**
   * Type of the chip, defined as a Nunjucks template rendered with `entity`, for example `"structure"` or
   * `"{{ entity.type }}"`. It selects the design of the chip, global under `entity-chip.[TYPE]` and local under
   * `[uiNamespace].entity-chip.[TYPE]`, and its `[TYPE].label` message when there is one. It must not contain a dot
   * nor be `q-chip`, which the chip does not check.
   */
  type?: string;
}
