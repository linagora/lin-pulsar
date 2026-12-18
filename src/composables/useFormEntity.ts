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
import { getNestedValue, setNestedValue } from '@linagora/lin-pulsar-core';
import type { MaybeRefOrGetter, WritableComputedRef } from 'vue';
import { computed, ref, toValue } from 'vue';
import { toListValues, toTextList } from '../services/fieldValueService';
import type { FieldCheckboxListSettings } from '../types/field';
import { useAclRule } from './useAclRule';

/**
 * Keeps the value as it is: the initial value of the inputs that need none.
 * @param value - The attribute value read from the entity.
 * @returns The same value.
 */
const keepValue = (value: unknown) => value;

/**
 * Initial value of a `CheckboxList` field: the list of strings it shows, or, for an absent or `null` attribute, the
 * values of its `defaultValue` that are part of its `values`, an empty list without them. Each value is kept once: a
 * checkbox unchecks one occurrence only, so a duplicated value would stay checked and saved.
 * @param value - The attribute value read from the entity.
 * @param field - The definition of the field.
 * @returns The selected values.
 */
function toCheckboxListValue(
  value: unknown,
  field: LinPulsarAttributeConfiguration
): string[] {
  if (value != null) {
    return [...new Set(toTextList(value))];
  }

  const settings = field.inputSettings as FieldCheckboxListSettings | undefined;
  const known = toListValues(settings?.values).map((option) => option.value);
  return [
    ...new Set(
      toTextList(settings?.defaultValue).filter((item) => known.includes(item))
    ),
  ];
}

/**
 * Initial value of each input type that needs one, computed from the value read in the entity and the definition of
 * the field. It returns the value itself when it is kept as it is.
 */
const initialValues: Record<
  string,
  (value: unknown, field: LinPulsarAttributeConfiguration) => unknown
> = {
  TextList: toTextList,
  CheckboxList: toCheckboxListValue,
};

/**
 * Writes the initial value of the fields that need one in an entity.
 * @param entity - The entity of the form.
 * @param fields - The definitions of the fields of the form.
 * @returns A new entity holding the initial values, or the entity itself when no field needs one.
 */
function initializeFieldValues(
  entity: Record<string, unknown>,
  fields: LinPulsarAttributeConfiguration[]
): Record<string, unknown> {
  return fields.reduce((initialized, field) => {
    const currentFieldValue = getNestedValue(initialized, field.name);
    const toInitialValue = initialValues[field.input] ?? keepValue;
    const initialValue = toInitialValue(currentFieldValue, field);

    return initialValue === currentFieldValue
      ? initialized
      : setNestedValue(initialized, field.name, initialValue);
  }, entity);
}

/**
 * Holds the entity of a form, so that every entity it holds carries the initial value of the displayed fields that
 * need one: the attribute of a `TextList` field is written as the list of strings the field shows, an empty list when
 * it is absent or `null`, and the attribute of a `CheckboxList` field likewise, its known default values when it is
 * absent or `null`, so that a request sends that list even when the field is left untouched. The fields themselves
 * only write the entity when the user changes it: written on their mount, each field would emit a copy of the same
 * entity, and only the copy of the last one would be kept.
 *
 * A field hidden by the ACL rule of its configuration (`acl`), evaluated with the entity being set, is left as it is:
 * the form does not send a value that the user has not seen. Its rule is evaluated again at each write, so that a field
 * displayed after a change of the entity gets its initial value with that change.
 *
 * The initial values are written by the setter of the entity, so that no write skips them, whether the value comes from
 * outside the form (an opening, a loaded entity, a merged event) or from one of its fields through `v-model:entity`.
 * The entity starts as an empty entity holding them.
 * @param fields - The definitions of the fields of the form, as a ref or getter, read each time the entity is set.
 * @returns The `entity` of the form.
 */
export function useFormEntity(
  fields: MaybeRefOrGetter<LinPulsarAttributeConfiguration[]>
): {
  /**
   * The entity of the form: setting it writes the initial value of the fields that need one.
   */
  entity: WritableComputedRef<Record<string, unknown>>;
} {
  const { isRuleAllowed } = useAclRule();
  const state = ref<Record<string, unknown>>({});
  const entity = computed({
    get: () => state.value,
    set: (value: Record<string, unknown>) => {
      const displayedFields = toValue(fields).filter((field) =>
        isRuleAllowed(field.acl, value)
      );

      state.value = initializeFieldValues(value, displayedFields);
    },
  });

  entity.value = {};

  return { entity };
}
