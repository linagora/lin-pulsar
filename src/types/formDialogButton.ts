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

import type {
  LinPulsarAttributeConfiguration,
  LinPulsarValueTypes,
} from '@linagora/lin-pulsar-core';
import type { CommonComponentProps, DisplayAclProps } from './common';

/**
 * Props definition for the FormDialogButton component.
 *
 * This interface describes the configuration of an action button opening the shared form dialog,
 * collecting user input and sending it through a configurable HTTP request.
 */
export interface FormDialogButtonProps
  extends CommonComponentProps, DisplayAclProps {
  /**
   * Identifier of the instance used for contextual data (e.g. API validation rules)
   * by the form dialog fields.
   */
  instanceId?: string;

  /**
   * Entity associated with the current context, provided to the Nunjucks context when rendering the
   * request URL and body, exposed as named parameters in the dialog title and content translations,
   * and used to pre-fill the form when `fillFormWithEntity` is enabled. Typically injected by the
   * zone hosting the component. May be null when the button is not attached to an entity.
   */
  entity?: Record<string, unknown> | null;

  /**
   * Parent of the entity associated with the current context, such as the application owning the
   * role targeted by the button, provided to the Nunjucks context when rendering the request URL
   * and body.
   */
  parent?: Record<string, unknown> | null;

  /**
   * Request URL, defined as a Nunjucks template rendered with a context containing `entity` (the
   * configured entity merged with the submitted form data) and `parent`.
   */
  url: string;

  /**
   * HTTP method used to send the request.
   * @default 'POST'
   */
  method?: 'POST' | 'PUT';

  /**
   * JSON payload sent as the request body. Every nested string property is rendered as a Nunjucks
   * template with a context containing `entity` (the configured entity merged with the submitted
   * form data) and `parent`. A value made of a single `{{ entity.<field> }}` lookup of a form field
   * is converted to the `type` of that field (see [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)).
   * Ignored when `multipart` is enabled.
   * @default {}
   */
  body?: Record<string, unknown>;

  /**
   * Types of the body values that are not form fields, by the dot-notation path of the context value
   * the template reads (e.g. `{ 'entity.parentId': 'Long' }` for `'{{ entity.parentId }}'`). They are
   * converted like the form fields, and take precedence over the type of a form field read at the
   * same path (see [Typed values](../../docs/components/button/FormDialogButton.md#typed-values)). Ignored when
   * `multipart` is enabled, like `body`.
   */
  extraBodyTypes?: LinPulsarValueTypes;

  /**
   * Whether the submitted form data is sent as a `multipart/form-data` body, one part per form
   * field, instead of the JSON `body`. Required to upload files selected through a `File` field.
   * @default false
   */
  multipart?: boolean;

  /**
   * Form fields rendered in the form dialog, defined as an array of LinPulsarAttributeConfiguration
   * objects (see FormDialog).
   */
  formFields: LinPulsarAttributeConfiguration[];

  /**
   * Whether the form is pre-filled with the entity values when the dialog opens. Fields whose name
   * matches an entity property are initialized with the entity value, which is useful for PUT
   * edition use cases.
   * @default false
   */
  fillFormWithEntity?: boolean;

  /**
   * Whether the button is disabled, preventing the form dialog from opening.
   * @default false
   */
  disable?: boolean;

  /**
   * When set, the component emits an event with this key on `uiEventSubject` after a successful
   * submission, with the response body as data. Lets a hosting page react to a submit, for example
   * reloading its entity through the `reloadDetailsOn` option of a details page, or reloading a
   * table through the `reloadTableOn` option of a table page.
   */
  emitOnSubmit?: string;
}

/**
 * Outputs (events) emitted by the FormDialogButton component.
 */
export interface FormDialogButtonOutputs {
  /**
   * Emitted with the response body returned by the API after a successful request.
   */
  submitted: [response: unknown];
}
