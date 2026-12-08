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
import { reactive } from 'vue';
import { useFieldDisplayAcl } from '../../../src/composables/useFieldDisplayAcl';

const mockIsAllowed = vi.fn();
const mockIsActionAllowed = vi.fn();

vi.mock('@linagora/lin-pulsar-core', () => ({
  useLinPulsarAcl: () => ({
    isAllowed: mockIsAllowed,
    isActionAllowed: mockIsActionAllowed,
  }),
}));

describe('Test composable: useFieldDisplayAcl', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Test function: useFieldDisplayAcl', () => {
    it.each([
      [undefined, undefined, true],
      [['allowed'], ['allowed'], true],
      [['refused'], undefined, false],
      [undefined, ['refused'], false],
    ])(
      'should combine the field rule %j and the attribute rule %j into %s',
      (acl, attributeAcl, expected) => {
        mockIsAllowed.mockImplementation((rule) => !rule?.includes('refused'));
        const props = reactive({
          acl,
          definition: { name: 'login', acl: attributeAcl },
          entity: { id: '1' },
        });

        const isDisplayed = useFieldDisplayAcl(props);

        expect(isDisplayed.value).toBe(expected);
      }
    );

    it('should evaluate both rules with the entity of the form, again when the definition changes', () => {
      mockIsAllowed.mockImplementation((rule) => !rule?.includes('refused'));
      const props = reactive({
        acl: ['allowed'],
        definition: { name: 'login' },
        entity: { id: '1' },
      });

      const isDisplayed = useFieldDisplayAcl(props);

      expect(isDisplayed.value).toBe(true);
      expect(mockIsAllowed).toHaveBeenCalledWith(['allowed'], { id: '1' });
      expect(mockIsAllowed).toHaveBeenCalledWith(undefined, { id: '1' });
      props.definition = { name: 'login', acl: ['refused'] };
      expect(isDisplayed.value).toBe(false);
    });
  });
});
