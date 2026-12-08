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
import EntityChip from '../../../../src/components/chip/EntityChip.vue';

const {
  mockUi,
  mockRenderString,
  mockT,
  mockTe,
  mockTranslateOrDefault,
  mockUseScopedI18n,
  mockGetUiDesign,
} = vi.hoisted(() => {
  const t = vi.fn((key) => key);
  const te = vi.fn(() => false);
  // Same behavior as in lin-pulsar-core: the message when the key exists, otherwise the default value.
  const translateOrDefault = vi.fn((defaultValue, key, ...args) =>
    te(key) ? t(key, ...args) : defaultValue
  );
  return {
    mockUi: vi.fn(() => ({ color: 'primary' })),
    mockRenderString: vi.fn(),
    mockT: t,
    mockTe: te,
    mockTranslateOrDefault: translateOrDefault,
    mockUseScopedI18n: vi.fn(() => ({ t, te, translateOrDefault })),
    mockGetUiDesign: vi.fn(),
  };
});

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue, isObject } = await vi.importActual(
    '@linagora/lin-pulsar-core'
  );
  return {
    useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
    getNestedValue,
    getUiDesign: mockGetUiDesign,
    isObject,
    useNunjucks: () => ({ renderString: mockRenderString }),
    useScopedI18n: mockUseScopedI18n,
    useUiDesign: () => ({ ui: mockUi }),
  };
});

describe('Test component: EntityChip', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    i18nScope: 'test-scope',
    instanceId: 'test-instance',
    entity: 'CODE_A',
    type: 'opal-code',
  };

  /**
   * Mounts the component with the default props merged with the given overrides.
   * @param props - Props overriding the default ones.
   * @returns The mounted wrapper.
   */
  function mountComponent(props = {}) {
    return shallowMount(EntityChip, {
      props: { ...defaultProps, ...props },
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockRenderString.mockImplementation((template) => template);
    mockTe.mockImplementation(() => false);
    mockGetUiDesign.mockReturnValue({
      'entity-chip': {
        'q-chip': { color: 'grey', dense: true },
        'opal-code': { 'q-chip': { color: 'primary', textColor: 'white' } },
      },
      'test-namespace': {
        'entity-chip': {
          'q-chip': { textColor: 'black', square: true },
          'opal-code': { 'q-chip': { color: 'secondary', textColor: null } },
        },
      },
    });
    wrapper = mountComponent();
  });

  describe('Test computed: localI18nScope', () => {
    it('should append .EntityChip to the provided i18nScope', () => {
      expect(wrapper.vm.localI18nScope).toBe('test-scope.EntityChip');
      expect(mockUseScopedI18n).toHaveBeenCalledWith('test-scope.EntityChip');
    });

    it('should fall back to the instanceId when no i18nScope is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined });

      expect(wrapper.vm.localI18nScope).toBe('test-instance.EntityChip');
    });

    it('should use the component name alone when neither i18nScope nor instanceId is provided', () => {
      wrapper = mountComponent({ i18nScope: undefined, instanceId: undefined });

      expect(wrapper.vm.localI18nScope).toBe('EntityChip');
    });
  });

  describe('Test computed: renderedType', () => {
    it('should render the type template with the item', () => {
      wrapper = mountComponent({
        entity: { type: 'structure' },
        type: '{{ entity.type }}',
      });

      expect(wrapper.vm.renderedType).toBe('{{ entity.type }}');
      expect(mockRenderString).toHaveBeenLastCalledWith('{{ entity.type }}', {
        entity: { type: 'structure' },
      });
    });

    it('should trim the rendered type', () => {
      mockRenderString.mockImplementation(() => ' structure \n');
      wrapper = mountComponent();

      expect(wrapper.vm.renderedType).toBe('structure');
    });

    it('should be empty without any type', () => {
      mockRenderString.mockClear();
      wrapper = mountComponent({ type: undefined });

      expect(wrapper.vm.renderedType).toBe('');
      expect(mockRenderString).not.toHaveBeenCalled();
    });
  });

  describe('Test computed: globalTypeDesignNamespace', () => {
    it('should be the global namespace of the type', () => {
      expect(wrapper.vm.globalTypeDesignNamespace).toBe(
        'entity-chip.opal-code'
      );
    });

    it('should be empty without any type', () => {
      wrapper = mountComponent({ type: undefined });

      expect(wrapper.vm.globalTypeDesignNamespace).toBe('');
    });
  });

  describe('Test computed: localDesignNamespace', () => {
    it('should prefix the global namespace with the provided uiNamespace, whatever the type', () => {
      expect(wrapper.vm.localDesignNamespace).toBe(
        'test-namespace.entity-chip'
      );
    });

    it('should fall back to the instanceId when no uiNamespace is provided', () => {
      wrapper = mountComponent({ uiNamespace: undefined });

      expect(wrapper.vm.localDesignNamespace).toBe('test-instance.entity-chip');
    });

    it('should be empty when neither uiNamespace nor instanceId is provided', () => {
      wrapper = mountComponent({
        uiNamespace: undefined,
        instanceId: undefined,
      });

      expect(wrapper.vm.localDesignNamespace).toBe('');
    });
  });

  describe('Test computed: localTypeDesignNamespace', () => {
    it('should be the local namespace of the type', () => {
      expect(wrapper.vm.localTypeDesignNamespace).toBe(
        'test-namespace.entity-chip.opal-code'
      );
    });

    it('should be empty without any type', () => {
      wrapper = mountComponent({ type: undefined });

      expect(wrapper.vm.localTypeDesignNamespace).toBe('');
    });

    it('should be empty when neither uiNamespace nor instanceId is provided', () => {
      wrapper = mountComponent({
        uiNamespace: undefined,
        instanceId: undefined,
      });

      expect(wrapper.vm.localTypeDesignNamespace).toBe('');
    });
  });

  describe('Test function: readDesign', () => {
    it('should read the q-chip design of the namespace as is', () => {
      expect(wrapper.vm.readDesign('entity-chip.opal-code')).toEqual({
        color: 'primary',
        textColor: 'white',
      });
    });

    it('should leave out the props without any value', () => {
      expect(
        wrapper.vm.readDesign('test-namespace.entity-chip.opal-code')
      ).toEqual({ color: 'secondary' });
    });

    it('should be empty when the namespace has no design', () => {
      expect(wrapper.vm.readDesign('other-namespace.entity-chip')).toEqual({});
    });

    it('should be empty without any namespace', () => {
      mockGetUiDesign.mockClear();

      expect(wrapper.vm.readDesign('')).toEqual({});
      expect(mockGetUiDesign).not.toHaveBeenCalled();
    });
  });

  describe('Test computed: uiProps', () => {
    it('should take each prop from the local design of the type, then the local shared design, then the global design of the type', () => {
      expect(wrapper.vm.uiProps).toEqual({ color: 'primary' });
      expect(mockUi).toHaveBeenLastCalledWith('entity-chip', 'q-chip', {
        color: 'secondary',
        textColor: 'black',
        square: true,
      });
    });

    it('should complete the shared design with the global design of the type alone without any local namespace', () => {
      wrapper = mountComponent({
        uiNamespace: undefined,
        instanceId: undefined,
      });

      expect(wrapper.vm.uiProps).toEqual({ color: 'primary' });
      expect(mockUi).toHaveBeenLastCalledWith('entity-chip', 'q-chip', {
        color: 'primary',
        textColor: 'white',
      });
    });

    it('should apply the local shared design to a type without any local design', () => {
      mockGetUiDesign.mockReturnValue({
        'entity-chip': {
          structure: { 'q-chip': { color: 'primary', textColor: 'white' } },
        },
        'test-namespace': {
          'entity-chip': { 'q-chip': { color: 'grey' } },
        },
      });
      wrapper = mountComponent({ type: 'structure' });

      expect(mockUi).toHaveBeenLastCalledWith('entity-chip', 'q-chip', {
        color: 'grey',
        textColor: 'white',
      });
    });

    it('should use the local shared design over the shared design without any type', () => {
      wrapper = mountComponent({ type: undefined });

      expect(wrapper.vm.uiProps).toEqual({ color: 'primary' });
      expect(mockUi).toHaveBeenLastCalledWith('entity-chip', 'q-chip', {
        textColor: 'black',
        square: true,
      });
    });
  });

  describe('Test computed: labelParameters', () => {
    it('should give the attributes of an object item', () => {
      wrapper = mountComponent({ entity: { name: 'Item A' } });

      expect(wrapper.vm.labelParameters).toEqual({ name: 'Item A' });
    });

    it('should give a primitive item as value', () => {
      expect(wrapper.vm.labelParameters).toEqual({ value: 'CODE_A' });
    });

    it('should give a missing item as an empty value', () => {
      wrapper = mountComponent({ entity: null });

      expect(wrapper.vm.labelParameters).toEqual({ value: null });
    });

    it('should follow the item when it changes', async () => {
      await wrapper.setProps({ entity: { name: 'Item B' } });

      expect(wrapper.vm.labelParameters).toEqual({ name: 'Item B' });
    });
  });

  describe('Test computed: labelKey', () => {
    it('should be the message of the type when there is one', () => {
      mockTe.mockImplementation((key) => key === 'opal-code.label');
      wrapper = mountComponent();

      expect(wrapper.vm.labelKey).toBe('opal-code.label');
    });

    it('should be the shared message when the type has none', () => {
      expect(wrapper.vm.labelKey).toBe('label');
      expect(mockTe).toHaveBeenCalledWith('opal-code.label');
    });

    it('should be the shared message without any type', () => {
      wrapper = mountComponent({ type: undefined });

      expect(wrapper.vm.labelKey).toBe('label');
      expect(mockTe).not.toHaveBeenCalledWith('.label');
    });
  });

  describe('Test computed: label', () => {
    it('should translate a primitive item with the item as is by default', () => {
      mockTe.mockImplementation((key) => key === 'label');
      wrapper = mountComponent();

      expect(wrapper.vm.label).toBe('label');
      expect(mockTranslateOrDefault).toHaveBeenLastCalledWith(
        'CODE_A',
        'label',
        { value: 'CODE_A' }
      );
    });

    it('should translate a primitive item with the message of the type', () => {
      mockTe.mockImplementation((key) => key === 'opal-code.label');
      wrapper = mountComponent();

      expect(wrapper.vm.label).toBe('opal-code.label');
      expect(mockTranslateOrDefault).toHaveBeenLastCalledWith(
        'CODE_A',
        'opal-code.label',
        { value: 'CODE_A' }
      );
    });

    it('should show a primitive item as is without any message', () => {
      expect(wrapper.vm.label).toBe('CODE_A');
      expect(mockT).not.toHaveBeenCalled();
    });

    it('should show a number item as a string without any message', () => {
      wrapper = mountComponent({ entity: 42 });

      expect(wrapper.vm.label).toBe('42');
      expect(mockTranslateOrDefault).toHaveBeenLastCalledWith('42', 'label', {
        value: 42,
      });
    });

    it('should be empty for a missing item without any message', () => {
      wrapper = mountComponent({ entity: null });

      expect(wrapper.vm.label).toBe('');
    });

    it('should translate an object item, showing the missing key without any message', () => {
      mockTranslateOrDefault.mockClear();
      wrapper = mountComponent({ entity: { name: 'Item A' } });

      expect(wrapper.vm.label).toBe('label');
      expect(mockT).toHaveBeenLastCalledWith('label', { name: 'Item A' });
      expect(mockTranslateOrDefault).not.toHaveBeenCalled();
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
