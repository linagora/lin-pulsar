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

import type { Page } from '@linagora/lin-pulsar-core';
import { getHttpClient } from '@linagora/lin-pulsar-core';

/** The options of `fetchAllPages`. */
interface FetchAllPagesOptions {
  /** Whether to reject a response that is not a page, for a caller that must tell it from an empty one. */
  isStrict?: boolean;
}

/**
 * Fetches every page of a paginated endpoint and accumulates their content. Pages are requested
 * with a plain zero-based pagination until the last one; a response without a body is treated as
 * the last page, unless `options.isStrict` is set.
 * @param url - The endpoint returning a paginated response.
 * @param size - The number of items fetched per page.
 * @param signal - An optional abort signal cancelling the remaining requests.
 * @param options - The options of the load.
 * @returns A promise resolving to the accumulated items of every page.
 */
export async function fetchAllPages(
  url: string,
  size: number,
  signal?: AbortSignal,
  options: FetchAllPagesOptions = {}
): Promise<Record<string, unknown>[]> {
  const items: Record<string, unknown>[] = [];
  let page = 0;
  let isLast = false;

  while (!isLast) {
    const response = await getHttpClient().get<Page<Record<string, unknown>>>(
      url,
      { params: { page, size }, signal }
    );

    if (options.isStrict && !Array.isArray(response?.data?.content)) {
      throw new Error(`The response of ${url} is not a page.`);
    }
    items.push(...(response?.data?.content ?? []));
    isLast = response?.data?.last ?? true;
    page++;
  }

  return items;
}
