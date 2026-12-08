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
} from '@linagora/lin-pulsar-core';
import type { ComputedRef } from 'vue';
import { computed } from 'vue';
import { useDisplayAcl } from './useDisplayAcl';
import { useAttributeAcl } from './useAttributeAcl';

/**
 * Props of a field component read by its ACL.
 */
interface FieldAclProps {
  /** ACL rule of the field component. */
  acl?: AclRule;
  /** Configuration of the attribute of the field, holding the ACL rule of the attribute. */
  definition: LinPulsarAttributeConfiguration<unknown>;
  /** Entity of the form. */
  entity: unknown;
}

/**
 * Evaluates whether a form field is displayed: both the ACL rule of the field component and the ACL rule of the
 * configuration of its attribute must be allowed, evaluated with the entity of the form.
 * @param props - The props of the field component.
 * @returns Whether the field is displayed, updated when a rule or the entity changes.
 */
export function useFieldDisplayAcl(props: FieldAclProps): ComputedRef<boolean> {
  const isFieldAllowed = useDisplayAcl(
    () => props.acl,
    () => props.entity
  );
  const { isAttributeAllowed } = useAttributeAcl(() => props.entity);

  return computed(
    () => isFieldAllowed.value && isAttributeAllowed(props.definition)
  );
}
