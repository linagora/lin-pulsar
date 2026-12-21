<!--
  Copyright (C) 2026 Linagora

  This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
  Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
  any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
  LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
  which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
  of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
  Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
  sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
  as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
  and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
  intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
  <http://www.linagora.com/licenses/> for more details.

  This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
  warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
  details.

  You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
  LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
  General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
  LinOpenFactory software.
-->

<template>
  <!-- v8 ignore start -->
  <q-badge
    v-if="isAllowedByAcl"
    v-bind="uiProps"
  >
    {{ t(labelKey) }}
  </q-badge>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQBadgeProps } from '@linagora/lin-pulsar-core';
import {
  getNestedValue,
  getUiDesign,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { type StatusBadgeProps } from '../../types/statusBadge';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = defineProps<StatusBadgeProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const { t, te } = useI18n();
const { ui } = useUiDesign();

/** Value of the badge: `false` and `0` are values; a missing, null or empty value falls back to `defaultValue`. */
const statusValue = computed(() => {
  const value = getNestedValue(props.entity, props.valueKey);
  return value === undefined || value === null || value === ''
    ? props.defaultValue
    : value;
});

/**
 * Translation key of the label: the value under the value key (`StatusBadge.<valueKey>.<value>`) when this translation
 * exists, so that two badges reading different keys can label the same value, such as `true`, differently; the value
 * alone (`StatusBadge.<value>`) otherwise.
 */
const labelKey = computed(() => {
  const specificKey = `StatusBadge.${props.valueKey}.${statusValue.value}`;
  return te(specificKey) ? specificKey : `StatusBadge.${statusValue.value}`;
});

/**
 * Design namespace of the badge, chosen as the label: the value under the value key (`status-badge.<valueKey>.<value>`)
 * when a design exists there, the value alone (`status-badge.<value>`) otherwise.
 */
const designNamespace = computed(() => {
  const specificNamespace = `status-badge.${props.valueKey}.${statusValue.value}`;
  return getNestedValue(getUiDesign(), specificNamespace) === undefined
    ? `status-badge.${statusValue.value}`
    : specificNamespace;
});

const uiProps = computed(() =>
  ui<LinPulsarQBadgeProps>(designNamespace.value, 'q-badge')
);
</script>
