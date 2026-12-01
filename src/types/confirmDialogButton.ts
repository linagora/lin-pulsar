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

import type { LinPulsarValueTypes } from '@linagora/lin-pulsar-core';
import type { CommonComponentProps, DisplayAclProps } from './common';

/**
 * Props of the `ConfirmDialogButton` component.
 */
export interface ConfirmDialogButtonProps
  extends CommonComponentProps, DisplayAclProps {
  /**
   * Module instance identifier, used as i18n scope fallback.
   */
  instanceId?: string;

  /**
   * Entity associated with the current context, provided to the Nunjucks context. Injected by the
   * hosting zone.
   */
  entity?: Record<string, unknown> | null;

  /**
   * Parent of the entity, such as the application owning a role, provided to the Nunjucks context.
   */
  parent?: Record<string, unknown> | null;

  /**
   * Request URL, defined as a Nunjucks template rendered with `entity` and `parent`.
   */
  url: string;

  /**
   * HTTP method used to send the request.
   */
  method: 'DELETE' | 'POST' | 'PUT';

  /**
   * JSON payload sent as the request body, every nested string property being a Nunjucks template.
   * Omitted from the request when empty.
   * @default {}
   */
  body?: Record<string, unknown>;

  /**
   * Types of the body values, by the dot-notation path of the context value the template reads (e.g.
   * `{ 'entity.parentId': 'Long' }` for `'{{ entity.parentId }}'`): a value made of a single lookup of
   * a typed path is converted to its type (see
   * [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)).
   */
  bodyTypes?: LinPulsarValueTypes;

  /**
   * Whether the button is disabled, preventing the confirmation dialog from opening. Either a
   * boolean, or a Nunjucks template rendered with `entity` and `parent` that disables the button
   * when it renders to `true`, for example `"{{ not entity.deletable }}"`.
   * @default false
   */
  disable?: string | boolean;

  /**
   * When set, the component emits an event with this key on `uiEventSubject` after a successful
   * request, with the response body as data. Lets a hosting page react to the action, for example
   * reloading a table through the `reloadTableOn` option of a table page.
   */
  emitOnSubmit?: string;

  /**
   * When set, the component waits after a successful request for the end of the job it started, for example a
   * recomputation answered by `202 Accepted`: it requests the status URL at once, then every `interval`, until the
   * `until` template renders to `true` or `timeout` expires. The dialog does not wait for it, and the button stays
   * disabled meanwhile. It tolerates two consecutive failed status requests and stops at the third.
   */
  waitForCompletion?: ConfirmDialogButtonCompletion;

  /**
   * When set with `waitForCompletion`, the component emits an event with this key on `uiEventSubject` once the job is
   * complete, with the body of the last status response as data. Lets a hosting page reload what the job changed,
   * for example a table through its `reloadOn` option.
   */
  emitOnCompletion?: string;
}

/**
 * How the `ConfirmDialogButton` component waits for the end of the job started by its request.
 */
export interface ConfirmDialogButtonCompletion {
  /**
   * Status URL, defined as a Nunjucks template rendered with `entity`, `parent` and `response`, the body of the
   * response to the request. Requested with the `GET` method.
   */
  url: string;

  /**
   * Nunjucks template rendered with `entity`, `parent`, `response` and `status`, the body of the last status response:
   * the job is complete when it renders to `true`, for example `"{{ not status.running }}"`.
   */
  until: string;

  /**
   * Delay between two status requests, in milliseconds. A value that is not a positive number falls back to the
   * default.
   * @default 2000
   */
  interval?: number;

  /**
   * Time after which the component stops waiting, in milliseconds, and notifies the user with `completionTimeout`. A
   * value that is not a positive number falls back to the default.
   * @default 300000
   */
  timeout?: number;
}

/**
 * Events emitted by the `ConfirmDialogButton` component.
 */
export interface ConfirmDialogButtonOutputs {
  /**
   * Emitted with the response body returned by the API after a successful request.
   */
  submitted: [response: unknown];
}
