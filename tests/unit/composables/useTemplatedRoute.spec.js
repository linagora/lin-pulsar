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
import { ref } from 'vue';
import { useTemplatedRoute } from '../../../src/composables/useTemplatedRoute';

vi.mock('@linagora/lin-pulsar-core', async () => {
  const { getNestedValue } = await vi.importActual('@linagora/lin-pulsar-core');
  return {
    getNestedValue,
    useNunjucks: () => ({
      renderString(value, context) {
        return value.replace(
          /\{\{ entity\.(\w+) \}\}/g,
          (_, key) => context.entity?.[key] ?? ''
        );
      },
    }),
  };
});

describe('Test composable: useTemplatedRoute', () => {
  it('should render the template with the context', () => {
    const { renderedRoute } = useTemplatedRoute(
      () => ({ entity: { id: '42' } }),
      () => '/accounts/{{ entity.id }}',
      () => []
    );

    expect(renderedRoute.value).toBe('/accounts/42');
  });

  it('should resolve the dependencies against the context', () => {
    const context = ref({ entity: {} });
    const { areRouteDependenciesSatisfied } = useTemplatedRoute(
      context,
      () => '/accounts/{{ entity.id }}',
      () => ['entity.id']
    );

    expect(areRouteDependenciesSatisfied.value).toBe(false);

    context.value = { entity: { id: '42' } };

    expect(areRouteDependenciesSatisfied.value).toBe(true);
  });

  it('should resolve the dependencies against context variables other than the entity', () => {
    const { areRouteDependenciesSatisfied } = useTemplatedRoute(
      () => ({ entity: {}, country: { code: 'FR' } }),
      () => '/cities',
      () => ['country.code']
    );

    expect(areRouteDependenciesSatisfied.value).toBe(true);
  });

  it('should follow the context updates', () => {
    const context = ref({ entity: { id: '42' } });
    const { renderedRoute } = useTemplatedRoute(
      context,
      () => '/accounts/{{ entity.id }}',
      () => []
    );

    context.value = { entity: { id: '43' } };

    expect(renderedRoute.value).toBe('/accounts/43');
  });

  it('should follow the template updates', () => {
    const template = ref('/accounts/{{ entity.id }}');
    const { renderedRoute } = useTemplatedRoute(
      () => ({ entity: { id: '42' } }),
      template,
      () => []
    );

    template.value = '/groups/{{ entity.id }}';

    expect(renderedRoute.value).toBe('/groups/42');
  });

  it('should not trim the rendered route', () => {
    const { renderedRoute } = useTemplatedRoute(
      () => ({ entity: { id: '42' } }),
      () => ' /accounts/{{ entity.id }} ',
      () => []
    );

    expect(renderedRoute.value).toBe(' /accounts/42 ');
  });
});
