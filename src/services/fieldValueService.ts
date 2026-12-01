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

import type { LinPulsarAttributeConfiguration } from '@linagora/lin-pulsar-core';
import { convertValue, getFieldTypes } from '@linagora/lin-pulsar-core';
import type { FieldListValue } from '../types/field';

/**
 * Normalizes the `values` setting of a list field to a list of options: a string gives an option of that value.
 * @param values - The `values` setting, as strings or options.
 * @returns The options of the field, an empty list without values.
 */
export function toListValues(
  values: string[] | FieldListValue[] | undefined
): FieldListValue[] {
  return (values ?? []).map((v) => (typeof v === 'string' ? { value: v } : v));
}

/**
 * Reads an attribute value as a list of strings: a list gives its items as strings, leaving out its missing items, a
 * single value gives a list holding it, and a missing value gives an empty list. A list of strings is given back as it
 * is, so that a value needing no change keeps its identity.
 * @param value - The attribute value read from the entity.
 * @returns The list of strings shown as chips by a `TextList` field.
 */
export function toTextList(value: unknown): string[] {
  if (value == null) {
    return [];
  }

  if (!Array.isArray(value)) {
    return [String(value)];
  }

  return value.every((item): item is string => typeof item === 'string')
    ? value
    : value.filter((item) => item != null).map(String);
}

/**
 * Converts the values of submitted form data to the `type` of their form field, like a body value made of a single
 * lookup of a form field (see [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)). The
 * values that are not strings, such as numbers or arrays, and those of a field without a type are kept as they are.
 * @param formData - The submitted form data, by field name.
 * @param fields - The form fields the data was submitted from.
 * @returns A copy of the form data, its values converted to the type of their field.
 */
export function convertFormData(
  formData: Record<string, unknown>,
  fields: LinPulsarAttributeConfiguration[] | undefined
): Record<string, unknown> {
  const types = getFieldTypes(fields);

  return Object.fromEntries(
    Object.entries(formData).map(([name, value]) => [
      name,
      convertValue(value, types[name]),
    ])
  );
}
