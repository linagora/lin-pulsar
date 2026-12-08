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
    class="superset-widget-card"
    :data-cy="`superset-widget-card--${dashboardSlug}`"
    v-bind="uiProps.card"
  >
    <q-card-section
      v-if="te(`slug.${dashboardSlug}.title`)"
      v-bind="uiProps.titleSection"
      class="superset-widget-card--title"
    >
      <h4
        class="text-subtitle1"
        :data-cy="`superset-widget-card-title--${dashboardSlug}`"
      >
        {{ t(`slug.${dashboardSlug}.title`) }}
      </h4>
    </q-card-section>
    <q-inner-loading :showing="loading" />
    <q-card-section
      v-bind="uiProps.contentSection"
      :style="style"
    >
      <div
        ref="mountPoint"
        class="superset-mount"
        :data-cy="`superset-widget-card-mount--${dashboardSlug}`"
      />
    </q-card-section>
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount, computed, watch } from 'vue';
import { embedDashboard } from '@superset-ui/embedded-sdk';
import {
  getHttpClient,
  type LinPulsarQCardProps,
  type LinPulsarQCardSectionProps,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { SupersetWidgetCardProps } from '../../types/supersetWidgetCard';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = defineProps<SupersetWidgetCardProps>();

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const mountPoint = ref<HTMLElement | null>(null);
const loading = ref(true);
let dashboardId: string | undefined = props.dashboardId;

let unmountFn: (() => void) | null = null;

/**
 * Generation of the current mount, incremented by every mount and unmount. A mount compares it after each of its
 * requests: a different value means that the card was hidden or unmounted meanwhile, so the mount is abandoned.
 */
let mountGeneration = 0;

const { Notify } = useNotify();
const { render } = useNunjucks();
const nunjucksContext = computed(() => ({
  entity: props.entity ?? {},
}));
const { t, te } = useScopedI18n(`${props.i18nScope}.SupersetWidgetCard`);
const { ui } = useUiDesign();

const localUiNamespace = `${props.uiNamespace}.superset-widget-card`;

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

/**
 * Fetches a guest token for the Superset dashboard.
 *
 * The token request includes the dashboard slug, the optional dashboard ID,
 * and the rendered RLS identifier when configured.
 * @returns A promise resolving to the Superset guest token.
 */
async function fetchGuestToken(): Promise<string> {
  return getHttpClient()
    .post<{
      /**
       * Superset guest token used to authenticate access
       * to an embedded dashboard.
       */
      token: string;
    }>('/superset/token', {
      dashboardSlug: props.dashboardSlug,
      dashboardId,
      rlsId: render(props.rlsId, nunjucksContext.value),
    })
    .then(({ data }) => data.token);
}

/**
 * Retrieves the Superset dashboard ID associated with the configured dashboard slug.
 * @returns A promise resolving to the Superset dashboard ID.
 */
async function getDashboardId(): Promise<string> {
  return getHttpClient()
    .get<string>(`/superset/dashboard-id/${props.dashboardSlug}`)
    .then(({ data }) => data);
}

/**
 * Mounts the Superset dashboard into the widget mount point.
 *
 * If no dashboard ID was provided through the component props, the dashboard ID
 * is first resolved from its slug. The dashboard is then embedded using a
 * Superset guest token and the configured UI options.
 *
 * The widget displays a loading state while the dashboard is being initialized
 * and notifies the user if the embedding fails. When the card is hidden or unmounted
 * before the end of the mount, the mount is abandoned: a dashboard embedded meanwhile is
 * unmounted at once, and a failure is neither notified nor thrown.
 * @param element - The mount point of the dashboard.
 * @returns A promise resolving when the dashboard mounting process is complete.
 */
async function mountWidget(element: HTMLElement) {
  const generation = ++mountGeneration;
  /**
   * Whether this mount was abandoned: the card was hidden or unmounted since it started.
   * @returns Whether a later mount or an unmount happened meanwhile.
   */
  const isAbandoned = () => generation !== mountGeneration;
  loading.value = true;

  try {
    if (!dashboardId) {
      dashboardId = await getDashboardId();
    }
    if (isAbandoned()) {
      return;
    }

    const { unmount } = await embedDashboard({
      id: dashboardId,
      supersetDomain: props.supersetDomain,
      mountPoint: element,
      fetchGuestToken,
      dashboardUiConfig: {
        hideTitle: true,
        hideChartControls: true,
        hideTab: true,
        filters: {
          expanded: false,
          visible: false,
        },
        ...props.uiConfig,
      },
    });

    if (isAbandoned()) {
      unmount();
      return;
    }
    unmountFn = unmount;
  } catch (error) {
    if (isAbandoned()) {
      return;
    }
    Notify({
      type: 'negative',
      message: t('error'),
    });
    throw error;
  } finally {
    if (!isAbandoned()) {
      loading.value = false;
    }
  }
}

/**
 * Unmounts the embedded dashboard, if any, and abandons the mount in progress, if any.
 */
function unmountWidget() {
  mountGeneration++;
  unmountFn?.();
  unmountFn = null;
}

/**
 * Mounts the dashboard once its mount point is rendered, that is once the card is displayed, and unmounts it when the
 * card is hidden by its ACL rule: a hidden card requests no guest token.
 */
watch(
  mountPoint,
  (element) => {
    if (element) {
      mountWidget(element);
    } else {
      unmountWidget();
    }
  },
  { flush: 'post' }
);

onBeforeUnmount(() => {
  unmountWidget();
});
</script>

<style scoped>
.superset-widget-card {
  position: relative;
  width: 100%;
}

.superset-mount {
  width: 100%;
  height: 100%;
  display: flex;
}

.superset-mount :deep(iframe) {
  width: 100% !important;
  height: 100% !important;
  border: none;
  display: block;
}
</style>
