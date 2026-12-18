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
  <q-card
    v-if="isAllowedByAcl"
    class="entity-details-card"
    v-bind="uiProps.card"
  >
    <q-card-section
      v-if="showTitleSection"
      v-bind="uiProps.titleSection"
      class="row items-center no-wrap entity-details-card--title"
    >
      <h4
        v-if="te('title')"
        class="text-subtitle1"
      >
        {{ t('title') }}
      </h4>
      <div
        v-if="hasHeaderActions"
        class="q-ml-auto row items-center q-gutter-sm"
      >
        <LinPulsarZoneRenderer
          :zone="headerActionsZone"
          :entity="entity"
          :instance-id="instanceId"
          :ui-namespace="localUiNamespace"
          :i18n-scope="localI18nScope"
        />
      </div>
    </q-card-section>
    <q-card-section v-bind="uiProps.contentSection">
      <div class="flex entity-details-card--container">
        <information-card
          v-for="field in fieldNames"
          :key="field"
          :label="t(`attributes.${field}`)"
          :value="values[field]"
          :type="formatsByField.get(field)?.type"
          :entity="entity"
          :to="formatsByField.get(field)?.to"
          :route-dependencies="formatsByField.get(field)?.routeDependencies"
          :link-acl="formatsByField.get(field)?.linkAcl"
          :is-loading="isLoading"
          class="q-ma-sm"
          :ui-namespace="`${localUiNamespace}.${field}`"
          :data-cy="`information-card--${field}`"
        />
      </div>
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
} from '@linagora/lin-pulsar-core';
import {
  getNestedValue,
  LinPulsarZoneRenderer,
  useLinPulsarZoneStore,
  useScopedI18n,
  useUiDesign,
  useValueFormatter,
} from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import InformationCard from './InformationCard.vue';
import type { EntityDetailsCardProps } from '../../types/entityDetailsCard';
import { useDisplayAcl } from '../../composables/useDisplayAcl';
import { toTextList } from '../../services/fieldValueService';

const props = withDefaults(defineProps<EntityDetailsCardProps>(), {
  fieldOrder: () => [],
  showRemainingFields: false,
  isLoading: false,
  isEntityLoaded: true,
});

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const { formatValue } = useValueFormatter();
const { ui } = useUiDesign();
const localI18nScope = `${props.i18nScope}.EntityDetailsCard`;
const { t, te, translateOrDefault } = useScopedI18n(localI18nScope);
const { hasAllowedZoneEntries } = useLinPulsarZoneStore();

const fieldNames = computed<string[]>(() => {
  const entityFieldNames = Object.keys(props.entity);

  const result = [...props.fieldOrder];

  if (props.showRemainingFields) {
    entityFieldNames
      .filter((name) => !result.includes(name))
      .forEach((name) => result.push(name));
  }

  return result;
});

const formatsByField = computed(
  () => new Map((props.formatters ?? []).map((f) => [f.field, f]))
);

const values = computed<Record<string, unknown>>(() => {
  return fieldNames.value.reduce<Record<string, unknown>>((acc, name) => {
    const rawValue = getNestedValue(props.entity, name);
    const format = formatsByField.value.get(name);
    const value = format?.formatter
      ? formatValue(rawValue, format.formatter, format.formatOptions)
      : rawValue;
    if (format?.type === 'list') {
      // List items are kept as a list, a single value read as a list holding it as the form does, so that the
      // InformationCard renders them as chips.
      acc[name] = toTextList(value).map((item) =>
        translateOrDefault(item, `options.${name}.${item}`)
      );
    } else {
      // JSON values are kept raw so that the InformationCard can pretty-print them.
      acc[name] = format?.type === 'json' ? value : `${value ?? ''}`;
    }
    return acc;
  }, {});
});

const localUiNamespace = `${props.uiNamespace}.entity-details-card`;
const headerActionsZone = `${localUiNamespace}.header-actions`;

/**
 * Whether the `header-actions` zone is rendered: the entity is loaded, so that its actions never act on an empty entity,
 * and the zone holds a component allowed by its ACL rule for the entity of the card.
 */
const hasHeaderActions = computed(
  () =>
    props.isEntityLoaded &&
    hasAllowedZoneEntries(headerActionsZone, props.entity)
);

/** Whether the title section is rendered: the title is translated, or the `header-actions` zone is rendered. */
const showTitleSection = computed(() => te('title') || hasHeaderActions.value);

const uiProps = {
  card: ui<LinPulsarQCardProps>(localUiNamespace, 'q-card'),
  titleSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace}.title-section`,
    'q-card-section'
  ),
  contentSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace}.content-section`,
    'q-card-section'
  ),
};
</script>

<style scoped></style>
