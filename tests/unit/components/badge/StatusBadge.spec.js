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
import StatusBadge from '../../../../src/components/badge/StatusBadge.vue';

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));
const mockUiDesign = { value: {} };
const mockMessages = { value: [] };

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue } = await vi.importActual('@linagora/lin-pulsar-core');
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    getUiDesign: () => mockUiDesign.value,
    useUiDesign: () => ({ ui: vi.fn(() => ({})) }),
  };
});

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: vi.fn((key) => key),
    te: vi.fn((key) => mockMessages.value.includes(key)),
  }),
}));

describe('Test component: StatusBadge', () => {
  beforeEach(() => {
    mockUiDesign.value = {};
    mockMessages.value = [];
  });

  /**
   * Mounts the component with the given props.
   * @param props - Props overriding the defaults.
   * @returns The component wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(StatusBadge, {
      props: {
        entity: { status: 'ACTIVE' },
        valueKey: 'status',
        defaultValue: 'UNKNOWN',
        ...props,
      },
    });
  }

  describe('Test computed: statusValue', () => {
    it('should read the value from the entity', () => {
      const wrapper = mountComponent();

      expect(wrapper.vm.statusValue).toBe('ACTIVE');
    });

    it('should fall back to the default value when the entity has no value', () => {
      const wrapper = mountComponent({ entity: {} });

      expect(wrapper.vm.statusValue).toBe('UNKNOWN');
    });

    it('should resolve a nested value key with dot notation', () => {
      const wrapper = mountComponent({
        entity: { extraParameters: { status: 'SUSPENDED' } },
        valueKey: 'extraParameters.status',
      });

      expect(wrapper.vm.statusValue).toBe('SUSPENDED');
    });

    it('should fall back to the default value for an unresolvable nested path', () => {
      const wrapper = mountComponent({ valueKey: 'extraParameters.status' });

      expect(wrapper.vm.statusValue).toBe('UNKNOWN');
    });

    it('should fall back to the default value when the value is empty', () => {
      const wrapper = mountComponent({ entity: { status: '' } });

      expect(wrapper.vm.statusValue).toBe('UNKNOWN');
    });

    it('should fall back to the default value when the value is null', () => {
      const wrapper = mountComponent({ entity: { status: null } });

      expect(wrapper.vm.statusValue).toBe('UNKNOWN');
    });

    it('should keep a zero value instead of the default value', () => {
      const wrapper = mountComponent({ entity: { status: 0 } });

      expect(wrapper.vm.statusValue).toBe(0);
    });

    it('should keep a false value instead of the default value', () => {
      const wrapper = mountComponent({
        entity: { allow: false },
        valueKey: 'allow',
      });

      expect(wrapper.vm.statusValue).toBe(false);
    });
  });

  describe('Test computed: labelKey', () => {
    it('should translate the value under the value key when this translation exists', () => {
      mockMessages.value = ['StatusBadge.allow.false'];
      const wrapper = mountComponent({
        entity: { allow: false },
        valueKey: 'allow',
      });

      expect(wrapper.vm.labelKey).toBe('StatusBadge.allow.false');
    });

    it('should translate the value alone when no translation exists under the value key', () => {
      mockMessages.value = [];
      const wrapper = mountComponent();

      expect(wrapper.vm.labelKey).toBe('StatusBadge.ACTIVE');
    });
  });

  describe('Test computed: designNamespace', () => {
    it('should read the design of the value under the value key when it exists', () => {
      mockUiDesign.value = {
        'status-badge': {
          outdated: { true: { 'q-badge': { color: 'warning' } } },
        },
      };
      const wrapper = mountComponent({
        entity: { outdated: true },
        valueKey: 'outdated',
      });

      expect(wrapper.vm.designNamespace).toBe('status-badge.outdated.true');
    });

    it('should read the design of the value alone when the value key has no design', () => {
      mockUiDesign.value = {
        'status-badge': { ACTIVE: { 'q-badge': { color: 'positive' } } },
      };
      const wrapper = mountComponent();

      expect(wrapper.vm.designNamespace).toBe('status-badge.ACTIVE');
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      const wrapper = mountComponent();

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      const wrapper = mountComponent();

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
      const wrapper = mountComponent();

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
