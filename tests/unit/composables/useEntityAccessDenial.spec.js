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

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useEntityAccessDenial } from '../../../src/composables/useEntityAccessDenial';

const mockNotify = vi.fn();
const mockReplace = vi.fn();
const mockRoute = { path: '/accounts/42' };
let mockLandingRoute = '/landing';
const mockUseScopedI18n = vi.fn(() => ({
  t: (key) => `t:${key}`,
  translateOrDefault: (defaultValue, key) => `${key} or ${defaultValue}`,
}));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ resolveRedirect: () => mockLandingRoute }),
  useNotify: () => ({ Notify: mockNotify }),
  useScopedI18n: (...args) => mockUseScopedI18n(...args),
}));

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({
    replace: mockReplace,
    resolve: (to) => ({ path: typeof to === 'string' ? to : to.path }),
  }),
}));

describe('Test composable: useEntityAccessDenial', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLandingRoute = '/landing';
  });

  describe('Test function: denyAccess', () => {
    it('should not deny the access before it is called', () => {
      const { isAccessDenied } = useEntityAccessDenial('moduleAccounts');

      expect(isAccessDenied.value).toBe(false);
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should deny the access, notify the scoped message and replace the page with the landing route', () => {
      const { denyAccess, isAccessDenied, deniedMessage } =
        useEntityAccessDenial('moduleAccounts');

      denyAccess();

      expect(mockUseScopedI18n).toHaveBeenCalledWith('moduleAccounts');
      expect(isAccessDenied.value).toBe(true);
      expect(deniedMessage.value).toBe('notFoundOrAccessDenied or t:error');
      expect(mockNotify).toHaveBeenCalledWith({
        type: 'negative',
        message: 'notFoundOrAccessDenied or t:error',
      });
      expect(mockReplace).toHaveBeenCalledWith('/landing');
    });

    it.each([
      ['a path', '/accounts/42'],
      ['a route object', { path: '/accounts/42' }],
    ])(
      'should stay on the page and display the denial when the landing route is the page itself, given as %s',
      (_, landingRoute) => {
        mockLandingRoute = landingRoute;
        const { denyAccess, isAccessDenied } =
          useEntityAccessDenial('moduleAccounts');

        denyAccess();

        expect(isAccessDenied.value).toBe(true);
        expect(mockNotify).toHaveBeenCalled();
        expect(mockReplace).not.toHaveBeenCalled();
      }
    );
  });
});
