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

import { mount } from '@vue/test-utils';
import { Quasar } from 'quasar';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import EntityAttributePhoneField from '../../../../src/components/field/EntityAttributePhoneField.vue';

const masks = ['0# ## ## ## ##', '+33 # ## ## ## ##', '+## ## ## ## ## ##'];

const mockUseQuasarRules = vi.hoisted(() => vi.fn(() => [() => true]));
const mockToPhoneMasks = vi.hoisted(() => vi.fn());
const mockUi = vi.hoisted(() => vi.fn());
const mockApiEndpointContext = vi.hoisted(() => ({
  value: { params: { structureId: 'structure-7' } },
}));

vi.mock('../../../../src/composables/useApiEndpointContext', () => ({
  useApiEndpointContext: () => mockApiEndpointContext,
}));

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { formatPhone, getNestedValue, normalizePhone, setNestedValue } =
    await vi.importActual('@linagora/lin-pulsar-core');
  return {
    formatPhone,
    getNestedValue,
    normalizePhone,
    setNestedValue,
    useCommonMapper: () => ({ toPhoneMasks: mockToPhoneMasks }),
    useLinPulsarAcl: () => ({
      isAllowed: (acl) => !acl?.includes('refused'),
    }),
    useQuasarRules: mockUseQuasarRules,
    useScopedI18n: () => ({
      translateOrDefault: (defaultValue) => defaultValue,
    }),
    useUiDesign: () => ({ ui: mockUi }),
  };
});

describe('Test component: EntityAttributePhoneField', () => {
  let wrapper;
  let input;

  /**
   * Mounts the field in a parent that gives it back the entity it emits, as a form does.
   * @param entity - The entity of the form.
   * @param inputSettings - The settings of the field.
   */
  function mountField(
    entity = {},
    inputSettings = { maskI18NKey: 'application.phoneMasks' }
  ) {
    wrapper = mount(EntityAttributePhoneField, {
      global: { plugins: [Quasar] },
      props: {
        uiNamespace: 'namespace',
        i18nScope: 'scope',
        instanceId: 'id',
        definition: {
          name: 'phone',
          type: 'String',
          required: false,
          hasValidations: false,
          input: 'Phone',
          inputSettings,
        },
        entity,
        'onUpdate:entity': (updated) => wrapper.setProps({ entity: updated }),
      },
    });
    input = wrapper.find('input').element;
  }

  /**
   * Types a text in place of the one of the input.
   * @param text - The text to type.
   */
  async function type(text) {
    input.value = text;
    await wrapper.find('input').trigger('input');
  }

  /** Leaves the input, or presses Enter: the browser then sends a change event when its text was modified. */
  async function commit() {
    await wrapper.find('input').trigger('change');
  }

  beforeEach(() => {
    vi.clearAllMocks();
    mockToPhoneMasks.mockReturnValue(masks);
    mockUi.mockReturnValue({});
  });

  afterEach(() => {
    wrapper.unmount();
  });

  describe('Test input', () => {
    it('should be a tel input', () => {
      mountField();

      expect(input.type).toBe('tel');
      expect(wrapper.find('[data-cy="field_phone"]').exists()).toBe(true);
    });

    it('should neither reformat nor emit the number of the entity when it opens', async () => {
      mountField({ phone: '06.12.34.56.78' });
      await nextTick();

      expect(input.value).toBe('06.12.34.56.78');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
    });

    it('should show the new number of the entity', async () => {
      mountField({ phone: '3949' });

      await wrapper.setProps({ entity: { phone: '3631' } });
      expect(input.value).toBe('3631');

      await wrapper.setProps({ entity: {} });
      expect(input.value).toBe('');
    });
  });

  describe('Test format', () => {
    it('should store the number as typed until the field is left', async () => {
      mountField({ name: 'entity-name' });

      await type('0612345678');

      expect(input.value).toBe('0612345678');
      expect(wrapper.props('entity')).toEqual({
        name: 'entity-name',
        phone: '0612345678',
      });
    });

    it('should store the formatted number once the field is left', async () => {
      mountField({ name: 'entity-name' });

      await type('0612345678');
      await commit();

      expect(input.value).toBe('06 12 34 56 78');
      expect(wrapper.props('entity')).toEqual({
        name: 'entity-name',
        phone: '06 12 34 56 78',
      });
    });

    it('should format an international number', async () => {
      mountField();

      await type('0033612345678');
      await commit();
      expect(input.value).toBe('+33 6 12 34 56 78');

      await type('+33 (0)612345678');
      await commit();
      expect(input.value).toBe('+33 6 12 34 56 78');
    });

    it('should keep a value that no mask fits whole as typed', async () => {
      mountField();

      for (const value of ['3949', 'N/C', '06123', '06 12 34 56 789', '']) {
        await type(value);
        await commit();

        expect(input.value).toBe(value);
        expect(wrapper.props('entity')).toEqual({ phone: value });
      }
    });

    it('should store null when the field is cleared', async () => {
      mountField({ phone: '06' });

      wrapper
        .findComponent({ name: 'QInput' })
        .vm.$emit('update:modelValue', null);
      await commit();

      expect(wrapper.props('entity')).toEqual({ phone: null });
    });

    it('should format the value waiting for the debounce', async () => {
      mockUi.mockReturnValue({ debounce: 300 });
      mountField();

      await type('0612345678');
      expect(wrapper.emitted('update:entity')).toBeUndefined();
      await commit();

      expect(wrapper.props('entity')).toEqual({ phone: '06 12 34 56 78' });
    });

    it('should update only the nested attribute', async () => {
      mountField({ extraParameters: { role: 'admin' } });
      await wrapper.setProps({
        definition: {
          ...wrapper.props('definition'),
          name: 'extraParameters.phone',
        },
      });

      await type('0612345678');
      await commit();

      expect(wrapper.props('entity')).toEqual({
        extraParameters: { role: 'admin', phone: '06 12 34 56 78' },
      });
    });
  });

  describe('Test masks', () => {
    it('should read the masks of the i18n key', async () => {
      mountField(
        {},
        { maskI18NKey: 'application.phoneMasks', masks: ['##########'] }
      );

      await type('0612345678');
      await commit();

      expect(mockToPhoneMasks).toHaveBeenCalledWith('application.phoneMasks');
      expect(input.value).toBe('06 12 34 56 78');
    });

    it('should use the masks of the settings when the i18n key gives none', async () => {
      mockToPhoneMasks.mockReturnValue([]);
      mountField({}, { maskI18NKey: 'empty', masks: ['##-##'] });

      await type('0612');
      await commit();

      expect(input.value).toBe('06-12');
    });

    it('should use the masks of the settings when the message of the i18n key is empty', async () => {
      mockToPhoneMasks.mockReturnValue(['']);
      mountField({}, { maskI18NKey: 'empty', masks: ['##-##'] });

      await type('0612');
      await commit();

      expect(input.value).toBe('06-12');
    });

    it('should use the masks of the settings when the i18n key is unknown', async () => {
      mockToPhoneMasks.mockReturnValue(['unknown']);
      mountField({}, { maskI18NKey: 'unknown', masks: ['##-##'] });

      await type('0612');
      await commit();

      expect(input.value).toBe('06-12');
    });

    it('should use the masks of the settings without i18n key', async () => {
      mountField({}, { masks: ['##-##'] });

      await type('0612');
      await commit();

      expect(mockToPhoneMasks).not.toHaveBeenCalled();
      expect(input.value).toBe('06-12');
    });

    it('should store the value as typed without masks', async () => {
      mountField({}, {});

      await type('06.12');
      await commit();

      expect(wrapper.props('entity')).toEqual({ phone: '06.12' });
    });
  });

  describe('Test computed: rules', () => {
    it('should check the same rules as a text field', () => {
      mountField();

      expect(mockUseQuasarRules).toHaveBeenLastCalledWith(
        'id',
        wrapper.props('definition'),
        ['minLength', 'maxLength', 'pattern'],
        'scope.fields.phone',
        mockApiEndpointContext
      );
    });

    it('should check the formatted number while it is typed', async () => {
      const pattern = vi.fn(
        (value) => /^0\d( \d{2}){4}$/.test(value) || 'invalid'
      );
      mockUseQuasarRules.mockReturnValueOnce([pattern]);
      mountField();
      const { rules } = wrapper.findComponent({ name: 'QInput' }).props();

      await type('0612345678');

      expect(input.value).toBe('0612345678');
      expect(rules[0]('0612345678', {})).toBe(true);
      expect(pattern).toHaveBeenLastCalledWith('06 12 34 56 78', {});
    });

    it('should check a value that no mask fits as typed', () => {
      const rule = vi.fn(() => true);
      mockUseQuasarRules.mockReturnValueOnce([rule]);
      mountField();
      const { rules } = wrapper.findComponent({ name: 'QInput' }).props();

      for (const value of ['06123', 'N/C', '', null]) {
        rules[0](value, {});

        expect(rule).toHaveBeenLastCalledWith(value, {});
      }
    });

    it('should keep a rule given by its name', () => {
      mockUseQuasarRules.mockReturnValueOnce(['email']);
      mountField();

      expect(wrapper.findComponent({ name: 'QInput' }).props('rules')).toEqual([
        'email',
      ]);
    });

    it('should check no rule when they are ignored', async () => {
      mountField({}, { ignoreRules: true });
      expect(mockUseQuasarRules).not.toHaveBeenCalled();

      await wrapper.setProps({
        ignoreRules: true,
        definition: { ...wrapper.props('definition'), inputSettings: {} },
      });
      expect(mockUseQuasarRules).not.toHaveBeenCalled();
    });
  });

  describe('Test ACL', () => {
    it('should be hidden when its ACL rule or the one of its attribute is refused', async () => {
      mountField();

      await wrapper.setProps({ acl: ['refused'] });
      expect(wrapper.find('input').exists()).toBe(false);

      await wrapper.setProps({
        acl: undefined,
        definition: { ...wrapper.props('definition'), acl: ['refused'] },
      });
      expect(wrapper.find('input').exists()).toBe(false);
    });
  });
});
