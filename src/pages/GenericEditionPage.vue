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
    class="row justify-center q-pa-md generic-edition-page"
    data-cy="generic-edition-page"
  >
    <div class="col-12 col-md-10 col-lg-10">
      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.before`"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
      />
      <div
        class="row items-center justify-between q-mb-md generic-edition-page--header"
      >
        <div class="row items-center q-gutter-x-md">
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.header.prefix`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
          />
          <h1
            v-if="te('title')"
            class="q-ma-none text-h5 generic-edition-page--title"
            data-cy="generic-edition-page_title"
          >
            {{ t('title') }}
          </h1>
          <LinPulsarZoneRenderer
            :zone="`${instanceId}.header.suffix`"
            :entity="entity || {}"
            :instance-id="instanceId"
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
          />
        </div>
        <div class="generic-edition-page--actions">
          <ButtonsCard
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            :show-confirm-button="false"
            :show-cancel-button="false"
          >
            <template #append-buttons>
              <LinPulsarZoneRenderer
                :zone="`${instanceId}.header.actions`"
                :entity="entity || {}"
                :instance-id="instanceId"
                :ui-namespace="uiNamespace"
                :i18n-scope="i18nScope"
              />
            </template>
          </ButtonsCard>
        </div>
      </div>

      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.after`"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
      />

      <LinPulsarZoneRenderer
        :zone="`${instanceId}.content.before`"
        :entity="entity || {}"
        :entity-id="entityId"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :is-loading="isLoading"
      />

      <q-form
        class="generic-edition-page--form"
        @submit="save"
      >
        <q-card
          v-for="formSection in options.formSections"
          v-bind="uiProps.card[formSection.id]"
          :key="formSection.id"
          :data-cy="`form-section-card_${formSection.id}`"
          class="column justify-center q-mb-md form-fields-grid generic-edition-page--form-section"
        >
          <q-card-section
            v-if="te(`formSections.${formSection.id}.title`)"
            v-bind="uiProps.headerSection[formSection.id]"
            class="generic-edition-page--form-section--header"
          >
            <h4
              :data-cy="`form-section-title_${formSection.id}`"
              class="full-width text-subtitle1 text-weight-medium q-mb-xs generic-edition-page--form-section--title"
            >
              {{ t(`formSections.${formSection.id}.title`) }}
            </h4>
            <p
              v-if="te(`formSections.${formSection.id}.description`)"
              :data-cy="`form-section-description_${formSection.id}`"
              class="text-caption text-grey-7 q-ma-none generic-edition-page--form-section--description"
            >
              {{ t(`formSections.${formSection.id}.description`) }}
            </p>
          </q-card-section>

          <q-card-section
            v-bind="uiProps.fieldsSection[formSection.id]"
            class="row justify-start q-col-gutter-md generic-edition-page--form-section--fields"
            :data-cy="`field-container_${formSection.id}`"
          >
            <entity-attribute-field
              v-for="field in formSection.fields"
              :key="field.name"
              v-model:entity="entity"
              :instance-id="instanceId"
              :definition="field"
              :i18n-scope="i18nScope"
              :class="
                ['TextArea', 'Tree', 'GroupedDynamicList'].includes(field.input)
                  ? 'col-12'
                  : 'col-12 col-sm-6 col-md-4'
              "
              :ui-namespace="`${uiNamespace}.form-section-${formSection.id}`"
            />
          </q-card-section>
        </q-card>

        <div class="generic-edition-page--actions">
          <ButtonsCard
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            confirm-btn-type="submit"
            :is-loading="isLoading"
            @cancel="goBack"
          >
            <template #append-buttons>
              <LinPulsarZoneRenderer
                :zone="`${instanceId}.content.actions`"
                :is-loading="isLoading"
                :entity="entity || {}"
                :instance-id="instanceId"
                :ui-namespace="uiNamespace"
                :i18n-scope="i18nScope"
              />
            </template>
          </ButtonsCard>
        </div>
      </q-form>

      <LinPulsarZoneRenderer
        :zone="`${instanceId}.content.after`"
        :entity="entity || {}"
        :entity-id="entityId"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :is-loading="isLoading"
      />
    </div>
  </q-page>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
} from '@linagora/lin-pulsar-core';
import {
  getEntityById,
  getModuleHostConfiguration,
  LinPulsarZoneRenderer,
  updateEntity,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ButtonsCard from '../components/card/ButtonsCard.vue';
import EntityAttributeField from '../components/field/EntityAttributeField.vue';
import { useApiEndpointContext } from '../composables/useApiEndpointContext';
import { useFormEntity } from '../composables/useFormEntity';
import { useRoutePathContext } from '../composables/useRoutePathContext';
import type {
  GenericEditionPageUIProps,
  ModuleGenericEditionPageOptions,
} from '../types/ModuleGenericEditionPageOptions';

const router = useRouter();
const route = useRoute();
const apiEndpointContext = useApiEndpointContext();
const routePathContext = useRoutePathContext();

const entityId = computed(() => route.params.id as string);
const instanceId = computed<string>(() => route.meta.instanceId as string);
const i18nScope = computed<string>(() => `${instanceId.value}`);
const uiNamespace = computed<string>(() => `${instanceId.value}`);
const moduleConfig = computed(() =>
  getModuleHostConfiguration<ModuleGenericEditionPageOptions>(instanceId.value)
);
const options = computed(() => moduleConfig.value.options);
const formFields = computed(() =>
  options.value.formSections.flatMap(({ fields }) => fields)
);

const { entity } = useFormEntity(formFields);
const isLoading = ref(false);
// A load may end after the page is left (another entity, another module): it must then neither notify nor navigate.
let isUnmounted = false;

const { t, te } = useScopedI18n(i18nScope.value);
const { Notify } = useNotify();
const { renderString } = useNunjucks();
const { ui } = useUiDesign();

const uiProps = computed(() =>
  options.value.formSections.reduce<GenericEditionPageUIProps>(
    (acc, { id }) => {
      const formSectionUiNamespace = `${uiNamespace.value}.form-section-${id}`;

      acc.card[id] = ui<LinPulsarQCardProps>(formSectionUiNamespace, 'q-card');
      acc.headerSection[id] = ui<LinPulsarQCardSectionProps>(
        `${formSectionUiNamespace}.header-section`,
        'q-card-section'
      );
      acc.fieldsSection[id] = ui<LinPulsarQCardSectionProps>(
        `${formSectionUiNamespace}.fields-section`,
        'q-card-section'
      );

      return acc;
    },
    { card: {}, headerSection: {}, fieldsSection: {} }
  )
);

/**
 * Updates the entity and redirects to the entity details page.
 * @returns A promise that resolves when the entity edition process is complete.
 */
function save(): Promise<void> {
  isLoading.value = true;

  return updateEntity<Record<string, unknown>, Record<string, unknown>>(
    instanceId.value,
    entityId.value,
    entity.value,
    apiEndpointContext.value
  )
    .then(() => {
      Notify({
        type: 'positive',
        message: t('success'),
      });
      goBack();
    })
    .catch(() => {
      Notify({
        type: 'negative',
        message: t('error'),
      });
    })
    .finally(() => {
      isLoading.value = false;
    });
}

/**
 * Navigates back to the parent path.
 *
 * The target path is built by rendering `parentPath` as a Nunjucks template with the edited entity
 * (`entity`), the parameters of the current route (`params`) and the current query string
 * (`query`) as context, so the redirect URL can reference any of them (e.g.
 * `"/groups/{{ query.groupId }}/members"` or `"/structures/{{ params.structureId }}/hierarchies"`).
 *
 * This is also the post-save redirect, and it is reached with `entity` still empty when the initial
 * load failed.
 */
function goBack() {
  router.push(
    renderString(options.value.parentPath, {
      entity: entity.value ?? {},
      ...routePathContext.value,
    })
  );
}

/**
 * Loads the entity data based on the route identifier. On failure, notifies the user and navigates back, unless the
 * page was left meanwhile.
 */
async function loadData() {
  isLoading.value = true;
  try {
    entity.value = await getEntityById<Record<string, unknown>>(
      instanceId.value,
      entityId.value,
      apiEndpointContext.value
    );
  } catch {
    if (isUnmounted) {
      return;
    }

    Notify({
      type: 'negative',
      message: t('error'),
    });
    goBack();
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  loadData();
});

onUnmounted(() => {
  isUnmounted = true;
});
</script>

<style lang="scss" scoped>
// Reserve the height taken by header action buttons (36px button + 16px
// card padding + 16px top margin) so the title keeps the same vertical
// position whether or not header actions are configured.
.generic-edition-page--header {
  min-height: 68px;
}
</style>
