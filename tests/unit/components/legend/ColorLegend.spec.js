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

import { shallowMount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ColorLegend from '../../../../src/components/legend/ColorLegend.vue';

const { mockUi, mockT, mockTe, mockUseScopedI18n } = vi.hoisted(() => {
  const t = vi.fn((key) => `translated ${key}`);
  const te = vi.fn(() => true);
  return {
    mockUi: vi.fn((namespace) => ({ color: `${namespace} color` })),
    mockT: t,
    mockTe: te,
    mockUseScopedI18n: vi.fn(() => ({ t, te })),
  };
});

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  useScopedI18n: mockUseScopedI18n,
  useUiDesign: () => ({ ui: mockUi }),
}));

describe('Test component: ColorLegend', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    items: ['ACCOUNTS', 'GROUPS'],
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(ColorLegend, {
      props: { ...defaultProps, ...props },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockTe.mockImplementation(() => true);
    wrapper = mountComponent();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .ColorLegend to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.ColorLegend');
      expect(mockUseScopedI18n).toHaveBeenCalledWith('test-scope.ColorLegend');
    });

    it('should fall back to the instanceId when no i18nScope is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined });

      expect(wrapper.vm.localI18nScope).toBe('test-instance.ColorLegend');
    });

    it('should use the component name alone when neither i18nScope nor instanceId is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined, instanceId: undefined });

      expect(wrapper.vm.localI18nScope).toBe('ColorLegend');
    });
  });

  describe('Test computed: designNamespace', () => {
    it('should prefix color-legend with the provided uiNamespace', () => {
      expect(wrapper.vm.designNamespace).toBe('test-namespace.color-legend');
    });

    it('should fall back to the instanceId when no uiNamespace is provided', () => {
      wrapper = mountComponent({ uiNamespace: undefined });

      expect(wrapper.vm.designNamespace).toBe('test-instance.color-legend');
    });

    it('should be color-legend alone when neither uiNamespace nor instanceId is provided', () => {
      wrapper = mountComponent({
        uiNamespace: undefined,
        instanceId: undefined,
      });

      expect(wrapper.vm.designNamespace).toBe('color-legend');
    });
  });

  describe('Test computed: title', () => {
    it('should be the title message when it exists', () => {
      expect(wrapper.vm.title).toBe('translated title');
      expect(mockTe).toHaveBeenCalledWith('title');
    });

    it('should be empty without any title message', () => {
      mockTe.mockImplementation(() => false);
      wrapper = mountComponent();

      expect(wrapper.vm.title).toBe('');
    });
  });

  describe('Test computed: legendItems', () => {
    it('should give each item, in order, its label and the design of its color icon', () => {
      expect(wrapper.vm.legendItems).toEqual([
        {
          key: 'ACCOUNTS',
          label: 'translated ACCOUNTS.label',
          uiProps: { color: 'test-namespace.color-legend.ACCOUNTS color' },
        },
        {
          key: 'GROUPS',
          label: 'translated GROUPS.label',
          uiProps: { color: 'test-namespace.color-legend.GROUPS color' },
        },
      ]);
      expect(mockT).toHaveBeenCalledWith('ACCOUNTS.label');
      expect(mockUi).toHaveBeenCalledWith(
        'test-namespace.color-legend.ACCOUNTS',
        'q-icon'
      );
    });

    it('should follow the items when they change', async () => {
      await wrapper.setProps({ items: ['ROLES'] });

      expect(wrapper.vm.legendItems.map(({ key }) => key)).toEqual(['ROLES']);
    });

    it('should be empty without any item', () => {
      wrapper = mountComponent({ items: [] });

      expect(wrapper.vm.legendItems).toEqual([]);
    });
  });

  describe('Test computed: isDisplayed', () => {
    it('should be displayed with items and without ACL rule', () => {
      expect(wrapper.vm.isDisplayed).toBe(true);
    });

    it('should be hidden without any item', () => {
      wrapper = mountComponent({ items: [] });

      expect(wrapper.vm.isDisplayed).toBe(false);
    });

    it('should be hidden when its ACL rule is refused', async () => {
      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isDisplayed).toBe(false);
    });
  });

  describe('Test option: inheritAttrs', () => {
    it('should keep the attributes injected by the zone off its element', () => {
      expect(ColorLegend.inheritAttrs).toBe(false);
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
