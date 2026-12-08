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

import type { AclConfig, AclRule } from '@linagora/lin-pulsar-core';

/**
 * Whether a value is an object other than an array, such as an entity or the object form of the ACL of the actions.
 * @param value - The value to check.
 * @returns Whether the value is an object other than an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Converts the entity of a component into the entity of an ACL context. The components type their entity
 * differently (optional, nullable, unknown): anything that is not an object becomes an empty object.
 * @param entity - The entity of the component.
 * @returns The entity given to the ACL functions.
 */
export function toAclEntity(entity: unknown): Record<string, unknown> {
  return isRecord(entity) ? entity : {};
}

/**
 * Whether a value is an ACL rule: an array of strings, the name of an ACL function followed by its arguments. The
 * configurations are not typed, and lin-pulsar-core renders each argument as a template: any other element would
 * throw while the element is rendered.
 * @param value - The value to check.
 * @returns Whether the value is an ACL rule.
 */
export function isAclRule(value: unknown): value is AclRule {
  return (
    Array.isArray(value) && value.every((item) => typeof item === 'string')
  );
}

/**
 * Whether a value is an ACL of the actions of a component: a rule applied to all its actions, or an object whose
 * values are rules, `undefined` or `null` meaning no rule for a type.
 * @param value - The value to check.
 * @returns Whether the value is an ACL of the actions.
 */
function isActionAcl(value: unknown): value is AclConfig {
  return (
    isAclRule(value) ||
    (isRecord(value) &&
      Object.values(value).every((rule) => rule == null || isAclRule(rule)))
  );
}

/**
 * Validates the ACL of the actions of a component: no ACL, a rule applied to all its actions, or an object of rules.
 * The configurations are not typed: any other value, such as a string, logs an error, and the component refuses every
 * action that the ACL controls, like an unknown ACL function, instead of reading it as no rule.
 * @param acl - The ACL of the actions of the component.
 * @returns Whether the ACL is valid.
 */
export function validateActionAcl(
  acl: unknown
): acl is AclConfig | null | undefined {
  if (acl == null || isActionAcl(acl)) {
    return true;
  }

  console.error(
    `[LinPulsar] Invalid ACL of the actions, a rule or an object of rules is expected: ${JSON.stringify(acl)}`
  );
  return false;
}
