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

/**
 * HTTP statuses of a load refused because the entity does not exist or is out of the scope of the user, the API hiding
 * the entities the user cannot see.
 */
const NOT_FOUND_OR_DENIED_STATUSES = [403, 404];

/**
 * Error of a request, holding the response of the API when it answered.
 */
interface RequestError {
  /** Response of the API, absent when the request got no answer. */
  response?: {
    /** HTTP status of the response. */
    status?: number;
  };
}

/**
 * Whether the load of an entity failed because the entity is not found or its access is denied.
 * @param error - The error of the load.
 * @returns Whether the error response has a not found or forbidden status.
 */
export function isNotFoundOrDenied(error: unknown): boolean {
  const status = (error as RequestError | null)?.response?.status;
  return status !== undefined && NOT_FOUND_OR_DENIED_STATUSES.includes(status);
}
