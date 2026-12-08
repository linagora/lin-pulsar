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
  <q-btn
    v-if="isAllowedByAcl"
    v-bind="uiProps.btn"
    icon="account_circle"
    :label="name"
    data-cy="header_profile_button"
  >
    <q-menu
      ref="profileMenu"
      class="header-profile-menu"
      data-cy="header_profile_menu"
    >
      <q-list>
        <q-item
          data-cy="header_profile_info"
          class="header-profile-menu--info"
        >
          <q-item-section v-bind="uiProps.itemSection">
            <q-icon name="account_circle" />
          </q-item-section>
          <q-item-section>
            <q-item-label data-cy="header_profile_name">{{
              name
            }}</q-item-label>
            <q-item-label
              v-bind="uiProps.itemLabel"
              data-cy="header_profile_email"
              >{{ email }}</q-item-label
            >
          </q-item-section>
        </q-item>
        <q-separator />
        <q-item
          data-cy="header_profile_language"
          class="header-profile-menu--language"
        >
          <q-item-section>
            <q-item-label>{{ t('language.title') }}</q-item-label>
          </q-item-section>
          <q-item-section class="col-auto">
            <q-select
              v-bind="uiProps.select"
              v-model="selectedLanguage"
              :options="availableLocales"
              :option-disable="(code) => code === selectedLanguage"
              data-cy="header_profile_language_select"
            >
              <template #selected>
                <div class="row items-center no-wrap">
                  <q-img
                    v-bind="uiProps.flag"
                    :src="`/icons/${selectedLanguage}.svg`"
                    class="q-mr-sm"
                  />
                  <span>{{ t(`languages.${selectedLanguage}`) }}</span>
                </div>
              </template>
              <template #option="scope">
                <q-item
                  v-bind="{ ...uiProps.item, ...scope.itemProps }"
                  :data-cy="`header_profile_language_option_${scope.opt}`"
                >
                  <q-item-section avatar>
                    <q-img
                      v-bind="uiProps.flag"
                      :src="`/icons/${scope.opt}.svg`"
                    />
                  </q-item-section>
                  <q-item-section>
                    {{ t(`languages.${scope.opt}`) }}
                  </q-item-section>
                </q-item>
              </template>
            </q-select>
          </q-item-section>
        </q-item>
        <LinPulsarZoneRenderer :zone="`${localUiNamespace}.menu-items`" />
        <LogoutMenuItem
          v-if="!hideLogout"
          :ui-namespace="localUiNamespace"
          :path="logoutPath"
        />
      </q-list>
    </q-menu>
  </q-btn>
  <!-- v8 ignore stop -->
</template>

<script setup lang="ts">
import type {
  LinPulsarQBtnProps,
  LinPulsarQImgProps,
  LinPulsarQItemLabelProps,
  LinPulsarQItemProps,
  LinPulsarQSelectProps,
  LinPulsarQItemSectionProps,
} from '@linagora/lin-pulsar-core';
import {
  LinPulsarZoneRenderer,
  useLinPulsarUserStore,
  useLinPulsarUiStore,
  useUiDesign,
  useScopedI18n,
  changeLocale,
} from '@linagora/lin-pulsar-core';
import type { QMenu } from 'quasar';
import { computed, ref, watch } from 'vue';
import type { HeaderProfileProps } from '../../types/headerProfile';
import LogoutMenuItem from './LogoutMenuItem.vue';
import { useDisplayAcl } from '../../composables/useDisplayAcl';

const props = withDefaults(defineProps<HeaderProfileProps>(), {
  logoutPath: '/logout',
  hideLogout: false,
});

/** Whether the component is displayed, according to its ACL rule evaluated with its entity. */
const isAllowedByAcl = useDisplayAcl(
  () => props.acl,
  () => props.entity
);

const { ui } = useUiDesign();
const { t } = useScopedI18n('application');
const userStore = useLinPulsarUserStore();
const uiStore = useLinPulsarUiStore();
const name = computed(() => userStore.user.fullName);
const email = computed(() => userStore.user.email);
const availableLocales = computed(() => uiStore.i18n.languages);

const localUiNamespace = `${props.uiNamespace}.header-profile`;

const uiProps = {
  btn: ui<LinPulsarQBtnProps>(localUiNamespace, 'q-btn'),
  itemSection: ui<LinPulsarQItemSectionProps>(
    localUiNamespace,
    'q-item-section'
  ),
  itemLabel: ui<LinPulsarQItemLabelProps>(localUiNamespace, 'q-item-label'),
  flag: ui<LinPulsarQImgProps>(localUiNamespace, 'q-img'),
  select: ui<LinPulsarQSelectProps>(localUiNamespace, 'q-select'),
  item: ui<LinPulsarQItemProps>(localUiNamespace, 'q-item'),
};

const selectedLanguage = ref(uiStore.i18n.locale);
const profileMenu = ref<QMenu>();

/**
 * Keeps the selector in sync when the locale changes outside the component,
 * such as when the user preference is resolved after mount.
 */
watch(
  () => uiStore.i18n.locale,
  (locale) => {
    selectedLanguage.value = locale;
  }
);

/**
 * Applies the selected locale and closes the profile menu when the user picks a language.
 * Skips changes coming from the store sync above, and reverts the selection if the locale
 * could not be applied.
 */
watch(selectedLanguage, (code) => {
  if (code === uiStore.i18n.locale) {
    return;
  }

  profileMenu.value?.hide();
  changeLocale(code).catch((e) => {
    console.error('changeLocale failed', e);
    selectedLanguage.value = uiStore.i18n.locale;
  });
});
</script>
