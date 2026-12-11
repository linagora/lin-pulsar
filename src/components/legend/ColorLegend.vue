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
  <div
    v-if="isDisplayed"
    class="row items-center q-gutter-x-md q-mb-md color-legend"
    data-cy="color-legend"
  >
    <span
      v-if="title"
      class="color-legend--title"
    >
      {{ title }}
    </span>
    <span
      v-for="item in legendItems"
      :key="item.key"
      class="row items-center no-wrap color-legend--item"
      :data-cy="`color-legend_${item.key}`"
    >
      <q-icon
        name="circle"
        v-bind="item.uiProps"
        class="q-mr-xs"
      />
      {{ item.label }}
    </span>
  </div>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQIconProps } from '@linagora/lin-pulsar-core';
import { useScopedI18n, useUiDesign } from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import type { ColorLegendProps } from '../../types/colorLegend';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

// The hosting zone also injects attributes the legend does not use, such as `isLoading`: keep them off its element.
defineOptions({ inheritAttrs: false });

const props = defineProps<ColorLegendProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix ? `${prefix}.ColorLegend` : 'ColorLegend';
});

const { t, te } = useScopedI18n(localI18nScope.value);
const { ui } = useUiDesign();

const designNamespace = computed(() => {
  const prefix = props.uiNamespace || props.instanceId;
  return prefix ? `${prefix}.color-legend` : 'color-legend';
});

/** The title is optional: a legend without a `title` message shows its items alone. */
const title = computed(() => (te('title') ? t('title') : ''));

/**
 * Each item shows its label next to an icon colored by its design. A `name` in the design of the item, or in
 * `default.q-icon`, replaces the circle.
 */
const legendItems = computed(() =>
  props.items.map((key) => ({
    key,
    label: t(`${key}.label`),
    uiProps: ui<LinPulsarQIconProps>(
      `${designNamespace.value}.${key}`,
      'q-icon'
    ),
  }))
);

/** A legend without any item is not rendered, so that it leaves no empty row on the page. */
const isDisplayed = computed(
  () => isAllowedByAcl.value && legendItems.value.length > 0
);
</script>
