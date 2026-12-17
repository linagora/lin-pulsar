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
import NumberSearchFilterPanel from '../../../../src/components/smart-filter/NumberSearchFilterPanel.vue';

vi.mock('@linagora/lin-pulsar-core', () => ({
  useUiDesign: () => ({ ui: vi.fn(() => ({})) }),
  useScopedI18n: () => ({
    t: vi.fn((key) => key),
    translateOrDefault: vi.fn((_defaultValue, key) => key),
  }),
  LinPulsarFilterValue: class {
    constructor(isNegation, operator, value) {
      this.isNegation = isNegation;
      this.operator = operator;
      this.value = value;
    }
  },
}));

const defaultProps = {
  uiNamespace: 'SmartFilter',
  i18nScope: 'myScope',
  fieldName: 'age',
};

function mountComponent(props = {}) {
  return shallowMount(NumberSearchFilterPanel, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        QInput: {
          template: '<input />',
          props: ['modelValue', 'prefix', 'suffix'],
        },
      },
    },
  });
}

describe('Test component: NumberSearchFilterPanel', () => {
  let wrapper;

  beforeEach(() => {
    vi.clearAllMocks();
    wrapper = mountComponent();
  });

  describe('Test computed: operators', () => {
    it('should expose 3 operator options', () => {
      expect(wrapper.vm.operators).toHaveLength(3);
    });

    it('should use base labels when negation is disabled', () => {
      expect(wrapper.vm.operators.map((o) => o.value)).toEqual([
        'inferior',
        'superior',
        'equals',
      ]);
      expect(wrapper.vm.operators[0].label).toBe('operators.inferior');
      expect(wrapper.vm.operators[1].label).toBe('operators.superior');
      expect(wrapper.vm.operators[2].label).toBe('operators.equals');
    });

    it('should use negated labels when negation is enabled', async () => {
      wrapper.vm.isNegation = true;
      await wrapper.vm.$nextTick();

      expect(wrapper.vm.operators[0].label).toBe('operators.notInferior');
      expect(wrapper.vm.operators[1].label).toBe('operators.notSuperior');
      expect(wrapper.vm.operators[2].label).toBe('operators.notEquals');
    });
  });

  describe('Test function: buildFilterValue', () => {
    it('should map inferior to lt_ with the raw input value', () => {
      wrapper.vm.inputValue = '42';
      wrapper.vm.selectedOperatorKey = 'inferior';

      const result = wrapper.vm.buildFilterValue();

      expect(result.operator).toBe('lt_');
      expect(result.value).toBe('42');
      expect(result.isNegation).toBe(false);
    });

    it('should map superior to gt_ with the raw input value', () => {
      wrapper.vm.inputValue = '18';
      wrapper.vm.selectedOperatorKey = 'superior';

      const result = wrapper.vm.buildFilterValue();

      expect(result.operator).toBe('gt_');
      expect(result.value).toBe('18');
    });

    it('should map equals to an empty operator with the raw input value', () => {
      wrapper.vm.inputValue = '0';
      wrapper.vm.selectedOperatorKey = 'equals';

      const result = wrapper.vm.buildFilterValue();

      expect(result.operator).toBe('');
      expect(result.value).toBe('0');
    });

    it('should propagate isNegation to the filter value', () => {
      wrapper.vm.isNegation = true;

      const result = wrapper.vm.buildFilterValue();

      expect(result.isNegation).toBe(true);
    });
  });

  describe('Test function: onSearch', () => {
    it('should emit search with the field name and the constructed filter value', () => {
      wrapper.vm.inputValue = '42';
      wrapper.vm.selectedOperatorKey = 'inferior';

      wrapper.vm.onSearch();

      expect(wrapper.emitted('search')).toBeTruthy();
      const payload = wrapper.emitted('search')[0][0];
      expect(payload.field).toBe('age');
      expect(payload.values).toHaveLength(1);
      expect(payload.values[0].operator).toBe('lt_');
      expect(payload.values[0].value).toBe('42');
    });

    it('should use the fieldName prop as the field in the payload', () => {
      wrapper = mountComponent({ fieldName: 'salary' });
      wrapper.vm.inputValue = '42';

      wrapper.vm.onSearch();

      expect(wrapper.emitted('search')[0][0].field).toBe('salary');
    });

    it('should not emit search when the input is empty', () => {
      wrapper.vm.inputValue = '';

      wrapper.vm.onSearch();

      expect(wrapper.emitted('search')).toBeUndefined();
    });

    it('should not emit search when the input holds only spaces', () => {
      wrapper.vm.inputValue = '   ';

      wrapper.vm.onSearch();

      expect(wrapper.emitted('search')).toBeUndefined();
    });

    it('should not emit search when the input is cleared to null', () => {
      wrapper.vm.inputValue = null;

      wrapper.vm.onSearch();

      expect(wrapper.emitted('search')).toBeUndefined();
    });
  });
});
