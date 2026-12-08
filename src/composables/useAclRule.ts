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
import { useLinPulsarAcl } from '@linagora/lin-pulsar-core';
import { toAclEntity, isAclRule } from '../services/aclService';

/**
 * Evaluates the ACL rules deciding whether an element is displayed: every rule of lin-pulsar that is not the ACL of
 * the actions of a component goes through it.
 * @returns The check of a rule.
 */
export function useAclRule(): {
  /**
   * Whether a rule allows the display for the current user. A rule is an array of strings, and no rule allows the
   * display. The configurations are not typed: any other value, such as the object form of the ACL of the actions
   * (`{ "default": [...] }`) or an array holding a number, refuses the display and logs an error, like an unknown ACL
   * function, instead of being read as no rule or throwing while the element is rendered.
   * @param rule - The rule, `undefined` or `null` when the element is not restricted.
   * @param entity - The entity given to the ACL function.
   * @returns Whether the rule allows the display.
   */
  isRuleAllowed: (rule: AclRule | undefined, entity: unknown) => boolean;
} {
  const { isAllowed } = useLinPulsarAcl();

  return {
    isRuleAllowed: (rule, entity) => {
      if (rule != null && !isAclRule(rule)) {
        console.error(
          `[LinPulsar] Invalid ACL rule, an array of strings is expected: ${JSON.stringify(rule)}`
        );
        return false;
      }
      return isAllowed(rule, toAclEntity(entity));
    },
  };
}
