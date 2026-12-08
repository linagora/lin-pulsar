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
import type { AvatarOptions } from './diceBear';

/**
 * Props of the `EntityAvatar` component.
 */
export interface EntityAvatarProps
  extends Pick<CommonComponentProps, 'i18nScope'>, DisplayAclProps {
  /**
   * Base UI namespace for the design configuration, falling back to `instanceId` when absent.
   */
  uiNamespace?: string;

  /**
   * Module instance identifier, used as UI namespace and i18n scope fallback.
   */
  instanceId?: string;

  /**
   * Entity the avatar seed templates are rendered with. Injected by the hosting zone.
   * While absent or empty, no avatar is generated and the fallback icon is displayed.
   */
  entity?: Record<string, unknown> | null;

  /**
   * DiceBear avatar generation options.
   * When provided, a deterministic avatar is generated locally from the entity using the configured
   * style and seed templates.
   * When absent, the fallback icon is displayed.
   */
  avatarOptions?: AvatarOptions;
}
