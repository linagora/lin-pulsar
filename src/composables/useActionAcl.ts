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

import type { AclConfig } from '@linagora/lin-pulsar-core';
import { useLinPulsarAcl } from '@linagora/lin-pulsar-core';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import { toAclEntity, isActionAcl } from '../services/aclService';

/**
 * Evaluates the ACL of the actions of a component, given either as a rule applied to all its actions or as a rule per
 * ACL type.
 * @param acl - The ACL of the component, as a ref or getter. No ACL allows every action.
 * @param entity - The entity of the component, as a ref or getter, given to the ACL functions.
 * @param isEntityLoaded - Whether the entity of the component is loaded, as a ref or getter. A component hosted by a
 *   details page is rendered before the page loads its entity: until it is loaded, every action is refused, since a
 *   rule reading its attributes could allow an action that the loaded entity refuses. A component whose entity is
 *   always given omits it.
 * @returns The `can` check of an ACL type.
 */
export function useActionAcl(
  acl: MaybeRefOrGetter<AclConfig | undefined>,
  entity: MaybeRefOrGetter<unknown>,
  isEntityLoaded: MaybeRefOrGetter<boolean> = true
): {
  /**
   * Whether the actions of an ACL type are allowed. Reactive when called from a computed or a template. The
   * configurations are not typed: an ACL that is neither a rule nor an object of rules, such as a string, refuses
   * every action and logs an error, instead of being read as no rule. Every action is refused while the entity of
   * the component is not loaded.
   * @param type - The ACL type, such as `create` or `delete`.
   * @param actionEntity - The entity of the action when it differs from the entity of the component, such as the
   *   row of a table.
   * @returns Whether the actions of the type are allowed.
   */
  can: (type: string, actionEntity?: unknown) => boolean;
} {
  const { isActionAllowed } = useLinPulsarAcl();

  return {
    can: (type, actionEntity = toValue(entity)) => {
      if (!toValue(isEntityLoaded)) {
        return false;
      }

      const actionAcl = toValue(acl);
      if (actionAcl != null && !isActionAcl(actionAcl)) {
        console.error(
          `[LinPulsar] Invalid ACL of the actions, a rule or an object of rules is expected: ${JSON.stringify(actionAcl)}`
        );
        return false;
      }
      return isActionAllowed(actionAcl, type, toAclEntity(actionEntity));
    },
  };
}
