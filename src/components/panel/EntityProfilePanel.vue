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
    v-bind="uiProps.card"
    class="q-pa-md column items-center full-width entity-profile-panel"
    data-cy="entity-profile-panel"
  >
    <q-card-section
      v-if="enableNavigation"
      v-bind="uiProps.navigationSection"
      class="q-pa-none q-pb-sm full-width entity-profile-panel--navigation-section"
      data-cy="entity-profile-panel_navigation-section"
    >
      <ButtonsCard
        :ui-namespace="computedUiNamespaces.navigation"
        :i18n-scope="computedI18nScopes.navigation"
        :show-confirm-button="false"
        :show-cancel-button="false"
      >
        <template #prepend-buttons>
          <LinPulsarZoneRenderer
            :zone="zoneNames.prependNavigation"
            :entity="entity"
            :instance-id="instanceId"
            :ui-namespace="computedUiNamespaces.navigationZones"
            :i18n-scope="computedI18nScopes.navigationZones"
          />
        </template>

        <template #append-buttons>
          <q-btn
            v-if="parentPath"
            v-bind="uiProps.backButton"
            :label="translateOrDefault('', 'navigation.ButtonsCard.backButton')"
            class="entity-profile-panel--back-button"
            data-cy="entity-profile-panel_back-button"
            :to="backRoute"
          />
          <LinPulsarZoneRenderer
            :zone="zoneNames.appendNavigation"
            :entity="entity"
            :instance-id="instanceId"
            :ui-namespace="computedUiNamespaces.navigationZones"
            :i18n-scope="computedI18nScopes.navigationZones"
          />
        </template>
      </ButtonsCard>
    </q-card-section>

    <LinPulsarZoneRenderer
      :zone="zoneNames.beforeHeader"
      :entity="entity"
      :instance-id="instanceId"
      :ui-namespace="localUiNamespace"
      :i18n-scope="localI18nScope"
    />
    <slot name="before-header" />

    <q-card-section
      v-if="enableAvatar"
      v-bind="uiProps.avatarSection"
      class="q-pa-none q-pb-lg full-width relative-position entity-profile-panel--avatar-section"
      data-cy="entity-profile-panel_avatar-section"
    >
      <q-img
        v-bind="uiProps.image"
        :src="avatarSrc"
        class="entity-profile-panel--avatar-img"
        data-cy="entity-profile-panel_avatar-img"
        :alt="translateOrDefault('Avatar', 'avatarAlt')"
        @error="onAvatarError"
      >
        <template #default>
          <q-icon
            v-if="!avatarSrc"
            name="question_mark"
            v-bind="uiProps.avatarIcon"
            class="entity-profile-panel--avatar-icon"
            data-cy="entity-profile-panel_avatar-icon"
          />
        </template>
        <template #error>
          <q-icon
            name="question_mark"
            v-bind="uiProps.avatarIcon"
            class="entity-profile-panel--avatar-icon"
            data-cy="entity-profile-panel_avatar-icon"
          />
        </template>
      </q-img>
      <MenuButton
        v-if="importOptions && isAvatarAllowed"
        :items="avatarMenuItems"
        :entity="entity"
        :instance-id="instanceId"
        :ui-namespace="computedUiNamespaces.avatar"
        :i18n-scope="computedI18nScopes.avatar"
        :disable="isLoading"
        class="entity-profile-panel--avatar-menu-button"
        data-cy="entity-profile-panel_avatar-menu-button"
      >
        <template #editImage>
          <FormDialogButton
            :url="importOptions.endpoints.upload"
            method="POST"
            multipart
            :entity="entity"
            :form-fields="importFormFields"
            :ui-namespace="computedUiNamespaces.editImageButton"
            :i18n-scope="computedI18nScopes.editImageButton"
            :instance-id="instanceId"
            :disable="isLoading"
            class="entity-profile-panel--edit-image-button"
            data-cy="entity-profile-panel_edit-image-button"
            :emit-on-submit="avatarUpdatedEvent"
          />
        </template>
        <template #deleteImage>
          <ConfirmDialogButton
            :url="importOptions.endpoints.delete"
            method="DELETE"
            :entity="entity"
            :ui-namespace="computedUiNamespaces.deleteImageButton"
            :i18n-scope="computedI18nScopes.deleteImageButton"
            :instance-id="instanceId"
            :disable="isLoading"
            class="entity-profile-panel--delete-image-button"
            data-cy="entity-profile-panel_delete-image-button"
            :emit-on-submit="avatarUpdatedEvent"
          />
        </template>
      </MenuButton>
      <BlurLoader
        v-if="statusKey && isLoading"
        width="md"
        height="lg"
        class="entity-profile-panel--status-badge-loader"
      />
      <StatusBadge
        v-else-if="statusKey"
        :entity="entity"
        :value-key="statusKey"
        default-value="UNKNOWN"
        class="q-pa-sm entity-profile-panel--status-badge"
        data-cy="entity-profile-panel_status-badge"
      />
    </q-card-section>

    <q-card-section
      v-if="enableTitles"
      v-bind="uiProps.titlesSection"
      class="q-pa-none full-width entity-profile-panel--titles-section"
      data-cy="entity-profile-panel_titles-section"
    >
      <h4
        v-if="te('title')"
        class="q-ma-none q-pb-sm entity-profile-panel--title"
        data-cy="entity-profile-panel_title"
      >
        <BlurLoader
          v-if="isLoading"
          width="xl"
          height="lg"
        />
        <template v-else>
          {{ t('title', entity) }}
        </template>
      </h4>

      <p
        v-if="te('subtitle')"
        class="q-ma-none entity-profile-panel--subtitle"
        data-cy="entity-profile-panel_subtitle"
      >
        <BlurLoader
          v-if="isLoading"
          width="lg"
          height="sm"
        />
        <template v-else>
          {{ t('subtitle', entity) }}
        </template>
      </p>
    </q-card-section>

    <LinPulsarZoneRenderer
      :zone="zoneNames.afterHeader"
      :entity="entity"
      :instance-id="instanceId"
      :ui-namespace="localUiNamespace"
      :i18n-scope="localI18nScope"
    />
    <slot name="after-header" />

    <q-card-section
      v-bind="uiProps.actionsSection"
      class="q-pa-none q-pb-sm full-width entity-profile-panel--actions-section"
      data-cy="entity-profile-panel_actions-section"
    >
      <ButtonsCard
        :ui-namespace="computedUiNamespaces.actions"
        :i18n-scope="computedI18nScopes.actions"
        :show-confirm-button="false"
        :show-cancel-button="false"
      >
        <template #prepend-buttons>
          <LinPulsarZoneRenderer
            :zone="zoneNames.prependActions"
            :entity="entity"
            :instance-id="instanceId"
            :ui-namespace="computedUiNamespaces.actionsZones"
            :i18n-scope="computedI18nScopes.actionsZones"
          />
        </template>

        <template #append-buttons>
          <FormDialogButton
            v-if="updateEndpoint && isUpdateAllowed"
            :url="updateEndpoint"
            :body="updateBody"
            :extra-body-types="extraUpdateBodyTypes"
            method="PUT"
            :entity="entity"
            :form-fields="formFields"
            fill-form-with-entity
            :ui-namespace="computedUiNamespaces.editButton"
            :i18n-scope="computedI18nScopes.editButton"
            :instance-id="instanceId"
            :disable="isLoading"
            class="entity-profile-panel--edit-button"
            data-cy="entity-profile-panel_edit-button"
            @submitted="onSubmitted"
          />
          <LinPulsarZoneRenderer
            :zone="zoneNames.appendActions"
            :entity="entity"
            :instance-id="instanceId"
            :ui-namespace="computedUiNamespaces.actionsZones"
            :i18n-scope="computedI18nScopes.actionsZones"
          />
        </template>
      </ButtonsCard>
    </q-card-section>

    <q-card-section
      v-bind="uiProps.detailsSection"
      class="q-pa-none full-width entity-profile-panel--details-section"
      data-cy="entity-profile-panel_details-section"
    >
      <LinPulsarZoneRenderer
        :zone="zoneNames.beforeDetails"
        :entity="entity"
        :instance-id="instanceId"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
      />
      <slot name="before-details" />
      <EntityDetailsCard
        :entity="entity"
        :field-order="fieldOrder"
        :is-loading="isLoading"
        :is-entity-loaded="!isLoading"
        :formatters="formatters"
        :instance-id="instanceId"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
      />
      <LinPulsarZoneRenderer
        :zone="zoneNames.afterDetails"
        :entity="entity"
        :instance-id="instanceId"
        :ui-namespace="localUiNamespace"
        :i18n-scope="localI18nScope"
      />
      <slot name="after-details" />
    </q-card-section>

    <LinPulsarZoneRenderer
      :zone="zoneNames.footer"
      :entity="entity"
      :instance-id="instanceId"
      :ui-namespace="localUiNamespace"
      :i18n-scope="localI18nScope"
    />
    <slot name="footer" />
  </q-card>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarAttributeConfiguration,
  LinPulsarQBtnProps,
  LinPulsarQCardProps,
  LinPulsarQCardSectionProps,
  LinPulsarQIconProps,
  LinPulsarQImgProps,
  UiEvent,
} from '@linagora/lin-pulsar-core';
import {
  LinPulsarZoneRenderer,
  uiEventSubject,
  useNunjucks,
  useScopedI18n,
  useUiDesign,
} from '@linagora/lin-pulsar-core';
import type { Subscription } from 'rxjs';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useDiceBearAvatar } from '../../composables/useDiceBearAvatar';
import { useRoutePathContext } from '../../composables/useRoutePathContext';
import type {
  EntityProfilePanelOutputs,
  EntityProfilePanelProps,
} from '../../types/entityProfilePanel';
import StatusBadge from '../badge/StatusBadge.vue';
import ConfirmDialogButton from '../button/ConfirmDialogButton.vue';
import FormDialogButton from '../button/FormDialogButton.vue';
import MenuButton from '../button/MenuButton.vue';
import ButtonsCard from '../card/ButtonsCard.vue';
import EntityDetailsCard from '../card/EntityDetailsCard.vue';
import BlurLoader from '../loader/BlurLoader.vue';
import { useActionAcl } from '../../composables/useActionAcl';

const props = withDefaults(defineProps<EntityProfilePanelProps>(), {
  entity: () => ({}),
  formFields: () => [],
  isLoading: false,
  enableNavigation: true,
  enableAvatar: true,
  enableTitles: true,
});

const emit = defineEmits<EntityProfilePanelOutputs>();

/**
 * Whether the entity is loaded, so the templates depending on it render actual values. A panel hosted by a details page
 * is rendered before the page has loaded its entity, and receives an empty object in the meantime: its actions wait
 * for it.
 */
const isEntityResolved = computed(
  () => Object.keys(props.entity ?? {}).length > 0
);

const { can } = useActionAcl(
  () => props.acl,
  () => props.entity,
  isEntityResolved
);

/** Whether the edit button is displayed: an update endpoint is set and the `update` ACL is allowed. */
const isUpdateAllowed = computed(() => !!props.updateEndpoint && can('update'));

/** Whether the avatar menu is displayed: the avatar import is enabled and the `avatar` ACL is allowed. */
const isAvatarAllowed = computed(
  () => !!props.importOptions?.enabled && can('avatar')
);

const routePathContext = useRoutePathContext();

const localUiNamespace = computed(() => {
  const prefix = props.uiNamespace || props.instanceId;
  return prefix ? `${prefix}.entity-profile-panel` : 'entity-profile-panel';
});

const localI18nScope = computed(() => {
  const prefix = props.i18nScope || props.instanceId;
  return prefix ? `${prefix}.EntityProfilePanel` : 'EntityProfilePanel';
});

const { ui } = useUiDesign();
const { te, t, translateOrDefault } = useScopedI18n(localI18nScope.value);
const { renderString } = useNunjucks();

const zoneNames = computed(() => ({
  prependNavigation: `${localUiNamespace.value}.navigation.prepend`,
  appendNavigation: `${localUiNamespace.value}.navigation.append`,
  beforeHeader: `${localUiNamespace.value}.header.before`,
  afterHeader: `${localUiNamespace.value}.header.after`,
  prependActions: `${localUiNamespace.value}.actions.prepend`,
  appendActions: `${localUiNamespace.value}.actions.append`,
  beforeDetails: `${localUiNamespace.value}.details.before`,
  afterDetails: `${localUiNamespace.value}.details.after`,
  footer: `${localUiNamespace.value}.footer`,
}));

const computedI18nScopes = computed(() => ({
  navigation: `${localI18nScope.value}.navigation`,
  navigationZones: `${localI18nScope.value}.navigation.ButtonsCard`,
  actions: `${localI18nScope.value}.actions`,
  actionsZones: `${localI18nScope.value}.actions.ButtonsCard`,
  editButton: `${localI18nScope.value}.actions.ButtonsCard.editButton`,
  avatar: `${localI18nScope.value}.avatar`,
  editImageButton: `${localI18nScope.value}.avatar.MenuButton.editImageButton`,
  deleteImageButton: `${localI18nScope.value}.avatar.MenuButton.deleteImageButton`,
}));

const computedUiNamespaces = computed(() => ({
  navigation: `${localUiNamespace.value}.navigation`,
  navigationZones: `${localUiNamespace.value}.navigation.buttons-card`,
  actions: `${localUiNamespace.value}.actions`,
  actionsZones: `${localUiNamespace.value}.actions.buttons-card`,
  editButton: `${localUiNamespace.value}.actions.buttons-card.edit-button`,
  avatar: `${localUiNamespace.value}.avatar`,
  editImageButton: `${localUiNamespace.value}.avatar.menu-button.edit-image-button`,
  deleteImageButton: `${localUiNamespace.value}.avatar.menu-button.delete-image-button`,
}));

const uiProps = computed(() => ({
  card: ui<LinPulsarQCardProps>(localUiNamespace.value, 'q-card'),
  backButton: ui<LinPulsarQBtnProps>(
    `${computedUiNamespaces.value.navigationZones}.back-button`,
    'q-btn'
  ),
  image: ui<LinPulsarQImgProps>(localUiNamespace.value, 'q-img'),
  avatarIcon: ui<LinPulsarQIconProps>(localUiNamespace.value, 'q-icon'),
  navigationSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.navigation-section`,
    'q-card-section'
  ),
  avatarSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.avatar-section`,
    'q-card-section'
  ),
  titlesSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.titles-section`,
    'q-card-section'
  ),
  actionsSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.actions-section`,
    'q-card-section'
  ),
  detailsSection: ui<LinPulsarQCardSectionProps>(
    `${localUiNamespace.value}.details-section`,
    'q-card-section'
  ),
}));

/** Generated DiceBear avatar, the displayed image while no stored image loads. */
const diceBearSrc = useDiceBearAvatar(
  () => (props.enableAvatar ? props.avatarOptions : undefined),
  () => props.entity
);
const avatarVersion = ref(Date.now());
const avatarLocationFailed = ref(false);

/**
 * URL of the stored avatar image rendered from `avatarLocation`, suffixed with a version query
 * parameter so the browser reloads the image after an upload or a deletion, and so a cached image
 * is not displayed when the page is opened again. The parameter is appended with the separator the
 * rendered location requires, since it may already carry a query string.
 * The location is only rendered once the entity is resolved: rendering it on the empty default
 * entity would request a URL holding an empty identifier.
 */
const avatarLocationSrc = computed(() => {
  if (!props.enableAvatar || !props.avatarLocation || !isEntityResolved.value) {
    return undefined;
  }

  const location = renderString(props.avatarLocation, { entity: props.entity });

  return `${location}${location.includes('?') ? '&' : '?'}v=${avatarVersion.value}`;
});

/** Whether the stored image is the displayed avatar, rather than the generated DiceBear one. */
const isStoredAvatarDisplayed = computed(
  () => avatarLocationSrc.value !== undefined && !avatarLocationFailed.value
);

/** Displayed avatar: the stored image when it loads, otherwise the generated DiceBear avatar. */
const avatarSrc = computed(() =>
  isStoredAvatarDisplayed.value ? avatarLocationSrc.value : diceBearSrc.value
);

/**
 * Rows of the avatar menu, each one hosting an image action. The delete row is only listed while the
 * stored image is displayed: there is nothing to delete behind the generated DiceBear avatar.
 */
const avatarMenuItems = computed(() =>
  isStoredAvatarDisplayed.value ? ['editImage', 'deleteImage'] : ['editImage']
);

/** Form fields of the image upload dialog: a single required `file` field bound to `importOptions`. */
const importFormFields = computed<LinPulsarAttributeConfiguration[]>(() => [
  {
    name: 'file',
    type: 'File',
    input: 'File',
    required: true,
    hasValidations: false,
    inputSettings: {
      maxFileSize: props.importOptions?.maxFileSize,
      allowedExtensions: props.importOptions?.allowedExtensions,
    },
  },
]);

// A new location (other entity, new version) deserves a new load attempt.
watch(avatarLocationSrc, () => {
  avatarLocationFailed.value = false;
});

/**
 * Key published on `uiEventSubject` by the image actions after a successful upload or deletion.
 * The actions live in the avatar menu, which unmounts them when it closes, so their `submitted`
 * event is emitted by an unmounted component: the event bus is the reliable channel.
 */
const avatarUpdatedEvent = computed(
  () => `${localUiNamespace.value}.avatar-updated`
);
let avatarSubscription: Subscription;

onMounted(() => {
  avatarSubscription = uiEventSubject.subscribe((event: UiEvent) => {
    if (event.key === avatarUpdatedEvent.value) {
      refreshAvatar();
    }
  });
});

onUnmounted(() => {
  avatarSubscription?.unsubscribe();
});

/**
 * Falls back to the DiceBear avatar when the stored image cannot be loaded, typically because no
 * image has been uploaded yet. Transparent to the user: no error is displayed.
 */
function onAvatarError(): void {
  avatarLocationFailed.value = true;
}

/**
 * Reloads the stored avatar image after an upload or a deletion, published by the image actions on
 * `uiEventSubject`, by bumping the version query parameter of its URL.
 */
function refreshAvatar(): void {
  avatarVersion.value = Date.now();
}

/**
 * Route of the configured parent path, bound to the back button link so that the router handles a
 * click while the browser keeps its link controls, such as opening the route in a new tab. The back
 * button is only rendered when `parentPath` is set, the route being undefined otherwise.
 *
 * The path is rendered with the same Nunjucks context as the generic pages (`entity`, `params` and
 * `query`), so a `parentPath` templated on the route resolves identically here and in the page.
 */
const backRoute = computed(() =>
  props.parentPath
    ? renderString(props.parentPath, {
        entity: props.entity,
        ...routePathContext.value,
      })
    : undefined
);

/**
 * Handles the `submitted` event from FormDialogButton. Emits `update:entity` only when the response
 * body is a JSON object, and publishes the `emitOnUpdate` key on `uiEventSubject` whatever it is —
 * an empty body such as a 204 No Content is precisely when the hosting page has to reload itself.
 * @param data - The response body returned by the API.
 */
function onSubmitted(data: unknown): void {
  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    emit('update:entity', data as Record<string, unknown>);
  }
  if (props.emitOnUpdate) {
    uiEventSubject.next({
      key: props.emitOnUpdate,
      data,
    });
  }
}
</script>

<style scoped>
.entity-profile-panel--avatar-img {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 50%;
}

.entity-profile-panel--avatar-img :deep(.q-img__content) {
  container-type: size;
}

.entity-profile-panel--avatar-menu-button {
  position: absolute;
  right: 0;
  bottom: 15%;
}

.entity-profile-panel--status-badge,
.entity-profile-panel--status-badge-loader {
  position: absolute;
  right: 0;
  top: 15%;
  border-radius: 9999px;
}

.entity-profile-panel--avatar-icon {
  width: 100%;
  height: 100%;
  font-size: 100cqmin !important;
}
</style>
