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
  <q-page
    class="row justify-center q-pa-md generic-details-page"
    data-cy="generic-details-page"
  >
    <p
      v-if="isAccessDenied"
      class="col-12 col-md-10 col-lg-10 q-ma-none generic-details-page--access-denied"
      data-cy="generic-details-page_access-denied"
    >
      {{ deniedMessage }}
    </p>
    <div
      v-else
      class="col-12 col-md-10 col-lg-10"
    >
      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.before`"
        :entity="entity || {}"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :parent-path="parentPath"
      />

      <div
        class="row items-center justify-between q-mb-md generic-details-page--header"
      >
        <div class="row items-center q-gutter-x-md">
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.header.prefix`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
          />
          <h1
            v-if="te('title')"
            class="q-ma-none text-h5 generic-details-page--title"
            data-cy="generic-details-page_title"
          >
            {{ t('title') }}
          </h1>
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.header.suffix`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
          />
        </div>
        <div
          v-if="options.enableActions !== false"
          class="generic-details-page--actions"
        >
          <ButtonsCard
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :show-confirm-button="false"
            @cancel="goBack"
          >
            <template #append-buttons>
              <LinPulsarZoneRenderer
                v-if="isActionsAllowed"
                :zone="`${instanceId}.header.actions`"
                :entity="entity || {}"
                :instance-id="instanceId"
                :ui-namespace="uiNamespace"
                :i18n-scope="i18nScope"
                :parent-path="parentPath"
              />
              <q-btn
                v-if="isEditAllowed"
                v-bind="uiProps.editButton"
                class="buttons-card--edit-button"
                :label="t('ButtonsCard.edit')"
                data-cy="button_edit"
                :to="editRoute"
              />
            </template>
          </ButtonsCard>
        </div>
      </div>

      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.after`"
        :entity="entity || {}"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :parent-path="parentPath"
      />

      <div class="row q-gutter-sm generic-details-page--content">
        <div
          class="flex column col-auto generic-details-page--content--side-left"
        >
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.side-left`"
            :entity="entity || {}"
            :entity-id="entityId"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
            :is-loading="isLoading"
          />
        </div>

        <div class="col generic-details-page--content--main">
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.content.before`"
            :entity="entity || {}"
            :entity-id="entityId"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
            :is-loading="isLoading"
          />

          <EntityDetailsCard
            v-for="section in options.sections"
            :key="section.key"
            :entity="entity || {}"
            :field-order="section.fieldOrder"
            :formatters="section.formatters"
            :show-remaining-fields="section.showRemainingFields || false"
            :is-loading="isLoading"
            :is-entity-loaded="isEntityLoaded"
            :instance-id="instanceId"
            :ui-namespace="`${uiNamespace}.sections.${section.key}`"
            :i18n-scope="`${i18nScope}.sections.${section.key}`"
            class="q-mb-md q-px-md generic-details-page--section"
            :data-cy="`details-section_${section.key}`"
          />

          <LinPulsarZoneRenderer
            :zone="`${instanceId}.content.after`"
            :entity="entity || {}"
            :entity-id="entityId"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
            :is-loading="isLoading"
          />
        </div>

        <div
          class="flex column col-auto generic-details-page--content--side-right"
        >
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.side-right`"
            :entity="entity || {}"
            :entity-id="entityId"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :parent-path="parentPath"
            :is-loading="isLoading"
          />
        </div>
      </div>
    </div>
  </q-page>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type { LinPulsarQBtnProps, UiEvent } from '@linagora/lin-pulsar-core';
import {
  getEntityById,
  getModuleHostConfiguration,
  LinPulsarZoneRenderer,
  uiEventSubject,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ButtonsCard from '../components/card/ButtonsCard.vue';
import EntityDetailsCard from '../components/card/EntityDetailsCard.vue';
import { useApiEndpointContext } from '../composables/useApiEndpointContext';
import { useRoutePathContext } from '../composables/useRoutePathContext';
import { useAclRule } from '../composables/useAclRule';
import { useActionAcl } from '../composables/useActionAcl';
import { validateActionAcl } from '../services/aclService';
import { useEntityAccessDenial } from '../composables/useEntityAccessDenial';
import { isNotFoundOrDenied } from '../services/httpErrorService';
import type { ModuleGenericDetailsPageOptions } from '../types/ModuleGenericDetailsPageOptions';

const route = useRoute();
const apiEndpointContext = useApiEndpointContext();
const routePathContext = useRoutePathContext();
const router = useRouter();
const instanceId = computed<string>(() => route.meta.instanceId as string);
const entityId = computed(() => route.params.id as string);
const i18nScope = computed<string>(() => `${instanceId.value}`);
const uiNamespace = computed(() => `${instanceId.value}`);
const options = computed(
  () =>
    getModuleHostConfiguration<ModuleGenericDetailsPageOptions>(
      instanceId.value
    )!.options
);
const parentPath = computed(() => options.value.parentPath);

const { t, te } = useScopedI18n(i18nScope.value);
const { Notify } = useNotify();
const { ui } = useUiDesign();
const { renderString } = useNunjucks();

const entity = ref<Record<string, unknown> | null>(null);

/**
 * Whether the entity is loaded. The actions wait for it: evaluated with an empty entity, a rule on its attributes could
 * allow them until the load ends, and the edit path would be rendered without its identifier.
 */
const isEntityLoaded = computed(() => entity.value !== null);

const { can } = useActionAcl(
  () => options.value.acl,
  () => entity.value,
  isEntityLoaded
);

/**
 * Whether the edit button is displayed: an edit path is set and the `edit` ACL is allowed for the loaded entity.
 */
const isEditAllowed = computed(() => !!options.value.editPath && can('edit'));

/**
 * Whether the components of the `header.actions` zone are displayed: the `actions` ACL is allowed for the loaded
 * entity.
 */
const isActionsAllowed = computed(() => can('actions'));

const { isRuleAllowed } = useAclRule();
const { denyAccess, isAccessDenied, deniedMessage } = useEntityAccessDenial(
  i18nScope.value
);

/**
 * Rule deciding whether the loaded entity can be displayed. It is only read from an explicit `view` key: the array form
 * and the `default` rule of the ACL apply to the actions only.
 */
const viewRule = computed(() => {
  const acl = options.value.acl;
  return Array.isArray(acl) ? undefined : acl?.view;
});

/**
 * Whether the loaded entity can be displayed: the ACL of the page is valid and its `view` rule is allowed. An invalid
 * ACL, such as a string, refuses the entity as it refuses every action of the page (`validateActionAcl`), instead of
 * being read as no `view` rule.
 * @param loadedEntity - The loaded entity, given to the `view` rule.
 * @returns Whether the entity can be displayed.
 */
function isViewAllowed(loadedEntity: Record<string, unknown>): boolean {
  return (
    validateActionAcl(options.value.acl) &&
    isRuleAllowed(viewRule.value, loadedEntity)
  );
}

const isLoading = ref<boolean>(false);
let eventSubscription: Subscription;
// A load may end after the page is left (another entity, another module): it must then neither notify nor navigate.
let isUnmounted = false;

const uiProps = computed(() => ({
  editButton: ui<LinPulsarQBtnProps>(
    `${uiNamespace.value}.buttons-card.edit-button`,
    'q-btn'
  ),
}));

/**
 * Loads the entity data based on the route identifier. When the entity is not found, its access is denied by the API,
 * or `isViewAllowed` refuses it, denies the access (`useEntityAccessDenial`): the page displays the denial and is
 * replaced with the landing route of the user, unless it is that route itself. On another failure, notifies the user
 * and navigates back. When the page was left meanwhile, nothing is notified nor navigated, and the `view` rule is not
 * evaluated. The `view` rule is evaluated outside the load: an error it throws is a bug, not a load failure, and
 * propagates.
 */
async function loadData() {
  isLoading.value = true;
  let loadedEntity: Record<string, unknown>;
  try {
    loadedEntity = await getEntityById<Record<string, unknown>>(
      instanceId.value,
      entityId.value,
      apiEndpointContext.value
    );
  } catch (error) {
    if (isUnmounted) {
      return;
    }

    if (isNotFoundOrDenied(error)) {
      denyAccess();
      return;
    }

    Notify({
      type: 'negative',
      message: t('error'),
    });
    goBack();
    return;
  } finally {
    isLoading.value = false;
  }

  // The options follow the current route: once the page is left, they are those of another module, if any.
  if (isUnmounted) {
    return;
  }

  if (isViewAllowed(loadedEntity)) {
    entity.value = loadedEntity;
  } else {
    denyAccess();
  }
}

/**
 * Route of the edit page of the current entity, resolved by rendering the configured `editPath`
 * template with the loaded entity (`entity`), the parameters of the current route (`params`) and the
 * current query string (`query`) as context (e.g. `"/applications/{{ entity.id }}/edit"`). Bound to
 * the edit button link so that the router handles a click while the browser keeps its link
 * controls, such as opening the route in a new tab.
 * Undefined when no `editPath` is configured, the button not being rendered in that case.
 */
const editRoute = computed(() =>
  options.value.editPath
    ? renderString(options.value.editPath, {
        entity: entity.value ?? {},
        ...routePathContext.value,
      })
    : undefined
);

/**
 * Navigates back to the previous page, using the browser history when possible and falling back to
 * the parent route otherwise.
 *
 * The target path is built by rendering `parentPath` as a Nunjucks template with the loaded entity
 * (`entity`), the parameters of the current route (`params`) and the current query string
 * (`query`) as context, so the redirect URL can reference any of them (e.g.
 * `"/groups/{{ query.groupId }}/members"` or `"/structures/{{ params.structureId }}/hierarchies"`).
 *
 * This is also called from `loadData()` when the entity fails to load, with `entity` still empty.
 */
function goBack() {
  if (router.options.history.state.back) {
    router.back();
  } else {
    router.push(
      renderString(parentPath.value, {
        entity: entity.value ?? {},
        ...routePathContext.value,
      })
    );
  }
}

onMounted(() => {
  eventSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (options.value?.reloadDetailsOn?.includes(event.key)) {
      loadData();
    }
  });
  loadData();
});

onUnmounted(() => {
  isUnmounted = true;
  eventSubscription?.unsubscribe();
});
</script>

<style scoped></style>
