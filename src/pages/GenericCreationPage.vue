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
    class="row justify-center q-pa-md generic-creation-page"
    data-cy="generic-creation-page"
  >
    <div class="col-12 col-md-10 col-lg-10">
      <LinPulsarZoneRenderer
        :zone="`${instanceId}.header.before`"
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
      />
      <div
        class="row items-center justify-between q-mb-md generic-creation-page--header"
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
            class="q-ma-none text-h5 generic-creation-page--title"
            data-cy="generic-creation-page_title"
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
        <div class="generic-creation-page--actions">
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
        :instance-id="instanceId"
        :ui-namespace="uiNamespace"
        :i18n-scope="i18nScope"
        :is-loading="isLoading"
      />

      <q-form
        class="generic-creation-page--form"
        @submit="save"
        @reset="cancel"
      >
        <q-card
          v-for="formSection in options.formSections"
          v-show="displayedFormSections.includes(formSection)"
          v-bind="uiProps.card[formSection.id]"
          :key="formSection.id"
          :data-cy="`form-section-card_${formSection.id}`"
          class="column justify-center q-mb-md form-fields-grid generic-creation-page--form-section"
        >
          <q-card-section
            v-if="te(`formSections.${formSection.id}.title`)"
            v-bind="uiProps.headerSection[formSection.id]"
            class="generic-creation-page--form-section--header"
          >
            <h4
              :data-cy="`form-section-title_${formSection.id}`"
              class="full-width text-subtitle1 text-weight-medium q-mb-xs generic-creation-page--form-section--title"
            >
              {{ t(`formSections.${formSection.id}.title`) }}
            </h4>
            <p
              v-if="te(`formSections.${formSection.id}.description`)"
              :data-cy="`form-section-description_${formSection.id}`"
              class="text-caption text-grey-7 q-ma-none generic-creation-page--form-section--description"
            >
              {{ t(`formSections.${formSection.id}.description`) }}
            </p>
          </q-card-section>

          <q-card-section
            v-bind="uiProps.fieldsSection[formSection.id]"
            class="row justify-start q-col-gutter-md generic-creation-page--form-section--fields"
            :data-cy="`field-container_${formSection.id}`"
          >
            <LinPulsarZoneRenderer
              :zone="formSectionZoneName(formSection.id, 'prepend')"
              :entity="entity || {}"
              :instance-id="instanceId"
              :ui-namespace="`${uiNamespace}.form-section-${formSection.id}`"
              :i18n-scope="i18nScope"
            />
            <entity-attribute-field
              v-for="field in formSection.fields"
              :key="field.name"
              v-model:entity="entity"
              :instance-id="instanceId"
              :definition="field"
              :i18n-scope="i18nScope"
              :class="
                [
                  'TextArea',
                  'Tree',
                  'GroupedDynamicList',
                  'CheckboxList',
                ].includes(field.input)
                  ? 'col-12'
                  : 'col-12 col-sm-6 col-md-4'
              "
              :ui-namespace="`${uiNamespace}.form-section-${formSection.id}`"
            />
            <LinPulsarZoneRenderer
              :zone="formSectionZoneName(formSection.id, 'append')"
              :entity="entity || {}"
              :instance-id="instanceId"
              :ui-namespace="`${uiNamespace}.form-section-${formSection.id}`"
              :i18n-scope="i18nScope"
            />
          </q-card-section>
        </q-card>

        <div class="generic-creation-page--actions">
          <ButtonsCard
            :ui-namespace="uiNamespace"
            :i18n-scope="i18nScope"
            confirm-btn-type="submit"
            :is-loading="isLoading"
            @cancel="cancel"
          >
            <template #append-buttons>
              <LinPulsarZoneRenderer
                :zone="`${instanceId}.content.actions`"
                :entity="entity || {}"
                :instance-id="instanceId"
                :ui-namespace="uiNamespace"
                :i18n-scope="i18nScope"
                :is-loading="isLoading"
              />
            </template>
          </ButtonsCard>
        </div>
      </q-form>

      <LinPulsarZoneRenderer
        :zone="`${instanceId}.content.after`"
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
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  getModuleHostConfiguration,
  LinPulsarZoneRenderer,
  saveEntity,
  uiEventSubject,
  useLinPulsarZoneStore,
  useNotify,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import { type Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ButtonsCard from '../components/card/ButtonsCard.vue';
import EntityAttributeField from '../components/field/EntityAttributeField.vue';
import { useApiEndpointContext } from '../composables/useApiEndpointContext';
import { useAttributeAcl } from '../composables/useAttributeAcl';
import { useFormEntity } from '../composables/useFormEntity';
import { useRoutePathContext } from '../composables/useRoutePathContext';
import type {
  GenericCreationPageUIProps,
  ModuleGenericCreationPageOptions,
} from '../types/ModuleGenericCreationPageOptions';

const router = useRouter();
const route = useRoute();
const apiEndpointContext = useApiEndpointContext();
const routePathContext = useRoutePathContext();

const instanceId = computed<string>(() => route.meta.instanceId as string);
const i18nScope = computed<string>(() => `${instanceId.value}`);
const uiNamespace = computed<string>(() => `${instanceId.value}`);
const moduleConfig = computed(() =>
  getModuleHostConfiguration<ModuleGenericCreationPageOptions>(instanceId.value)
);
const options = computed(() => moduleConfig.value.options);
const parentPath = computed(() => options.value.parentPath);
const successPath = computed(() => options.value.successPath);
const formFields = computed(() =>
  options.value.formSections.flatMap(({ fields }) => fields)
);

const { entity } = useFormEntity(formFields);
const isLoading = ref(false);

const { t, te } = useScopedI18n(i18nScope.value);
const { Notify } = useNotify();
const { ui } = useUiDesign();
const { renderString } = useNunjucks();
const { isAttributeAllowed } = useAttributeAcl(entity);
const { hasAllowedZoneEntries } = useLinPulsarZoneStore();

/**
 * Name of a zone of a form section, rendered before or after its fields.
 * @param id - The identifier of the form section.
 * @param location - Where the zone is rendered in the section.
 * @returns The name of the zone.
 */
function formSectionZoneName(id: string, location: 'prepend' | 'append') {
  return `${instanceId.value}.content.form-section-${id}.${location}`;
}

/**
 * Form sections displayed, in their configured order. A section whose fields are all refused by the ACL rule of their
 * attribute is hidden, so that it leaves no empty card, unless one of its zones has an entry allowed for the entity:
 * its fields hide themselves, but not its card. It is hidden, not removed: the field components stay instantiated, so
 * that they keep the values of their attributes consistent, such as the selection of a dynamic list dropped when its
 * route changes.
 */
const displayedFormSections = computed(() =>
  options.value.formSections.filter(
    ({ id, fields }) =>
      fields.length === 0 ||
      fields.some(isAttributeAllowed) ||
      hasAllowedZoneEntries(formSectionZoneName(id, 'prepend'), entity.value) ||
      hasAllowedZoneEntries(formSectionZoneName(id, 'append'), entity.value)
  )
);

const uiProps = computed(() =>
  options.value.formSections.reduce<GenericCreationPageUIProps>(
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

let eventSubscription: Subscription | undefined;

onMounted(() => {
  eventSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (
      options.value?.updateEntityOn?.includes(event.key) &&
      typeof event.data === 'object' &&
      event.data != null &&
      !Array.isArray(event.data)
    ) {
      entity.value = { ...entity.value, ...event.data };
    }
  });
});

onUnmounted(() => {
  eventSubscription?.unsubscribe();
});

/**
 * Save the new entity and redirect on success.
 *
 * The target path is `successPath` when configured, otherwise the details page
 * of the created entity (`parentPath` joined with the identifier returned by the
 * backend). Both options are rendered as Nunjucks templates with a context
 * holding the submitted values merged with the backend response (`entity`), the
 * parameters of the current route (`params`) and the current query string (`query`),
 * so the path can reference server-generated fields as well as the parent
 * identifiers carried by the URL (e.g. `"/groups/{{ query.groupId }}/members"` or
 * `"/structures/{{ params.structureId }}/hierarchies"`).
 *
 * The appended identifier is read from that same merged context, exactly like a
 * `{{ entity[idKey] }}` interpolation would be, so it resolves whether the
 * backend generated it or the user typed it in the form — a response without a
 * body does not break the redirect.
 *
 * The rendered path is pushed as a string rather than as `{ path }`: vue-router
 * only parses the query and the fragment in the string form, and silently drops
 * them from an object `path`.
 *
 * Save failures are notified to the user and swallowed: the returned promise
 * always resolves.
 * @returns A promise that resolves when the entity creation process is complete.
 */
function save(): Promise<void> {
  isLoading.value = true;
  return saveEntity<Record<string, unknown>, Record<string, unknown>>(
    instanceId.value,
    entity.value,
    apiEndpointContext.value
  )
    .then((data) => {
      Notify({
        type: 'positive',
        message: t('success'),
      });

      const context = {
        entity: { ...entity.value, ...data },
        ...routePathContext.value,
      };
      const redirectPath = successPath.value
        ? renderString(successPath.value, context)
        : `${renderString(parentPath.value, context)}/${context.entity[options.value.idKey] as string}`;

      router.push(redirectPath);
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
 * Cancel the entity creation and navigate back to the parent route.
 *
 * The target path is built by rendering `parentPath` as a Nunjucks template with
 * the current entity state (`entity`), the parameters of the current route
 * (`params`) and the current query string (`query`), so the redirect URL can
 * reference any of them (e.g. `"/groups/{{ query.groupId }}/members"` or
 * `"/structures/{{ params.structureId }}/hierarchies"`).
 *
 * Cancel can fire before the form is touched, with `entity` still empty.
 *
 * Pushed as a string for the same reason as the post-save redirect: the object
 * `{ path }` form drops any query or fragment carried by the rendered path.
 */
function cancel() {
  router.push(
    renderString(parentPath.value, {
      entity: entity.value,
      ...routePathContext.value,
    })
  );
}
</script>

<style lang="scss" scoped>
// Reserve the height taken by header action buttons (36px button + 16px
// card padding + 16px top margin) so the title keeps the same vertical
// position whether or not header actions are configured.
.generic-creation-page--header {
  min-height: 68px;
}
</style>
