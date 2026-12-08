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
  <router-link
    v-if="isLinked"
    class="entity-link"
    data-cy="entity-link"
    :to="targetRoute"
  >
    <slot>{{ t('title', entity ?? {}) }}</slot>
  </router-link>
  <span
    v-else
    class="entity-link entity-link--unresolved"
    data-cy="entity-link_unresolved"
  >
    <slot>{{ t('title', entity ?? {}) }}</slot>
  </span>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import { useScopedI18n } from '@linagora/lin-pulsar-core';
import { computed } from 'vue';
import { useDisplayAcl } from '../../composables/useDisplayAcl';
import { useTemplatedRoute } from '../../composables/useTemplatedRoute';
import type { EntityLinkProps } from '../../types/entityLink';

const props = defineProps<EntityLinkProps>();

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix ? `${prefix}.EntityLink` : 'EntityLink';
});

const { t } = useScopedI18n(localI18nScope.value);

/**
 * While a declared dependency is missing, the label is rendered as plain text instead of a link
 * pointing to a wrongly rendered destination.
 */
const {
  renderedRoute,
  areRouteDependenciesSatisfied: areDependenciesSatisfied,
} = useTemplatedRoute(
  () => ({ entity: props.entity ?? {} }),
  () => props.to,
  () => props.routeDependencies ?? []
);

/**
 * Absolute path of the application: a single slash, not followed by a slash or a backslash. A
 * destination starting with two slashes or backslashes is read by the browser as another site, and
 * a relative one is resolved by the router against the current route, which can also reach one.
 */
const APP_PATH = /^\/(?![/\\])/;

/**
 * Route the link targets, rendered from the `to` template with the entity. Bound as a router
 * link so that a click navigates in the single-page application, while the browser keeps its
 * link controls, such as opening the route in a new tab. Only an absolute path of the application
 * renders a link: an empty destination, which would point to the current route, a relative one or
 * one pointing to another site renders the label as plain text.
 */
const targetRoute = computed(() => {
  // Browsers drop tabs and line breaks from URLs, so `/\t/site` would also open another site.
  const route = renderedRoute.value.replace(/[\t\n\r]/g, '').trim();
  return APP_PATH.test(route) ? route : '';
});

/** Whether the link is allowed, according to its ACL rule evaluated with the entity. */
const isLinkAllowed = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

/**
 * Whether the label is rendered as a link: when the link is allowed by its ACL rule, its dependencies are satisfied and
 * its destination is an absolute path of the application. Otherwise the label is rendered as plain text.
 */
const isLinked = computed(
  () =>
    isLinkAllowed.value &&
    areDependenciesSatisfied.value &&
    targetRoute.value !== ''
);
</script>

<style scoped></style>
