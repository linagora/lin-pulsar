/*
 * Copyright (C) 2026 Linagora
 *
 * This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General
 * Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option)
 * any later version, provided you comply with the Additional Terms applicable for LinOpenFactory software by
 * LINAGORA pursuant to Section 7 of the GNU Affero General Public License, subsections (b), (c), and (e), pursuant to
 * which these Appropriate Legal Notices must notably (i) retain the display of the "LinOpenFactory™" trademark/logo at the top
 * of the interface window, the display of the “You are using the Open Source and free version of LinOpenFactory™, powered by
 * Linagora © 2009–2026. Contribute to LinOpenFactory R&D by subscribing to an Enterprise offer!” infobox and in the e-mails
 * sent with the Program, notice appended to any type of outbound messages (e.g. e-mail and meeting requests) as well
 * as in the LinOpenFactory user interface, (ii) retain all hypertext links between LinOpenFactory
 * and https://linid.org/, as well as between LINAGORA and LINAGORA.com, and (iii) refrain from infringing LINAGORA
 * intellectual property rights over its trademarks and commercial brands. Other Additional Terms apply, see
 * <http://www.linagora.com/licenses/> for more details.
 *
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
 * warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more
 * details.
 *
 * You should have received a copy of the GNU Affero General Public License and its applicable Additional Terms for
 * LinOpenFactory along with this program. If not, see <http://www.gnu.org/licenses/> for the GNU Affero
 * General Public License version 3 and <http://www.linagora.com/licenses/> for the Additional Terms applicable to the
 * LinOpenFactory software.
 */

import {
  useLinPulsarAcl,
  useNotify,
  useScopedI18n,
} from '@linagora/lin-pulsar-core';
import type { ComputedRef, Ref } from 'vue';
import { computed, readonly, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

/**
 * Handles the entity of a page that the user cannot see: not found, denied by the API, or refused by the ACL of the
 * page.
 * @param i18nScope - The translation scope of the page, holding its `notFoundOrAccessDenied` and `error` messages.
 * @returns The function denying the access to the entity, the denial state the page displays, and its message.
 */
export function useEntityAccessDenial(i18nScope: string): {
  /**
   * Denies the access to the entity: the page displays `deniedMessage` instead of its content, the user is notified of
   * it, and the page is replaced with the landing route of the user. When the landing route is the page itself, such
   * as the account of a user without menu item, the page stays: replacing it would do nothing, and leaving it any
   * other way could only lead back to it, a refused route being redirected to the landing route.
   */
  denyAccess: () => void;
  /** Whether the access to the entity is denied: the page then displays `deniedMessage` instead of its content. */
  isAccessDenied: Readonly<Ref<boolean>>;
  /**
   * Message telling that the entity is not found or that its access is denied, without telling which, the API hiding
   * the entities the user cannot see.
   */
  deniedMessage: ComputedRef<string>;
} {
  const { t, translateOrDefault } = useScopedI18n(i18nScope);
  const { Notify } = useNotify();
  const route = useRoute();
  const router = useRouter();
  const { resolveRedirect } = useLinPulsarAcl();
  const isAccessDenied = ref(false);
  const deniedMessage = computed(() =>
    translateOrDefault(t('error'), 'notFoundOrAccessDenied')
  );

  return {
    denyAccess: () => {
      isAccessDenied.value = true;
      Notify({ type: 'negative', message: deniedMessage.value });

      const landingRoute = resolveRedirect();
      if (router.resolve(landingRoute).path !== route.path) {
        router.replace(landingRoute);
      }
    },
    isAccessDenied: readonly(isAccessDenied),
    deniedMessage,
  };
}
