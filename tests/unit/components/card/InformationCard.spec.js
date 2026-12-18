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
import InformationCard from '../../../../src/components/card/InformationCard.vue';
import EntityLink from '../../../../src/components/link/EntityLink.vue';

const mockIsAllowed = vi.fn((acl) => !acl?.includes('refused'));

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
  useUiDesign: () => ({ ui: vi.fn(() => ({})) }),
}));

describe('Test component: InformationCard', () => {
  let wrapper;

  const defaultProps = {
    uiNamespace: 'test-namespace',
    label: 'Test label',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Test computed: displayValue', () => {
    it('should return the value when it is defined', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: 'Test value' },
      });

      expect(wrapper.vm.displayValue).toEqual('Test value');
    });

    it('should return a dash when the value is empty', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: '' },
      });

      expect(wrapper.vm.displayValue).toEqual('-');
    });

    it('should keep a blank value when the type is not link', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: '   ' },
      });

      expect(wrapper.vm.displayValue).toEqual('   ');
    });

    it('should return a dash when the value is not provided', () => {
      wrapper = shallowMount(InformationCard, {
        props: defaultProps,
      });

      expect(wrapper.vm.displayValue).toEqual('-');
    });
  });

  describe('Test computed: jsonData', () => {
    it('should be undefined when the type is not json', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: '{"a":1}' },
      });

      expect(wrapper.vm.jsonData).toBeUndefined();
    });

    it('should be undefined when the value is empty', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'json', value: '' },
      });

      expect(wrapper.vm.jsonData).toBeUndefined();
    });

    it('should be undefined when the string is not valid JSON', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'json', value: 'not json' },
      });

      expect(wrapper.vm.jsonData).toBeUndefined();
    });

    it('should be undefined when the value is not serializable', () => {
      const circular = { name: 'a1' };
      circular.self = circular;

      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'json', value: circular },
      });

      expect(wrapper.vm.jsonData).toBeUndefined();

      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'json', value: () => 'fn' },
      });

      expect(wrapper.vm.jsonData).toBeUndefined();
    });

    it('should return the object as plain JSON data', () => {
      wrapper = shallowMount(InformationCard, {
        props: {
          ...defaultProps,
          type: 'json',
          value: { name: 'a1', count: 2, ok: true, none: null },
        },
      });

      expect(wrapper.vm.jsonData).toEqual({
        name: 'a1',
        count: 2,
        ok: true,
        none: null,
      });
    });

    it('should parse a JSON string', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'json', value: '[1,"two"]' },
      });

      expect(wrapper.vm.jsonData).toEqual([1, 'two']);
    });
  });

  describe('Test computed: jinjaText', () => {
    it('should be undefined when the type is not jinja', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: '{{ a }}' },
      });

      expect(wrapper.vm.jinjaText).toBeUndefined();
    });

    it('should be undefined when the value is empty', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'jinja', value: '' },
      });

      expect(wrapper.vm.jinjaText).toBeUndefined();
    });

    it('should indent a JSON-shaped template and keep its expressions', () => {
      wrapper = shallowMount(InformationCard, {
        props: {
          ...defaultProps,
          type: 'jinja',
          value:
            '{ "sub": {{ payload.id | tojson }}, "roles": [{{ roles | tojson }}] }',
        },
      });

      expect(wrapper.vm.jinjaText).toEqual(
        '{\n  "sub": {{ payload.id | tojson }},\n  "roles": [\n    {{ roles | tojson }}\n  ]\n}'
      );
    });

    it('should keep expressions located inside JSON strings', () => {
      wrapper = shallowMount(InformationCard, {
        props: {
          ...defaultProps,
          type: 'jinja',
          value:
            '{ "name": "{{ payload.firstname }}", "id": {{ payload.id }} }',
        },
      });

      expect(wrapper.vm.jinjaText).toEqual(
        '{\n  "name": "{{ payload.firstname }}",\n  "id": {{ payload.id }}\n}'
      );
    });

    it('should return the raw template when it is not JSON-shaped', () => {
      const value = '{% for r in roles %}{{ r }}{% endfor %}';
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'jinja', value },
      });

      expect(wrapper.vm.jinjaText).toEqual(value);
    });
  });

  describe('Test computed: isLink', () => {
    const linkProps = {
      ...defaultProps,
      type: 'link',
      value: 'John Doe',
      entity: { managerId: '42' },
      to: '/accounts/{{ entity.managerId }}',
      routeDependencies: ['entity.managerId'],
    };

    it('should render the value inside an EntityLink configured with the link props', () => {
      wrapper = shallowMount(InformationCard, {
        props: linkProps,
        global: { renderStubDefaultSlot: true },
      });

      expect(wrapper.vm.isLink).toBe(true);
      expect(wrapper.findComponent(EntityLink).props()).toMatchObject({
        entity: { managerId: '42' },
        to: '/accounts/{{ entity.managerId }}',
        routeDependencies: ['entity.managerId'],
      });
      expect(wrapper.vm.displayValue).toBe('John Doe');
    });

    it('should render a link for a numeric value', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...linkProps, value: 42 },
      });

      expect(wrapper.vm.isLink).toBe(true);
      expect(wrapper.vm.displayValue).toBe(42);
    });

    it('should be false when the type is not link', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...linkProps, type: 'text' },
      });

      expect(wrapper.vm.isLink).toBe(false);
    });

    it('should be false when no destination is set', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...linkProps, to: undefined },
      });

      expect(wrapper.vm.isLink).toBe(false);
    });

    it('should be false when the value is empty, so that a dash is displayed', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...linkProps, value: '' },
      });

      expect(wrapper.vm.isLink).toBe(false);
      expect(wrapper.vm.displayValue).toBe('-');
    });

    it('should be false when the value is blank, so that a dash is displayed', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...linkProps, value: '   ' },
      });

      expect(wrapper.vm.isLink).toBe(false);
      expect(wrapper.vm.displayValue).toBe('-');
    });
  });

  describe('Test computed: isList', () => {
    it('should be true for a list value with the list type', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: [] },
      });

      expect(wrapper.vm.isList).toBe(true);
    });

    it('should be false for a value that is not a list, displayed as text', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: 'openid' },
      });

      expect(wrapper.vm.isList).toBe(false);
      expect(wrapper.vm.displayValue).toBe('openid');
    });

    it('should be false when the type is not list', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, value: ['openid'] },
      });

      expect(wrapper.vm.isList).toBe(false);
    });
  });

  describe('Test computed: listItems', () => {
    it('should give the items of a list value as strings', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: ['openid', 2] },
      });

      expect(wrapper.vm.listItems).toEqual(['openid', '2']);
    });

    it('should leave out the empty items', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: ['openid', null, ''] },
      });

      expect(wrapper.vm.listItems).toEqual(['openid']);
    });

    it('should be empty and display a dash for a list without items', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: [null] },
      });

      expect(wrapper.vm.listItems).toEqual([]);
      expect(wrapper.vm.displayValue).toBe('-');
    });

    it('should be empty when the value is not a list', () => {
      wrapper = shallowMount(InformationCard, {
        props: { ...defaultProps, type: 'list', value: 'openid' },
      });

      expect(wrapper.vm.listItems).toEqual([]);
    });
  });

  describe('Test ACL', () => {
    it('should be displayed without ACL rule', () => {
      wrapper = shallowMount(InformationCard, { props: defaultProps });

      expect(wrapper.vm.isAllowedByAcl).toBe(true);
    });

    it('should be displayed when its ACL rule is allowed, evaluated with its entity', async () => {
      wrapper = shallowMount(InformationCard, { props: defaultProps });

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
      wrapper = shallowMount(InformationCard, { props: defaultProps });

      await wrapper.setProps({ acl: ['refused'] });

      expect(wrapper.vm.isAllowedByAcl).toBe(false);
    });
  });
});
