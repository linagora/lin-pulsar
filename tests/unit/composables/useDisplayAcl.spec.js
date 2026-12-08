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
import { useDisplayAcl } from '../../../src/composables/useDisplayAcl';

const mockIsAllowed = vi.fn();
const mockIsActionAllowed = vi.fn();

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({
    isAllowed: mockIsAllowed,
    isActionAllowed: mockIsActionAllowed,
  }),
}));

describe('Test composable: useDisplayAcl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Test function: useDisplayAcl', () => {
    it('should refuse a rule that is not an array and log an error', () => {
      const consoleError = vi
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      const isDisplayed = useDisplayAcl({ default: ['canSee'] }, { id: '1' });

      expect(isDisplayed.value).toBe(false);
      expect(mockIsAllowed).not.toHaveBeenCalled();
      expect(consoleError).toHaveBeenCalledWith(
        '[LinPulsar] Invalid ACL rule, an array of strings is expected: {"default":["canSee"]}'
      );
      consoleError.mockRestore();
    });

    it('should evaluate the rule with the entity', () => {
      mockIsAllowed.mockReturnValue(false);

      const isDisplayed = useDisplayAcl(() => ['canSee'], { id: '1' });

      expect(isDisplayed.value).toBe(false);
      expect(mockIsAllowed).toHaveBeenCalledWith(['canSee'], { id: '1' });
    });

    it.each([
      ['undefined', undefined],
      ['null', null],
      ['a string', 'entity'],
      ['an array', [{ id: '1' }]],
    ])('should give an empty entity when the entity is %s', (_, entity) => {
      mockIsAllowed.mockReturnValue(true);

      const isDisplayed = useDisplayAcl(['canSee'], entity);

      expect(isDisplayed.value).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['canSee'], {});
    });

    it('should evaluate the rule again when the rule or the entity changes', () => {
      mockIsAllowed.mockImplementation(
        (acl, entity) => acl === undefined || entity.id === '2'
      );
      const acl = ref(['canSee']);
      const entity = ref({ id: '1' });

      const isDisplayed = useDisplayAcl(acl, entity);

      expect(isDisplayed.value).toBe(false);
      entity.value = { id: '2' };
      expect(isDisplayed.value).toBe(true);
      entity.value = { id: '1' };
      acl.value = undefined;
      expect(isDisplayed.value).toBe(true);
    });
  });
});
