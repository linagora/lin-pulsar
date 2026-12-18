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
import { describe, expect, it, vi } from 'vitest';
import { ref, toRaw } from 'vue';
import { useFormEntity } from '../../../src/composables/useFormEntity';

/**
 * Refuses the rules containing `refused`, and the rules containing `needsName` evaluated with an entity without
 * `name`.
 */
const mockIsAllowed = vi.fn(
  (rule, entity) =>
    !rule?.includes('refused') &&
    (!rule?.includes('needsName') || entity?.name != null)
);

vi.mock('@linagora/lin-pulsar-core', async () => ({
  ...(await vi.importActual('@linagora/lin-pulsar-core')),
  useLinPulsarAcl: () => ({ isAllowed: mockIsAllowed }),
}));

/**
 * Builds the definition of a field.
 * @param name - The name of the attribute, in dot notation.
 * @param input - The input type of the field.
 * @returns The definition of the field.
 */
function field(name, input = 'TextList') {
  return { name, type: 'String', input };
}

/**
 * Sets an entity in a form holding the given fields.
 * @param entity - The entity set in the form.
 * @param fields - The definitions of the fields of the form.
 * @returns The entity the form then holds.
 */
function setEntity(entity, fields) {
  const form = useFormEntity(fields);

  form.entity.value = entity;
  return form.entity.value;
}

describe('Test composable: useFormEntity', () => {
  describe('Test computed: entity', () => {
    it('should start as an empty entity holding the initial values', () => {
      expect(useFormEntity([field('codes')]).entity.value).toEqual({
        codes: [],
      });
    });

    it('should start as an empty entity when no field needs an initial value', () => {
      expect(useFormEntity([field('name', 'Text')]).entity.value).toEqual({});
    });

    it('should write an empty list for an absent TextList attribute', () => {
      expect(setEntity({ name: 'entity-name' }, [field('codes')])).toEqual({
        name: 'entity-name',
        codes: [],
      });
    });

    it('should write an empty list for a null TextList attribute', () => {
      expect(setEntity({ codes: null }, [field('codes')])).toEqual({
        codes: [],
      });
    });

    it('should write an empty list at a nested path', () => {
      expect(
        setEntity({ settings: { name: 'entity-name' } }, [
          field('settings.codes'),
        ])
      ).toEqual({ settings: { name: 'entity-name', codes: [] } });
    });

    it('should initialize every TextList field of the form', () => {
      expect(setEntity({}, [field('codes'), field('aliases')])).toEqual({
        codes: [],
        aliases: [],
      });
    });

    it('should write a single value as a list of strings holding it', () => {
      expect(setEntity({ codes: 'A' }, [field('codes')])).toEqual({
        codes: ['A'],
      });
    });

    it('should write a list of non-strings as a list of strings', () => {
      expect(setEntity({ codes: [1, 2] }, [field('codes')])).toEqual({
        codes: ['1', '2'],
      });
    });

    it('should leave out the missing items of a list', () => {
      expect(setEntity({ codes: ['A', null] }, [field('codes')])).toEqual({
        codes: ['A'],
      });
    });

    it('should keep a list of strings already written', () => {
      const codes = ['A', 'B'];

      expect(toRaw(setEntity({ codes }, [field('codes')]).codes)).toBe(codes);
    });

    it('should leave the attributes of the other inputs as they are', () => {
      expect(
        setEntity({ name: null }, [
          field('name', 'Text'),
          field('roles', 'List'),
        ])
      ).toEqual({ name: null });
    });

    it('should hold the entity itself when no field needs an initial value', () => {
      const entity = { codes: ['A'] };

      expect(toRaw(setEntity(entity, [field('codes')]))).toBe(entity);
    });

    it('should not change the given entity', () => {
      const entity = { name: 'entity-name' };

      setEntity(entity, [field('codes')]);

      expect(entity).toEqual({ name: 'entity-name' });
    });

    it('should read the fields each time the entity is set', () => {
      const fields = ref([]);
      const { entity } = useFormEntity(fields);

      fields.value = [field('codes')];
      entity.value = { name: 'entity-name' };

      expect(entity.value).toEqual({ name: 'entity-name', codes: [] });
    });

    it('should accept the fields as a getter', () => {
      const { entity } = useFormEntity(() => [field('codes')]);

      expect(entity.value).toEqual({ codes: [] });
    });
  });

  describe('Test CheckboxList fields', () => {
    const scopes = (inputSettings) => ({
      ...field('scopes', 'CheckboxList'),
      inputSettings: { values: ['openid', 'email'], ...inputSettings },
    });

    it('should write the known values of the default value for an absent or null attribute', () => {
      const fields = [scopes({ defaultValue: ['openid', 'unknown'] })];

      expect(setEntity({}, fields)).toEqual({ scopes: ['openid'] });
      expect(setEntity({ scopes: null }, fields)).toEqual({
        scopes: ['openid'],
      });
    });

    it('should read a single default value, as a List field writes it, as a list holding it', () => {
      expect(setEntity({}, [scopes({ defaultValue: 'email' })])).toEqual({
        scopes: ['email'],
      });
    });

    it('should write each value of the attribute or of the default value once', () => {
      const fields = [scopes({ defaultValue: ['email', 'email'] })];

      expect(setEntity({}, fields)).toEqual({ scopes: ['email'] });
      expect(
        setEntity({ scopes: ['openid', 'email', 'email'] }, fields)
      ).toEqual({ scopes: ['openid', 'email'] });
    });

    it('should write an empty list for an absent attribute without default value', () => {
      expect(setEntity({}, [scopes()])).toEqual({ scopes: [] });
    });

    it('should keep the value of the attribute, an empty list included, as a list of strings', () => {
      const fields = [scopes({ defaultValue: ['openid'] })];

      expect(setEntity({ scopes: [] }, fields)).toEqual({ scopes: [] });
      expect(setEntity({ scopes: 'email' }, fields)).toEqual({
        scopes: ['email'],
      });
    });

    it('should initialize a TextList and a CheckboxList field of the same form', () => {
      expect(
        setEntity({}, [scopes({ defaultValue: ['email'] }), field('codes')])
      ).toEqual({ scopes: ['email'], codes: [] });
    });

    it('should leave out a CheckboxList field hidden by its ACL rule', () => {
      expect(
        setEntity({}, [
          { ...scopes({ defaultValue: ['openid'] }), acl: ['refused'] },
        ])
      ).toEqual({});
    });
  });

  describe('Test ACL', () => {
    it('should leave out a TextList field hidden by its ACL rule', () => {
      const entity = { name: 'entity-name' };

      expect(
        toRaw(setEntity(entity, [{ ...field('codes'), acl: ['refused'] }]))
      ).toBe(entity);
    });

    it('should keep the value of a hidden TextList field as it is', () => {
      expect(
        setEntity({ codes: 'A' }, [{ ...field('codes'), acl: ['refused'] }])
      ).toEqual({ codes: 'A' });
    });

    it('should initialize the displayed fields only', () => {
      expect(
        setEntity({}, [
          field('codes'),
          { ...field('aliases'), acl: ['refused'] },
        ])
      ).toEqual({ codes: [] });
    });

    it('should evaluate the ACL rule with the entity being set', () => {
      const { entity } = useFormEntity([
        { ...field('codes'), acl: ['needsName'] },
      ]);

      expect(entity.value).toEqual({});

      entity.value = { name: 'entity-name' };

      expect(entity.value).toEqual({ name: 'entity-name', codes: [] });
      expect(mockIsAllowed).toHaveBeenLastCalledWith(['needsName'], {
        name: 'entity-name',
      });
    });
  });
});
