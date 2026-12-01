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
import { describe, expect, it } from 'vitest';
import {
  convertFormData,
  toListValues,
  toTextList,
} from '../../../src/services/fieldValueService';

describe('Test service: fieldValueService', () => {
  describe('Test function: toListValues', () => {
    it('should give an option of each string, and keep each option', () => {
      const option = { value: 'B', filterContext: { type: 'x' } };

      const values = toListValues(['A', option]);

      expect(values).toEqual([{ value: 'A' }, option]);
      expect(values[1]).toBe(option);
    });

    it('should give no option without values', () => {
      expect(toListValues(undefined)).toEqual([]);
      expect(toListValues([])).toEqual([]);
    });
  });

  describe('Test function: toTextList', () => {
    it('should read a list as a list of strings', () => {
      expect(toTextList(['A', 2])).toEqual(['A', '2']);
    });

    it('should leave out the missing items of a list', () => {
      expect(toTextList(['A', null, 'B', undefined])).toEqual(['A', 'B']);
    });

    it('should read a single value as a list holding it', () => {
      expect(toTextList('A')).toEqual(['A']);
      expect(toTextList(1)).toEqual(['1']);
    });

    it('should read a missing value as an empty list', () => {
      expect(toTextList(null)).toEqual([]);
      expect(toTextList(undefined)).toEqual([]);
    });

    it.each([
      ['a list of strings', ['A', 'B']],
      ['an empty list', []],
    ])('should give back %s as it is', (_, value) => {
      expect(toTextList(value)).toBe(value);
    });
  });

  describe('Test function: convertFormData', () => {
    it('should convert the values to the type of their form field', () => {
      const fields = [
        { name: 'name', type: 'String', input: 'Text' },
        { name: 'parentId', type: 'Long', input: 'DynamicList' },
        { name: 'ratio', type: 'Double', input: 'Text' },
        { name: 'active', type: 'Boolean', input: 'Boolean' },
        { name: 'level', type: 'Integer', input: 'Text' },
        { name: 'ids', type: 'Long', input: 'DynamicList' },
        { name: 'note', input: 'Text' },
      ];

      expect(
        convertFormData(
          {
            name: '01000',
            parentId: '12',
            ratio: '12.5',
            active: 'true',
            level: '',
            ids: ['12', '13'],
            note: '3',
            other: '4',
          },
          fields
        )
      ).toEqual({
        name: '01000',
        parentId: 12,
        ratio: 12.5,
        active: true,
        level: null,
        ids: ['12', '13'],
        note: '3',
        other: '4',
      });
    });

    it('should keep the values without form fields', () => {
      expect(convertFormData({ level: '3' }, undefined)).toEqual({
        level: '3',
      });
    });
  });
});
