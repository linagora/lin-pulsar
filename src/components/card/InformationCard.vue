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
    class="information-card"
    v-bind="uiProps.card"
  >
    <q-card-section
      v-bind="uiProps.titleSection"
      class="row justify-start items-center q-pa-sm"
    >
      <q-icon
        v-if="uiProps.icon.name"
        v-bind="uiProps.icon"
        class="q-mr-sm"
        size="sm"
      />
      <span
        class="text-italic information-card--title"
        data-cy="title"
      >
        {{ label }}
      </span>
    </q-card-section>
    <q-card-section
      v-bind="uiProps.contentSection"
      class="q-pa-sm q-pl-xl"
    >
      <slot
        v-if="isLoading"
        name="loading"
      >
        <blur-loader width="lg" />
      </slot>
      <slot v-else>
        <vue-json-pretty
          v-if="jsonData !== undefined"
          :data="jsonData"
          show-length
          show-icon
          class="information-card--json"
          data-cy="value"
        />
        <pre
          v-else-if="jinjaText !== undefined"
          class="information-card--jinja"
          data-cy="value"
          >{{ jinjaText }}</pre>
        <div
          v-else-if="listItems"
          class="information-card--list"
          data-cy="value"
        >
          <q-chip
            v-for="(item, index) in listItems"
            :key="index"
            v-bind="uiProps.chip"
            :label="item"
          />
        </div>
        <span
          v-else
          class="text-bold information-card--content"
          data-cy="value"
        >
          <entity-link
            v-if="isLink"
            :entity="entity"
            :to="to ?? ''"
            :route-dependencies="routeDependencies"
            :acl="linkAcl"
          >
            {{ displayValue }}
          </entity-link>
          <template v-else>{{ displayValue }}</template>
        </span>
      </slot>
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQChipProps,
  LinPulsarQIconProps,
} from '@linagora/lin-pulsar-core';
import { useUiDesign } from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import VueJsonPretty from 'vue-json-pretty';
import type { JSONDataType } from 'vue-json-pretty/types/utils';
import 'vue-json-pretty/lib/styles.css';
import type { InformationCardProps } from '../../types/InformationCard';
import BlurLoader from '../loader/BlurLoader.vue';
import EntityLink from '../link/EntityLink.vue';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = withDefaults(defineProps<InformationCardProps>(), {
  label: '',
  isLoading: false,
  type: 'text',
});

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

/**
 * Whether the value is considered empty and rendered as a dash.
 * @param value - Value to check.
 * @returns True when the value is undefined, null or an empty string.
 */
function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

/**
 * Items rendered as chips when `type` is `list` and the value is a list holding non-empty items, or `undefined`
 * otherwise (other type, value that is not a list, list without items).
 */
const listItems = computed<string[] | undefined>(() => {
  if (props.type !== 'list' || !Array.isArray(props.value)) {
    return undefined;
  }

  const items = props.value.filter((item) => !isEmpty(item)).map(String);
  return items.length ? items : undefined;
});

/**
 * Whether the value is rendered as a dash: an empty value, a blank one with `type: 'link'`, which would otherwise
 * render a link without visible text, or a list without items with `type: 'list'`.
 */
const isValueEmpty = computed(
  () =>
    isEmpty(props.value) ||
    (props.type === 'link' && String(props.value).trim() === '') ||
    (props.type === 'list' && Array.isArray(props.value) && !listItems.value)
);

/**
 * Value rendered in the content section: falls back to a dash when the value is empty, so empty attributes remain
 * visible.
 */
const displayValue = computed(() => {
  if (isValueEmpty.value) {
    return '-';
  }

  return props.value;
});

/**
 * Data rendered by the JSON viewer when `type` is `json`, or `undefined` when the value must be
 * rendered as text (other type, empty value, invalid JSON string or non-serializable value).
 *
 * The value goes through a JSON round trip so that the viewer only receives plain JSON data:
 * circular references and BigInt values fall back to text instead of breaking the render.
 */
const jsonData = computed<JSONDataType | undefined>(() => {
  if (props.type !== 'json' || isEmpty(props.value)) {
    return undefined;
  }

  try {
    const json =
      typeof props.value === 'string'
        ? props.value
        : JSON.stringify(props.value);
    return json === undefined ? undefined : JSON.parse(json);
  } catch {
    return undefined;
  }
});

/**
 * JSON strings (kept as is, so expressions inside them are not masked) or Jinja expressions (`{{ ... }}`, masked
 * to make a JSON-shaped template parsable).
 */
const JINJA_EXPRESSION = /"(?:\\.|[^\\"])*"|\{\{[\s\S]*?\}\}/g;

/**
 * Text rendered when `type` is `jinja`, or `undefined` otherwise (other type or empty value).
 *
 * When the template is JSON-shaped, it is indented: each `{{ ... }}` expression is replaced by a placeholder string,
 * the result is parsed and pretty-printed, then the expressions are restored. Otherwise (e.g. `{% ... %}` blocks
 * breaking the JSON structure), the raw template is returned.
 */
const jinjaText = computed<string | undefined>(() => {
  if (props.type !== 'jinja' || isEmpty(props.value)) {
    return undefined;
  }

  const raw = String(props.value);
  const expressions: string[] = [];
  const masked = raw.replace(JINJA_EXPRESSION, (match) =>
    match.startsWith('"') ? match : `"__jinja_${expressions.push(match) - 1}__"`
  );

  try {
    return JSON.stringify(JSON.parse(masked), null, 2).replace(
      /"__jinja_(\d+)__"/g,
      (_, index) => expressions[Number(index)]
    );
  } catch {
    return raw;
  }
});

/**
 * Whether the value is rendered by an `EntityLink` (`type: 'link'` with a destination and a value), which
 * renders it as plain text while the destination is unresolved.
 */
const isLink = computed(
  () => props.type === 'link' && !!props.to && !isValueEmpty.value
);

const { ui } = useUiDesign();
const localUiNamespace = `${props.uiNamespace}.information-card`;
const uiProps = {
  card: ui<LinPulsarQCardProps>(localUiNamespace, 'q-card'),
  icon: ui<LinPulsarQIconProps>(localUiNamespace, 'q-icon'),
  chip: ui<LinPulsarQChipProps>(localUiNamespace, 'q-chip'),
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

<style scoped>
.information-card {
  min-width: 350px;
}

.information-card--json,
.information-card--jinja {
  max-height: 400px;
  overflow: auto;
}

.information-card--jinja {
  margin: 0;
  font-family: monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Override vue-json-pretty default colors to meet WCAG AA contrast (4.5:1) on a white card. */
.information-card--json :deep(.vjs-value-string) {
  color: #1a7f37;
}

.information-card--json :deep(.vjs-value-number),
.information-card--json :deep(.vjs-value-boolean) {
  color: #0b5cad;
}

.information-card--json :deep(.vjs-value-null),
.information-card--json :deep(.vjs-value-undefined) {
  color: #a626a4;
}
</style>
