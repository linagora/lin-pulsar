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
  TreeNodeType,
} from '@linagora/lin-pulsar-core';
import type { CommonComponentProps, DisplayAclProps } from './common';

/**
 * Props for the AttributeField component.
 * Extends common component props with additional properties specific to entity attributes.
 */
export interface AttributeFieldProps<T = Record<string, unknown>>
  extends CommonComponentProps, DisplayAclProps {
  /**
   * Identifier of the instance used for contextual data.
   */
  instanceId: string;
  /**
   * Configuration object defining the attribute.
   */
  definition: LinPulsarAttributeConfiguration<T>;
  /**
   * The entity object containing current attribute values.
   * Used for binding and updating the form fields.
   */
  entity: Record<string, unknown>;
  /**
   * Indicates whether to bypass validation rules for this field.
   * When set to true, validation rules will not be applied.
   * @default false
   */
  ignoreRules?: boolean;
  /**
   * When set, the component broadcasts an event on `uiEventSubject` with this key
   * whenever the entity is updated. When absent, no event is broadcast.
   */
  emitOnUpdate?: string;
}

/**
 * Outputs (events) emitted by the EntityAttributeField component.
 */
export interface EntityAttributeFieldOutputs {
  /**
   * Emitted when the entity object is updated.
   *
   * Payload: the updated entity object.
   */
  'update:entity': [Record<string, unknown>];
}

/**
 * Settings related to attribute validation.
 */
export interface FieldSettings extends Record<string, unknown> {
  /**
   * Indicates whether to bypass validation rules for this field.
   * When set to true, validation rules will not be applied.
   */
  ignoreRules?: boolean;

  /**
   * Indicates whether the field is disable (non-editable).
   * When set to true, the field will be rendered in a disabled state.
   */
  disable?: boolean;
}

/**
 * Settings for input number fields.
 */
export interface FieldNumberSettings extends FieldSettings {
  /**
   * Minimum value allowed for the input.
   */
  min?: number;
  /**
   * Maximum value allowed for the input.
   */
  max?: number;
}

/**
 * Settings for input text fields.
 */
export interface FieldTextSettings extends FieldSettings {
  /**
   * Minimum length allowed for the input.
   */
  minLength?: number;
  /**
   * Maximum length allowed for the input.
   */
  maxLength?: number;
  /**
   * Pattern that the input value must match.
   */
  pattern?: string;
}

/**
 * Settings for TextArea fields.
 */
export type FieldTextAreaSettings = FieldTextSettings;

/**
 * Settings for TextList fields, which hold a list of free texts entered one by one as chips.
 */
export type FieldTextListSettings = FieldSettings;

/**
 * Settings for input email fields.
 */
export interface FieldEmailSettings extends FieldTextSettings {
  /**
   * Indicates whether the field allows multiple email addresses.
   * When set to true, the input can accept a comma-separated list of email addresses.
   * @default false
   */
  multiple?: boolean;
}

/**
 * Settings for input phone fields.
 */
export interface FieldPhoneSettings extends FieldTextSettings {
  /**
   * Absolute internationalization key of the masks the number is formatted with once it is typed, looked up against the
   * **global** i18n instance (e.g. "application.phoneMasks"). The message is one mask or a list of masks, by order of
   * preference. A mask cannot contain `{`, `}`, `@` or `|`, which vue-i18n reads as message syntax.
   */
  maskI18NKey?: string;

  /**
   * Masks used when `maskI18NKey` is absent or gives no mask (e.g. ["0# ## ## ## ##"]).
   * Without any mask, the number is stored as typed.
   */
  masks?: string[];
}

/**
 * Settings for input file fields.
 */
export interface FieldFileSettings extends FieldSettings {
  /**
   * Maximum allowed file size, in megabytes.
   * When absent, the file size is not checked.
   */
  maxFileSize?: number;
  /**
   * Allowed file extensions, without the leading dot (e.g. `["png", "jpg"]`), compared case-insensitively.
   * When absent or empty, every extension is accepted.
   */
  allowedExtensions?: string[];
}

/**
 * Settings for input date fields.
 */
export interface FieldDateSettings extends FieldSettings {
  /**
   * Static date format mask used for internal date parsing and constraint computation (e.g. "YYYY/MM/DD").
   * Acts as the fallback when `valueFormatI18NKey` is absent or unresolved from the global i18n instance.
   * Falls back to QDATE_DEFAULT_MASK if not provided or falsy (including empty string).
   * @default QDATE_DEFAULT_MASK
   */
  valueFormat?: string;

  /**
   * Absolute internationalization key for the internal date format mask, looked up against the **global** i18n instance.
   * If the global i18n has a translation for this key, it will be used instead of the `valueFormat` fallback.
   * This enables locale-specific parsing formats (e.g. "YYYY/MM/DD" for a specific locale).
   * Must be an absolute key (not scoped to the component's i18n scope).
   * Falls back to `valueFormat` and then to QDATE_DEFAULT_MASK if not provided or unresolved.
   */
  valueFormatI18NKey?: string;

  /**
   * Static date format mask used for displaying dates in the input field and for validation rules (e.g. "DD/MM/YYYY").
   * Acts as the fallback when `maskI18NKey` is absent or unresolved from the global i18n instance.
   * This mask affects how users see dates in the input and which validation rules are applied.
   * Falls back to QDATE_DEFAULT_MASK if not provided or falsy (including empty string).
   * @default QDATE_DEFAULT_MASK
   */
  mask?: string;

  /**
   * Absolute internationalization key for the display date format mask, looked up against the **global** i18n instance.
   * If the global i18n has a translation for this key, it will be used instead of the `mask` fallback.
   * This enables locale-specific display formats (e.g. "DD/MM/YYYY" for French, "MM/DD/YYYY" for English).
   * Must be an absolute key (not scoped to the component's i18n scope).
   * Falls back to `mask` and then to QDATE_DEFAULT_MASK if not provided or unresolved.
   * This mask is used only for display and validation; the internal `valueFormat` is used for parsing and constraints.
   */
  maskI18NKey?: string;

  /**
   * Constraint applied to the date picker to restrict selectable dates.
   */
  options?: FieldDateOptions;
}

/**
 * Constraints applied to the date picker to restrict selectable dates.
 * All specified constraints are AND-ed: a date is selectable only if it
 * satisfies all of them. Each property accepts a single date string or an
 * array of date strings (Nunjucks template strings rendered with the current
 * entity and `today` in context, e.g. `"{{ today }}"` or
 * `"{{ entity.startDate }}"`). When an array is provided, all values of that
 * constraint must be satisfied.
 */
export interface FieldDateOptions {
  /**
   * Exclusive lower bound(s): the selected date must be strictly after each.
   */
  afterDate?: string | string[];
  /**
   * Exclusive upper bound(s): the selected date must be strictly before each.
   */
  beforeDate?: string | string[];
  /**
   * Inclusive lower bound(s): the selected date must be on or after each.
   */
  fromDate?: string | string[];
  /**
   * Inclusive upper bound(s): the selected date must be on or before each.
   */
  upToDate?: string | string[];
}

/**
 * Settings for input boolean fields.
 */
export interface FieldBooleanSettings extends FieldSettings {
  /**
   * Default value for the boolean field. When provided, this value will be used as the initial state of the field.
   */
  defaultValue?: unknown;

  /**
   * The model value that should be considered as checked/ticked/on.
   * @default true
   */
  trueValue?: unknown;

  /**
   * The model value that should be considered as unchecked/unticked/off.
   * @default false
   */
  falseValue?: unknown;
}

/**
 * Represents a single option in a filtered list field.
 */
export interface FieldListValue {
  /**
   * The option value displayed in the select.
   */
  value: string;

  /**
   * Conditions under which this option is shown.
   * Each key is an entity field name, with dot notation supported for nested
   * values (e.g. "extraParameters.login"); the value is a string or an array
   * of strings (OR logic within a key).
   * All keys must match simultaneously (AND logic across keys).
   * When absent, the option is always shown regardless of entity state.
   */
  filterContext?: Record<string, string | string[]>;
}

/**
 * Settings for fields that allow selection from a predefined list of values.
 */
export interface FieldListSettings extends FieldSettings {
  /**
   * Optional key used to display a label for the field in the UI.
   * If omitted, the field's `value` property will be used as the label.
   */
  optionLabel?: string;
  /**
   * List of possible values for the field.
   * Use `string[]` for a flat list with no filtering.
   * Use `FieldListValue[]` to configure conditional visibility via `filterContext`.
   */
  values: string[] | FieldListValue[];

  /**
   * Default value for the field. Must be one of the values defined in the `values` array.
   */
  defaultValue?: string;
}

/**
 * Settings for fields selecting several values of a predefined list with checkboxes (`CheckboxList` input).
 */
export interface FieldCheckboxListSettings extends FieldSettings {
  /**
   * Property of the values used as the default label of their checkbox, when no `options.<value>` translation exists.
   * @default 'value'
   */
  optionLabel?: string;

  /**
   * Values offered as checkboxes, as strings or as `FieldListValue` objects. Their `filterContext` is not applied.
   */
  values: string[] | FieldListValue[];

  /**
   * Values written into the entity by the form (`useFormEntity`) when the field is displayed and its attribute holds no
   * value. Values missing from `values` are left out.
   */
  defaultValue?: string[];

  /**
   * Values whose checkbox is shown, checked or not, but cannot be changed.
   */
  disabledValues?: string[];
}

/**
 * Represents a structured element returned by the DLVP route plugin.
 */
export interface DynamicListElement {
  /** The display label shown in the dropdown. */
  label: string;
  /** The stored value used for entity binding. */
  value: string;
  /** Whether the option is shown but cannot be selected. */
  disable?: boolean;
}

/**
 * Settings for fields that fetch options dynamically from a backend endpoint.
 */
export interface FieldDynamicListSettings extends FieldSettings {
  /**
   * Backend route path exposed by the DLVP route plugin, rendered as a Nunjucks template with the
   * edited entity as `entity` (e.g. "/api/organizations/{{ entity.organizationId }}/units").
   */
  route: string;

  /**
   * Paths of the values the `route` needs, in the template's own context (e.g. ["entity.orgId"]):
   * while any is empty the field is disabled and nothing is requested. Every entity value the
   * `route` interpolates MUST be declared, otherwise the first render requests a malformed URL and
   * silently drops the value already stored on the entity. See the component documentation.
   */
  routeDependencies?: string[];

  /**
   * Number of items to fetch per page.
   * @default 20
   */
  size?: number;

  /**
   * Nunjucks template rendered with each fetched element as context, the edited entity being
   * available as `entity`, to build the option label. Allows the field to consume any paginated
   * entity endpoint (e.g. "{{ lastname }} {{ firstname }}"). When omitted, the element `label`
   * property is used.
   */
  optionLabel?: string;

  /**
   * Nunjucks template rendered with each fetched element as context, the edited entity being
   * available as `entity`, to build the option value (e.g. "{{ id }}"). When omitted, the element
   * `value` property is used. The rendered value is a string: an entity value given as a number,
   * such as an integer identifier, is read as a string to match its option, and emitted back as a
   * number, like a number a template made of a single lookup (`{{ id }}`) renders.
   */
  optionValue?: string;

  /**
   * Nunjucks template rendered with each fetched element as context, the edited entity being
   * available as `entity` (e.g. "{{ disabled }}" or "{{ hasItem(entity.members, 'id', id) }}").
   * The option is disabled only when it renders to `true`: it stays listed but cannot be selected.
   * The options are rendered again whenever the entity changes, and the options holding the values
   * the entity was given are never disabled, so they can always be picked again, nor are the
   * selected ones with `multiple`, so that their chip can still be removed.
   */
  optionDisabled?: string;

  /**
   * When `true`, several options can be selected, shown as chips: the value is an array of option
   * values, an empty array when nothing is selected, and every value the entity was given keeps its
   * option enabled. `false` by default.
   */
  multiple?: boolean;

  /**
   * When `true`, the first page is requested when the list is opened for the first time instead of
   * on mount, so that a form repeating the field does not send one request per field when it opens.
   * A list holding preset values loads as soon as it holds them, so that they show their labels, and
   * a later route change loads at once.
   * Read once, when the field is mounted. `false` by default.
   */
  loadOnOpen?: boolean;

  /**
   * Controls uniqueness validation for this field.
   * - When `true`: uniqueness validation is enabled but no reference values are provided yet.
   *   The parent component or page **must** replace this boolean with the actual array of
   *   existing values against which uniqueness is checked before passing the definition
   *   to this component.
   * - When `false` or omitted: no uniqueness validation is performed.
   */
  unique?: boolean;
}

/**
 * Props of the dynamic list field: those of every attribute field, plus a context and an entity for
 * its templates.
 */
export interface DynamicListFieldProps extends AttributeFieldProps<FieldDynamicListSettings> {
  /**
   * Variables merged into the Nunjucks context of the `route`, `routeDependencies`, `optionLabel`,
   * `optionValue` and `optionDisabled` templates, next to `entity`, which a variable cannot hide
   * (e.g. `{ item }` for a list repeated per item of a collection). A fetched element wins over them
   * in the option templates.
   */
  context?: Record<string, unknown>;
  /**
   * Entity the templates read as `entity`, the edited `entity` by default: a field editing a copy
   * holding only its value can keep the templates on the whole entity. It wins over a `context`
   * variable named `entity`.
   */
  templateEntity?: Record<string, unknown>;
  /**
   * Whether the field holding the list hides it, such as an `EntityAttributeGroupedDynamicListField` refused by its
   * ACL: the list then renders nothing and loads nothing, as when its own ACL refuses it, and still drops its selection
   * when its route changes.
   * @default false
   */
  hidden?: boolean;
}

/**
 * Settings for fields assigning a multiple selection of a dynamic list to each item of a collection
 * held by the entity (`items`) or loaded from a route (`itemsRoute`).
 */
export interface FieldGroupedDynamicListSettings extends FieldSettings {
  /**
   * Dot-notation path of the collection in the entity (e.g. `teams`). Required without `itemsRoute`, ignored with it.
   */
  items?: string;
  /**
   * Route returning the items as pages, all of them being loaded, rendered as a Nunjucks template with the edited
   * entity as `entity` (e.g. "/structures/{{ entity.structureId }}/relations"). The items are only displayed, never
   * written in the entity.
   */
  itemsRoute?: string;
  /**
   * Paths of the values `itemsRoute` needs (e.g. ["entity.structureId"]): while any is empty, nothing is requested and
   * the stored value is emptied. Every entity value `itemsRoute` interpolates MUST be declared, otherwise the first
   * render requests a malformed URL, and a field hidden by its ACL silently drops the value already stored on the entity.
   */
  itemsRouteDependencies?: string[];
  /**
   * Number of items requested per page of `itemsRoute`.
   * @default 100
   */
  itemsSize?: number;
  /** Property of an item identifying it, copied into the stored value. Defaults to `id`. */
  itemKey?: string;
  /** Property holding the item key in each entry of the stored value. Defaults to `id`. */
  keyProperty?: string;
  /** Property holding the selected values in each entry of the stored value. Defaults to `values`. */
  valuesProperty?: string;
  /** Nunjucks template of the item label, rendered with `{ entity, item }`. */
  itemLabel: string;
  /** Nunjucks template of the item caption, rendered with `{ entity, item }`. */
  itemCaption?: string;
  /**
   * Settings of the dynamic list rendered for each item, always with `multiple`: its templates are
   * rendered with the item as `item`, next to `entity`.
   */
  field: FieldDynamicListSettings;
}

/**
 * Settings for fields selecting a node in a tree fetched from a backend endpoint.
 */
export interface FieldTreeSettings extends FieldSettings {
  /**
   * Backend route returning the flat tree nodes, rendered as a Nunjucks template with the edited
   * entity as `entity` (e.g. "/api/geographies").
   */
  route: string;

  /**
   * Paths of the values the `route` needs, in the template's own context (e.g. ["entity.orgId"]):
   * while any is empty the field is disabled and nothing is requested. Every entity value the
   * `route` interpolates MUST be declared, otherwise the first render requests a malformed URL.
   */
  routeDependencies?: string[];

  /**
   * The node types rendered in the tree: icons and labels are resolved from them, and a type
   * declared with `selectable: false` renders its nodes expandable but not selectable.
   */
  nodeTypes?: TreeNodeType[];

  /**
   * The flat node property holding the node identifier, stored as the field value.
   * @default 'id'
   */
  idKey?: string;

  /**
   * The flat node property holding the parent node identifier.
   * @default 'parentId'
   */
  parentIdKey?: string;

  /**
   * The flat node property holding the node type.
   * @default 'type'
   */
  typeKey?: string;

  /**
   * Whether the text filter is displayed above the tree.
   * @default false
   */
  searchEnabled?: boolean;

  /**
   * Number of nodes to fetch per page while loading the complete tree.
   * @default 50
   */
  nodesQuerySize?: number;

  /**
   * Whether several nodes can be selected: the value is then an array of node identifiers, an empty
   * array when nothing is selected, and clicking a node ticks or unticks it.
   * @default false
   */
  multiple?: boolean;
}
