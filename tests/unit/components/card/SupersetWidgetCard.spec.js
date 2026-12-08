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

import { flushPromises, shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SupersetWidgetCard from '../../../../src/components/card/SupersetWidgetCard.vue';

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
const mockEmbedDashboard = vi.fn();
const mockUnmount = vi.fn();
const mockPost = vi.fn();
const mockGet = vi.fn();
const mockNotify = vi.fn();

/**
 * Creates a promise settled by the test, to simulate a request still pending.
 * @returns The promise with its resolve and reject functions.
 */
function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

vi.mock('@superset-ui/embedded-sdk', () => ({
  embedDashboard: (...args) => mockEmbedDashboard(...args),
}));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  getHttpClient: () => ({ post: mockPost, get: mockGet }),
  useNotify: () => ({ Notify: mockNotify }),
  useNunjucks: () => ({
    render: (value, context) => (value ? `${value}-${context.entity.id}` : ''),
  }),
  useScopedI18n: () => ({ t: (key) => key, te: () => false }),
  useUiDesign: () => ({ ui: () => ({}) }),
}));

describe('Test component: SupersetWidgetCard', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    entity: { id: '1' },
    supersetDomain: 'https://superset.example.com',
    dashboardSlug: 'accounts',
    dashboardId: 'dashboard-1',
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(SupersetWidgetCard, {
      props: { ...defaultProps, ...props },
    });
  }

  /**
   * Simulates the rendering of the mount point of the dashboard, which happens when the card is displayed.
   * @param element - The rendered mount point, or null when the card is hidden.
   * @returns A promise resolved once the dashboard is mounted or unmounted.
   */
  async function renderMountPoint(element) {
    wrapper.vm.mountPoint = element;
    await flushPromises();
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockEmbedDashboard.mockResolvedValue({ unmount: mockUnmount });
    mockPost.mockResolvedValue({ data: { token: 'guest-token' } });
    mockGet.mockResolvedValue({ data: 'dashboard-2' });
    wrapper = mountComponent();
  });

  describe('Test watcher: mountPoint', () => {
    it('should not mount the dashboard while its mount point is not rendered', async () => {
      await flushPromises();

      expect(mockEmbedDashboard).not.toHaveBeenCalled();
      expect(mockPost).not.toHaveBeenCalled();
    });

    it('should mount the configured dashboard once its mount point is rendered', async () => {
      const element = document.createElement('div');

      await renderMountPoint(element);

      expect(mockGet).not.toHaveBeenCalled();
      expect(mockEmbedDashboard).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'dashboard-1',
          supersetDomain: 'https://superset.example.com',
          mountPoint: element,
        })
      );
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should resolve the dashboard id from its slug when none is configured', async () => {
      wrapper = mountComponent({ dashboardId: undefined });

      await renderMountPoint(document.createElement('div'));

      expect(mockGet).toHaveBeenCalledWith('/superset/dashboard-id/accounts');
      expect(mockEmbedDashboard).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'dashboard-2' })
      );
    });

    it('should request the guest token of the dashboard with the rendered RLS identifier', async () => {
      wrapper = mountComponent({ rlsId: 'rls' });
      await renderMountPoint(document.createElement('div'));

      const { fetchGuestToken } = mockEmbedDashboard.mock.calls[0][0];

      await expect(fetchGuestToken()).resolves.toBe('guest-token');
      expect(mockPost).toHaveBeenCalledWith('/superset/token', {
        dashboardSlug: 'accounts',
        dashboardId: 'dashboard-1',
        rlsId: 'rls-1',
      });
    });

    it('should unmount the dashboard when its mount point is removed', async () => {
      await renderMountPoint(document.createElement('div'));

      await renderMountPoint(null);

      expect(mockUnmount).toHaveBeenCalledTimes(1);
    });

    it('should abandon the mount when the mount point is removed while the dashboard id is resolved', async () => {
      const dashboardIdRequest = deferred();
      mockGet.mockReturnValue(dashboardIdRequest.promise);
      wrapper = mountComponent({ dashboardId: undefined });

      await renderMountPoint(document.createElement('div'));
      await renderMountPoint(null);
      dashboardIdRequest.resolve({ data: 'dashboard-2' });
      await flushPromises();

      expect(mockEmbedDashboard).not.toHaveBeenCalled();
      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should unmount at once a dashboard embedded after its mount point was removed', async () => {
      const embedding = deferred();
      mockEmbedDashboard.mockReturnValueOnce(embedding.promise);
      const abandonedUnmount = vi.fn();

      await renderMountPoint(document.createElement('div'));
      await renderMountPoint(null);
      embedding.resolve({ unmount: abandonedUnmount });
      await flushPromises();

      expect(abandonedUnmount).toHaveBeenCalledTimes(1);
      expect(mockUnmount).not.toHaveBeenCalled();
    });

    it('should keep the dashboard of the latest mount when the mount point is rendered again', async () => {
      const embedding = deferred();
      mockEmbedDashboard.mockReturnValueOnce(embedding.promise);
      const abandonedUnmount = vi.fn();

      await renderMountPoint(document.createElement('div'));
      await renderMountPoint(null);
      await renderMountPoint(document.createElement('div'));
      embedding.resolve({ unmount: abandonedUnmount });
      await flushPromises();
      wrapper.unmount();

      expect(abandonedUnmount).toHaveBeenCalledTimes(1);
      expect(mockUnmount).toHaveBeenCalledTimes(1);
      expect(wrapper.vm.loading).toBe(false);
    });

    it('should not notify the failure of a mount abandoned meanwhile', async () => {
      const embedding = deferred();
      mockEmbedDashboard.mockReturnValueOnce(embedding.promise);

      await renderMountPoint(document.createElement('div'));
      await renderMountPoint(null);
      embedding.reject(new Error('embedding failed'));
      await flushPromises();

      expect(mockNotify).not.toHaveBeenCalled();
    });

    it('should unmount the dashboard when the component is unmounted', async () => {
      await renderMountPoint(document.createElement('div'));

      wrapper.unmount();

      expect(mockUnmount).toHaveBeenCalledTimes(1);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      await wrapper.setProps({
        acl: ['allowed'],
        entity: { id: 'acl-entity' },
      });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], {
        id: 'acl-entity',
      });
    });

    it('should be hidden when its ACL rule is refused', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
