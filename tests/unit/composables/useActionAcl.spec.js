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
import { ref } from 'vue';
import { useActionAcl } from '../../../src/composables/useActionAcl';

const mockIsAllowed = vi.fn();
const mockIsActionAllowed = vi.fn();

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({
    isAllowed: mockIsAllowed,
    isActionAllowed: mockIsActionAllowed,
  }),
}));

describe('Test composable: useActionAcl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Test function: useActionAcl', () => {
    it('should evaluate the ACL of the type with the entity of the component', () => {
      mockIsActionAllowed.mockReturnValue(false);
      const acl = { default: ['canManage'] };

      const { can } = useActionAcl(acl, () => ({ id: '1' }));

      expect(can('delete')).toBe(false);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(acl, 'delete', {
        id: '1',
      });
    });

    it('should evaluate the ACL of the type with the entity of the action when given', () => {
      mockIsActionAllowed.mockReturnValue(true);

      const { can } = useActionAcl(['canSee'], { id: '1' });

      expect(can('see', { id: 'row' })).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(['canSee'], 'see', {
        id: 'row',
      });
    });

    it('should give an empty entity when the entity is not an object', () => {
      mockIsActionAllowed.mockReturnValue(true);

      const { can } = useActionAcl(undefined, null);

      expect(can('create')).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(undefined, 'create', {});
    });

    it.each([
      ['an array', ['canManage']],
      ['an empty array', []],
      [
        'an object of rules',
        { default: ['canManage'], delete: [], update: undefined, see: null },
      ],
      ['null', null],
    ])('should give %s to lin-pulsar-core', (_, acl) => {
      mockIsActionAllowed.mockReturnValue(true);

      const { can } = useActionAcl(acl, { id: '1' });

      expect(can('delete')).toBe(true);
      expect(mockIsActionAllowed).toHaveBeenCalledWith(acl, 'delete', {
        id: '1',
      });
    });

    it.each([
      ['a string', 'canManageGroup'],
      ['a number', 3],
      ['an array holding a number', ['hasLevel', 3]],
      ['an object holding a string', { default: 'canManageGroup' }],
      ['an object holding an invalid rule', { delete: ['hasLevel', 3] }],
    ])(
      'should refuse every action when the ACL is %s and log an error, without evaluating it',
      (_, acl) => {
        const consoleError = vi
          .spyOn(console, 'error')
          .mockImplementation(() => {});

        const { can } = useActionAcl(acl, { id: '1' });

        expect(can('create')).toBe(false);
        expect(can('delete')).toBe(false);
        expect(mockIsActionAllowed).not.toHaveBeenCalled();
        expect(consoleError).toHaveBeenCalledWith(
          `[LinPulsar] Invalid ACL of the actions, a rule or an object of rules is expected: ${JSON.stringify(acl)}`
        );
        consoleError.mockRestore();
      }
    );

    it('should read the current ACL and entity at each check', () => {
      mockIsActionAllowed.mockImplementation((acl, type, entity) =>
        Boolean(acl && entity.id)
      );
      const acl = ref(undefined);
      const entity = ref(null);

      const { can } = useActionAcl(acl, entity);

      expect(can('update')).toBe(false);
      acl.value = ['canManage'];
      entity.value = { id: '1' };
      expect(can('update')).toBe(true);
    });

    it('should refuse every action while the entity is not loaded, without evaluating the ACL, then evaluate it once loaded', () => {
      mockIsActionAllowed.mockReturnValue(true);
      const isEntityLoaded = ref(false);

      const { can } = useActionAcl(undefined, {}, isEntityLoaded);

      expect(can('create')).toBe(false);
      expect(can('see', { id: 'row' })).toBe(false);
      expect(mockIsActionAllowed).not.toHaveBeenCalled();

      isEntityLoaded.value = true;

      expect(can('create')).toBe(true);
    });

    it('should consider the entity loaded when the component does not tell', () => {
      mockIsActionAllowed.mockReturnValue(true);

      const { can } = useActionAcl(undefined, {});

      expect(can('create')).toBe(true);
    });
  });
});
