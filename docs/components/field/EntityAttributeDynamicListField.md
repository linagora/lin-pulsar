# **EntityAttributeDynamicListField 📋**

The **EntityAttributeDynamicListField** component is a specialized attribute field designed to handle **dynamic list-based attributes** within an entity.

It relies on Quasar's `QSelect` component with **lazy loading** (dynamic loading on virtual scroll) and integrates with the `lin-pulsar-core` design system and scoped i18n to provide a fully customizable, localized, and reactive select input for structured `{ label, value }` elements fetched from a backend endpoint. The dropdown displays **labels** while the entity stores only the **value**.

The route itself is a **Nunjucks template** rendered against the edited entity, so the endpoint can depend on other attribute values (e.g. `/api/organizations/{{ entity.organizationId }}/units`). Options are reloaded automatically whenever the rendered route changes.

A templated route declares the values it needs through `routeDependencies`: while any of them is empty the field is **disabled** and nothing is requested. Declaring them is the integrator's responsibility — see _Declaring the interpolated values is the integrator's responsibility_.

Unlike `EntityAttributeListField`, which uses a static predefined list, this component fetches options **page by page** from a DLVP (Dynamic List Validation Plugin) route endpoint, loading more items as the user scrolls through the dropdown.

---

## **🎯 Purpose**

- Renders a dynamic list attribute using a dropdown/select field with lazy loading
- Fetches structured `{ label, value }` elements from a backend route endpoint (DLVP) using pagination
- Renders the `route` as a Nunjucks template against the edited entity, and reloads the options whenever the rendered route changes
- Drops the current selection on a route change, so a value picked under a previous scope is never carried over into the new list
- Disables the field and holds the route back while a value declared in `routeDependencies` is still empty, and loads the options as soon as they all hold a value
- Suspends a load it cannot perform instead of abandoning it, so restoring the value resumes the list where it stopped
- Optionally maps elements of any paginated entity endpoint to options through the `optionLabel` and `optionValue` Nunjucks templates, rendered with the element, the edited entity and the `context` prop
- Accepts a `context` prop whose variables join `entity` in every template, so that a list repeated per item of a collection can depend on its item (`/api/teams/{{ item.id | urlencode }}/roles`)
- Optionally disables individual options through the `optionDisabled` Nunjucks template, keeping them listed but unselectable, with a translated caption explaining why; the options follow the entity changes, and the ones the entity was given are never disabled
- Displays **labels** in the dropdown while storing only **values** in the entity
- Optionally selects several options with `multiple`, shown as chips (`useChips`, which the `<ns>.<name>` design can turn off) and stored as an array of values
- Optionally defers the first page to the first opening of the list with `loadOnOpen`: only a list without preset value waits, a list holding preset values loading as soon as it holds them so that they show their labels
- Requests a failed first page again when the list is opened again
- Loads additional pages on virtual scroll (infinite scrolling pattern)
- Resolves pre-filled entity values to their corresponding label via Quasar's `map-options`
- Synchronizes the selected value with the entity model
- Emits normalized entity updates on user selection
- Supports scoped translations for labels, hints, prefixes, and suffixes
- Enables UI customization via the design system
- Displays loading and error states during data fetching
- Supports disabling the field via `inputSettings.disable`

---

## **⚙️ Props**

The component uses `DynamicListFieldProps`: the shared `AttributeFieldProps` interface with `FieldDynamicListSettings`, plus an optional `context`, `templateEntity` and `hidden`.

| Prop             | Type                                                        | Required | Description                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------- | ----------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `instanceId`     | `string`                                                    | Yes      | Identifier used for contextual data                                                                                                                                                                                                                                                                                                                                         |
| `i18nScope`      | `string`                                                    | Yes      | I18n scope for localizing the component                                                                                                                                                                                                                                                                                                                                     |
| `uiNamespace`    | `string`                                                    | Yes      | Base UI design namespace for styling                                                                                                                                                                                                                                                                                                                                        |
| `definition`     | `LinPulsarAttributeConfiguration<FieldDynamicListSettings>` | Yes      | Attribute definition (name, type, input configuration)                                                                                                                                                                                                                                                                                                                      |
| `entity`         | `Record<string, unknown>`                                   | Yes      | Entity object containing the dynamic list attribute value                                                                                                                                                                                                                                                                                                                   |
| `ignoreRules`    | `boolean`                                                   | No       | Indicates whether to bypass validation rules for this field (default: false)                                                                                                                                                                                                                                                                                                |
| `context`        | `Record<string, unknown>`                                   | No       | Variables merged into the Nunjucks context of the route, dependency and option templates, next to `entity`, which a variable cannot hide (default: `{}`)                                                                                                                                                                                                                    |
| `templateEntity` | `Record<string, unknown>`                                   | No       | Entity the templates read as `entity`, the edited `entity` by default: a field editing a copy holding only its value keeps its templates on the whole entity                                                                                                                                                                                                                |
| `hidden`         | `boolean`                                                   | No       | Whether the field holding the list hides it, such as an `EntityAttributeGroupedDynamicListField` refused by its ACL: the list then renders nothing and loads nothing, as when `acl` is refused, and still drops its selection when its route changes (default: false)                                                                                                       |
| `acl`            | `AclRule`                                                   | No       | ACL rule deciding whether the field is displayed, evaluated with `entity`. The field is also hidden when the `acl` of `definition` is refused. A hidden field loads no option until it is allowed, even when it receives preset values with `loadOnOpen`: it loads them once displayed again. It still drops its selection when its route changes (see [ACL](../../acl.md)) |

### AttributeFieldProps Interface

```ts
export interface AttributeFieldProps<T = Record<string, unknown>> extends CommonComponentProps {
  /** Identifier of the instance used for contextual data. */
  instanceId: string;

  /** Attribute configuration describing how the field should be rendered. */
  definition: LinPulsarAttributeConfiguration<T>;

  /** Entity object holding the attribute value. */
  entity: Record<string, unknown>;

  /**
   * Indicates whether to bypass validation rules for this field.
   * When set to true, validation rules will not be applied.
   * @default false
   */
  ignoreRules?: boolean;
}
```

### DynamicListElement

```ts
export interface DynamicListElement {
  /** The display label shown in the dropdown. */
  label: string;
  /** The stored value used for entity binding. */
  value: string;
  /** Whether the option is shown but cannot be selected. */
  disable?: boolean;
}
```

### FieldDynamicListSettings

```ts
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

  /** Indicates whether to bypass validation rules for this field. */
  ignoreRules?: boolean;

  /** When true, the select is rendered as non-interactive (disabled state). */
  disable?: boolean;
}
```

---

## **📤 Events**

| Event           | Payload                   | Description                                                       |
| --------------- | ------------------------- | ----------------------------------------------------------------- |
| `update:entity` | `Record<string, unknown>` | Emitted when the selected value changes and the entity is updated |

### Event Semantics

- Emits the **entire updated entity object**
- Preserves immutability by creating a new entity reference
- Ensures the parent component remains the single source of truth

---

## **🌍 Internationalization (i18n)**

The component uses `useScopedI18n` to resolve translations for multiple UI text elements.

### Translation Scope

```ts
`${i18nScope}.fields.${definition.name}`;
```

### Supported Translation Keys

| Key            | Usage in UI                                            |
| -------------- | ------------------------------------------------------ |
| `label`        | Select label                                           |
| `hint`         | Helper text                                            |
| `prefix`       | Input prefix                                           |
| `suffix`       | Input suffix                                           |
| `disabledText` | Caption displayed under each disabled option           |
| `noOption`     | Message displayed when the loaded list holds no option |

`disabledText` is specific to this field: it only applies to the options `optionDisabled` disabled — see _Disabled Options_.

`noOption` is also specific to this field: without it, a loaded list without option does not open, as in Quasar.

### Error Translation Keys

| Key                                   | Usage                                                                            |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `validation.dynamicList.missingRoute` | Displayed when no `route` is configured at all                                   |
| `validation.dynamicList.fetchError`   | Displayed when a fetch request fails, or when an option template fails to render |

Two error sources, deliberately separate:

- **A missing `route` setting** is reported for as long as it is missing — no load can clear it
- **A failed request** is reported until the next load replaces it

A broken configuration outranks a failed request. A route that rendered **empty** is neither: like one waiting for a declared dependency, it suspends without a message of its own — though an earlier fetch error stays on screen.

### Fallback Behavior

```ts
translateOrDefault('', 'label');
```

- Returns the translated value if the key exists
- Falls back to the provided default value if missing
- Prevents displaying raw translation keys

---

## **🎨 UI Customization**

UI customization is handled via the `lin-pulsar-core` design system using `useUiDesign()`.

### Namespace Resolution

```ts
`${uiNamespace}.${definition.name}`;
```

### Applied Components

| Sub-namespace      | Quasar component | Props type                   | Usage                                                     |
| ------------------ | ---------------- | ---------------------------- | --------------------------------------------------------- |
| _(none)_           | `q-select`       | `LinPulsarQSelectProps`      | The select itself                                         |
| _(none)_           | `q-item`         | `LinPulsarQItemProps`        | Each option, when the two-line layout applies (see below) |
| _(none)_           | `q-item-section` | `LinPulsarQItemSectionProps` | The section holding the option label and caption          |
| _(none)_           | `q-item-label`   | `LinPulsarQItemLabelProps`   | The option label                                          |
| `disabled-caption` | `q-item-label`   | `LinPulsarQItemLabelProps`   | The `disabledText` caption of each disabled option        |
| `no-option`        | `q-item-section` | `LinPulsarQItemSectionProps` | The `noOption` message of a loaded list without option    |

The option elements are only rendered when the field has a `disabledText` translation: without it, Quasar renders the options itself and these keys have no effect. The props Quasar computes for an option (`clickable`, `active`, `disable`, `focused`...) win over the `q-item` design entry.

Example:

```ts
uiNamespace = 'entity-editor'

// Final UI namespaces
entity-editor.type → q-select
entity-editor.type → q-item, q-item-section, q-item-label
entity-editor.type.disabled-caption → q-item-label
```

The caption is rendered with `caption: true` unless the design configuration says otherwise. Like any design entry, it also accepts the `class` and `style` attributes (e.g. `"class": "text-negative"`).

This allows full control over appearance, validation rules, and behavior per attribute.

---

## **✅ Validation**

The component implements automatic validation based on the attribute's `inputSettings`, the `definition.required` property, and the `definition.hasValidations` property.

### Validation Rules

Validation rules are generated automatically using `useQuasarRules`:

```ts
const rules = computed(() => (!props.ignoreRules && !props.definition.inputSettings?.ignoreRules ? useQuasarRules(props.instanceId, props.definition, ['unique'], localI18nScope, apiEndpointContext) : []));
```

### Validation Execution Order

The validation rules are executed in a specific order to ensure proper validation flow:

1. **Required validation** (if applicable)
   - Depends on the `definition.required` property
   - If `definition.required` is `true`, this validation is automatically added as the **first rule** in the validation chain
   - Ensures that a value is selected before proceeding to other validations; with `multiple`, an empty array is missing

2. **Specific validation rules** (in order)
   - The rules specified in the `useQuasarRules` parameters (`['unique']` for dynamic list fields)
   - These rules are executed **in the order specified** in the array
   - Execute **after** the required validation (if present)

3. **Backend API validations** (if applicable)
   - Depends on the `definition.hasValidations` property
   - If `definition.hasValidations` is `true`, backend validation rules are added
   - These validations are executed **last**, after all client-side validations pass
   - Used for server-side validation logic (e.g., checking that the value exists in the dynamic list)

### Supported Validation Types

| Setting       | Description                                                                                                                                  | Example             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `required`    | Marks the field as mandatory. Setting comes from the `definition.required` property.                                                         | `required: true`    |
| `unique`      | Enforces that the selected value is unique among a list of existing values; with `multiple`, the whole selection is compared to each of them | `unique: true`      |
| `ignoreRules` | Bypass validation when set to `true`                                                                                                         | `ignoreRules: true` |

### Unique Rule — Parent Responsibility

The `unique` setting in `FieldDynamicListSettings` follows a **two-phase configuration** pattern:

**Phase 1 — Static configuration (schema / definition file)**

In the static attribute definition, `unique` is declared as a boolean to signal that uniqueness must be enforced:

```ts
definition.inputSettings = {
  route: '/api/types',
  unique: true, // signals intent, not yet the actual values
};
```

**Phase 2 — Runtime injection (parent component or page)**

Any Vue component or page that uses `EntityAttributeDynamicListField` directly, or uses it indirectly via `EntityAttributeField`, **must replace** `unique: true` with the actual array of existing values against which uniqueness should be checked:

```ts
// In the parent component, before passing the definition to the field:
const enrichedDefinition = {
  ...definition,
  inputSettings: {
    ...definition.inputSettings,
    unique: existingEntities.map((e) => e[definition.name]),
  },
};
```

- If `unique` remains `true` (boolean), `useQuasarRules` will receive no values to compare against and the validation will not work as intended
- The parent is responsible for knowing the context (e.g. the list of already-assigned values in a collection) and injecting the correct array
- When `unique` is `false` or `undefined` no uniqueness validation is performed

### Validation Behavior

- If `ignoreRules` (prop) and `definition.inputSettings.ignoreRules` are both `false` or undefined, validation rules are applied
- If `ignoreRules` (prop) or `definition.inputSettings.ignoreRules` is `true`, no validation is performed
- Validation messages are automatically translated using the instance's i18n scope

---

## **🧭 Nested Attributes**

The attribute `name` supports **dot notation** to target values located inside sub-objects of the entity (e.g. `extraParameters.login`):

- The initial value is read from the nested path (`getNestedValue` from lin-pulsar-core)
- Updates rewrite only the targeted nested property, preserving the rest of the entity structure (`setNestedValue` from lin-pulsar-core)
- Missing intermediate objects are created when updating; intermediate values that are not objects are replaced by objects
- The `update:entity` event still emits the **complete** updated entity object

---

## **🔁 Data Flow**

1. Initial value is resolved from:
   - the entity value at `definition.name` (existing value string in entity, a number such as an integer identifier
     being read as a string, like the option values)
   - `null` (fallback if no entity value exists)
   - with `multiple`, an array of those values instead, `[]` when the entity holds none

2. The `route` template is rendered against the entity; as soon as it resolves **and** every declared `routeDependencies` value is non-empty, the first page of `{ label, value }` elements is fetched from the backend — with `loadOnOpen`, a list without preset value only when it is opened for the first time, a list holding preset values at once
3. After the **first page** of each load, each preset value missing from the options gets a placeholder entry `{ label: value, value: value }` — unless that page failed, in which case the list stays empty so the error remains visible, and the page is requested again at the next opening; a later page that fails shows its error below the options
4. User scrolls through the dropdown → next page is fetched and appended; once the real option matching a preset value is loaded, its placeholder is automatically removed
5. Quasar's `map-options` resolves the stored value string to its corresponding label for display
6. User selects an element from the dropdown → `emit-value` ensures only the `value` string is stored
7. `localValue` is updated via `v-model` (a string, or an array of strings with `multiple`)
8. `updateValue()` emits `update:entity` with a new entity object, each value read from a number (an entity value or
   a fetched element `value`) being emitted as a number again
9. If the updated entity changes a value the route template depends on, the **selection is dropped** — a value picked from the previous route does not belong to the new one — and the options are discarded and refetched from page 0
10. If the update empties a declared dependency, or makes the route render empty, the load is **suspended**: nothing is requested, and the options, the selection and the cursor all survive

```text
Backend API → fetchPage() → allOptions (DynamicListElement[]) → QSelect (displays labels)
QSelect → localValue (value string) → updateValue → update:entity
```

---

## **🧠 Internal State Management**

### Options Management (Lazy Loading)

```ts
interface PagedFetch {
  readonly route: string;
  readonly controller: AbortController;
  nextPage: number;
  hasMore: boolean;
  hasPendingRequest: boolean;
}

const allOptions = ref<DynamicListElement[]>([]);
let currentFetch: PagedFetch | null = null;
let requestedRoute: string | null = null;
```

- `allOptions`: Accumulates all fetched `{ label, value }` elements across pages
- `PagedFetch`: One paginated load from a single route, holding its own pagination position. `route` is `readonly`, so page 3 of a load can never come from a different URL than page 0.
- `currentFetch`: The load the list is currently filled from, `null` while the field has none. Replacing it is what invalidates a response that arrives too late.
- `requestedRoute`: The last rendered route a request was opened on, `null` until the first one. It is what tells a **first** load, where the persisted value is kept, from a **later route change**, where the selection is dropped.

### Page Size Configuration

```ts
const pageSize = computed(() => props.definition.inputSettings?.size ?? 20);
```

- Uses the `size` property from `inputSettings` if provided
- Falls back to a default page size of 20

### Loading and Error States

```ts
const isLoading = ref(false);
const error = ref<string | null>(null);
```

- `isLoading`: `true` while a page fetch is in progress; shows a loading spinner in the `q-select`
- `error`: the failure of the last request. A missing `route` is reported separately — see _Error Translation Keys_ — and the `#no-option` slot displays whichever of the two applies
- While the first page waits for the opening (`loadOnOpen`) or loads, the `#no-option` slot shows a spinner: an empty list can therefore open, which is what starts the load with `loadOnOpen`

### Route Resolution

The `route` is a Nunjucks template rendered against the edited entity, exposed as `entity` — the same context the dependency paths are written against:

```json
{ "route": "/api/organizations/{{ entity.organizationId }}/units" }
```

- The variables of the `context` prop are available next to `entity` (`{ ...context, entity }`, a variable named `entity` being hidden), and a dependency path can point into them (`item.id`); a context change that changes the rendered route reloads the options like an entity change
- With `templateEntity`, the templates read it as `entity` instead of the edited entity, which still holds the value of the field
- A route without `{{` is used as-is
- It is rendered from the **first render onwards**: the field never guesses whether the entity is loaded yet, which is why `routeDependencies` exists — see _Declaring the interpolated values is the integrator's responsibility_
- A template that has not resolved renders empty, and the load simply suspends. Only a `route` missing from `inputSettings` is reported as an error.

### Route Dependencies

`routeDependencies` lists the values the route needs before it can be loaded. While any of them is empty the field is disabled and nothing is requested; once they all hold a value the options load.

- Each entry is a **dot-notation path** written exactly as in the route template — `entity.organizationId` for `{{ entity.organizationId }}` — sub-objects included (`entity.extraParameters.orgId`)
- A dependency the route does not use is accepted: it still gates the field, but changing its value asks for the same URL and reloads nothing
- Omitted or empty, the field behaves as if it had no dependency

A dependency counts as **missing** when its value is:

| Value                       | Satisfied |
| --------------------------- | --------- |
| `undefined` (absent path)   | ❌        |
| `null`                      | ❌        |
| `''` or a whitespace string | ❌        |
| `[]`                        | ❌        |
| `0`, `false`                | ✅        |
| `{}`                        | ✅        |
| Any other value             | ✅        |

Emptiness is only checked for what a route can interpolate — strings and arrays. An empty **object**
is a value, so declare the leaf the route reads (`entity.address.city`), not the object holding it.

#### ⚠️ A path that never resolves disables the field for good

A typo, or the `entity.` prefix left out, reads `undefined` forever: the field stays disabled and
reports **nothing**, since waiting for a dependency is deliberately not an error state and nothing
tells it apart from a value the user has not filled in yet. Check the `entity.` prefix first.

#### ⚠️ Declaring the interpolated values is the integrator's responsibility

The field never parses the `route`, so it cannot know which values a template interpolates, detect an
omission, or recover from one. Declaring them is up to **whoever configures the field**.

It is not an optimisation. A form renders before its entity is loaded, so an undeclared value is
rendered as empty — and what that produces depends on where it sits in the route:

| The route is…                          | With the value missing it renders… | When the entity arrives                                             |
| -------------------------------------- | ---------------------------------- | ------------------------------------------------------------------- |
| `{{ entity.listRoute }}` (whole route) | `''` — nothing is requested        | Treated as the first load: the stored value is **preserved**        |
| `/api/organizations//units`            | a malformed but valid-looking URL  | Treated as a **route change**: the stored value is silently dropped |

Declaring the values suppresses the second row entirely — the field simply waits:

```json
{
  "route": "/api/organizations/{{ entity.organizationId }}/units",
  "routeDependencies": ["entity.organizationId"]
}
```

### Disabled State

```ts
const isDisabled = computed(() => Boolean(props.definition.inputSettings?.disable) || !areDependenciesSatisfied.value);
```

- The select is non-interactive when it is explicitly disabled through `inputSettings.disable`, **or** while one of its declared dependencies is empty
- `disable` is read as **truthy**, not compared to `true`, so a setting coming from a JSON configuration disables this field exactly as it disables every other attribute field
- `disable: true` makes the field non-interactive but does **not** stop it loading: the options are still fetched, so `map-options` can resolve the stored value to its label. Only an empty dependency holds the request back.

### Fetch Trigger

The field loads whenever it can, and reacts to every change of the edited entity — not only at mount:

| State                    | Outcome                                                             |
| ------------------------ | ------------------------------------------------------------------- |
| A dependency is empty    | **Suspends** — nothing requested, nothing touched, nothing cleared  |
| Empty rendered route     | **Suspends**, identically                                           |
| Same route as before     | **Suspends** too: the list simply carries on where it was           |
| First route              | Fetches page 0 and **keeps** the preset value                       |
| The rendered route moved | **Abandons**: drops the selection, empties the list, fetches page 0 |

- Editing an entity attribute the route does not use does **not** refetch
- A dependency both gates the field and may template the route, but one change still reloads **once**
- A first page that fails leaves its error visible instead of hiding it behind the preset value

### Selection Reset

```ts
function clearSelection() { ... }
```

- A unit chosen under `org-1` is not a unit of `org-2`: the selection is dropped whenever the rendered route changes, and `update:entity` is emitted so the form stops carrying it
- The **first** load never clears anything — a persisted value survives a form mounted before its entity arrives
- Neither an emptied dependency nor a route that rendered empty is a route change: both suspend, and the selection stays
- Returning to a route already loaded is not a change either, so nothing is dropped and nothing is refetched

The field therefore emits outside of a user interaction, like `EntityAttributeListField` when its filtered list stops offering the selected value. Parent components must expect an `update:entity` carrying `null` for this attribute after an edit elsewhere in the form.

#### ⚠️ A disabled field still carries its value

The two list fields look alike but do **not** clear on the same trigger:

| Component                         | Clears the selection when…                                        |
| --------------------------------- | ----------------------------------------------------------------- |
| `EntityAttributeListField`        | its `options` no longer contain the value                         |
| `EntityAttributeDynamicListField` | the **rendered route** changes — not when the options are emptied |

Aligning them is impossible: a dependency is missing on **every** first render of a details page, so clearing there would wipe the persisted value before it was ever displayed.

The consequence is yours to handle — while a dependency is empty the field is disabled, yet the entity still carries the value selected under the previous route, and submitting the form persists it. Make the dependency itself **required** if that is not acceptable.

### Suspending and Abandoning

The field never has to choose between reloading everything and going blank — it has two distinct reactions.

#### Suspending

A dependency goes empty, the route renders empty, or it comes back to the one already loaded: the field **keeps what it has** and asks for nothing.

- The options, the selection and the scroll position all survive, so the selected value still displays with its **label** and scrolling resumes where it stopped instead of replaying page 0
- A request already in flight is left to finish, and its page is added normally
- A previous fetch error stays displayed — it describes the load, not the moment it failed

#### Abandoning

The rendered route changes, or the component unmounts: the field **throws the load away** and cancels its request. On a route change it also discards the options, drops the selection and fetches page 0 of the new route.

### Fetch Logic

Only the guarantees a caller can observe:

- A response from a superseded load is discarded whole — it cannot add options, advance the pagination, or change the error or loading state. Two loads of the **same** URL are still told apart, so `org-1 → org-2 → org-1` never appends page 0 twice.
- A missing or malformed response body is reported as a fetch error; an **empty** page is a success and simply ends the pagination
- The same page is never requested twice, however often the virtual scroll fires during a single gesture
- Abandoning a load cancels its request rather than merely ignoring the answer, so leaving a form while its list is loading costs nothing

### Preset Value Resolution

When editing an entity that already has a value, its option may not be in the first page. The field then shows the raw value as a placeholder, and replaces it with the real option — proper label included — as soon as a page brings it in.

This applies to the first load and to any reload a route change did not invalidate; a value the route change dropped is never re-injected. Two real options sharing a value are a backend duplicate, not a placeholder, and are left alone.

### Disabled Options

When `optionDisabled` is configured, every fetched element is rendered through it like `optionLabel` and `optionValue` are, and the option carries a `disable` flag read by Quasar's `option-disable`:

```ts
option.disable = option.value !== presetValue && renderString(optionDisabled, context).trim() === 'true';
```

- A Nunjucks template renders to a **string**, so only the literal `true` disables: `"yes"`, `1`, an empty render or a missing property all keep the option selectable
- The three templates share one context: the element itself, with the edited entity exposed as `entity` — e.g. `{{ hasItem(entity.members, 'id', id) }}` disables the members already assigned. An element carrying its own `entity` property shadows it
- A disabled option stays listed but cannot be selected: Quasar skips it on click and keyboard navigation
- `optionLabel` and `optionValue` are not required: `optionDisabled` alone switches the element to the rendered form, keeping its `label` and `value`
- The **preset options are never disabled**: the values the entity holds from outside the field — the ones loaded with it, as opposed to those picked in the dropdown — stay selectable whatever their template says, so the user can always come back to them after choosing other options. A route change drops them along with the selection
- The options **follow the entity**: whenever it changes, the loaded elements are rendered again, so a template reading another form field, such as a member added in the same form, disables or re-enables options already loaded. The pagination is untouched
- A template that **fails to render** is reported through `validation.dynamicList.fetchError`, like a failed request: the page is not appended and the next scroll requests it again. A failure while rendering the loaded elements again keeps the options as they were

When the field has a `disabledText` translation, the options are rendered through the `#option` slot on two lines — the label, then the translated caption under each disabled option. Without the translation, the default Quasar rendering is kept untouched, whether or not options are disabled.

The preset value placeholder is never disabled: it stands for a value the entity already holds.

### Virtual Scroll Handler

Reaching the end of the loaded options fetches the next page, until the backend reports the last one. While the field is disabled the dropdown cannot open, so nothing is paginated.

### Selected Value Management

```ts
const localValue = ref(toOptionValue(getNestedValue(props.entity, props.definition.name)));
```

- Uses a local reactive reference to isolate UI interaction
- Stores the **value string** (not the full `{ label, value }` object), thanks to Quasar's `emit-value` prop
- Falls back to `null` if the entity has no existing value
- Reads a number as a string (`toOptionValue`), in the entity as in the option values fetched from the backend: a
  rendered template is always a string, and Quasar matches the stored value with the options strictly
- A `watch` on `() => getNestedValue(props.entity, props.definition.name)` keeps `localValue` in sync when the parent updates the entity — it only triggers when the **specific attribute value** changes, not when other fields of the entity change
- Quasar's `map-options` resolves the stored value to its corresponding `{ label, value }` object for display

---

## **📡 Backend Integration**

### Dynamic List Service

The component uses a local service (`dynamicListService.ts`) to communicate with the backend:

```ts
import { getDynamicListPage } from '../../services/dynamicListService';
```

### Service API

```ts
export async function getDynamicListPage(route: string, pagination: Pagination, signal?: AbortSignal): Promise<Page<DynamicListElement>> {
  const response = await getHttpClient().get<Page<DynamicListElement>>(route, {
    params: pagination,
    signal,
  });
  return response.data;
}
```

The `signal` is what makes a replaced or unmounted fetch stop costing a response: the component passes
its `PagedFetch.controller.signal`, so aborting the controller aborts the request. It is optional, so a
caller that does not need cancellation keeps calling the service with two arguments.

### Backend Response Format (Spring Page)

The backend DLVP route plugin returns a standard Spring `Page<Map<String, String>>` response with structured elements:

```json
{
  "content": [
    { "label": "Type A", "value": "1" },
    { "label": "Type B", "value": "2" },
    { "label": "Type C", "value": "3" }
  ],
  "totalElements": 50,
  "totalPages": 5,
  "number": 0,
  "size": 10,
  "last": false,
  "first": true,
  "numberOfElements": 3,
  "empty": false
}
```

Key fields used by the component:

| Field     | Usage                                                    |
| --------- | -------------------------------------------------------- |
| `content` | Array of `{ label, value }` elements appended to options |
| `last`    | When `true`, stops fetching additional pages             |

---

## **💡 Usage Example**

```vue
<script setup lang="ts">
import EntityAttributeDynamicListField from '@/components/field/EntityAttributeDynamicListField.vue';

const entity = reactive({
  type: 'typeA',
});

const definition = {
  name: 'type',
  input: 'DynamicList',
  type: 'String',
  required: true,
  hasValidations: true,
  inputSettings: {
    route: '/api/types',
    size: 10,
    ignoreRules: false,
  },
};

const onUpdateEntity = (updatedEntity: Record<string, unknown>) => {
  Object.assign(entity, updatedEntity);
};
</script>

<template>
  <EntityAttributeDynamicListField
    ui-namespace="entity-editor"
    instance-id="user-1"
    i18n-scope="user-editor"
    :definition="definition"
    :entity="entity"
    @update:entity="onUpdateEntity"
  />
</template>
```

### Disabled Options Example

```ts
const definition = {
  name: 'accountId',
  input: 'DynamicList',
  type: 'String',
  required: true,
  inputSettings: {
    route: '/api/accounts',
    optionLabel: '{{ lastname }} {{ firstname }} ({{ email }})',
    optionValue: '{{ id }}',
    optionDisabled: '{{ hasItem(entity.members, "id", id) }}',
  },
};
```

With the translation:

```json
{
  "user-editor": {
    "fields": {
      "accountId": {
        "label": "Account",
        "disabledText": "This account is already a member"
      }
    }
  }
}
```

- Every account found in `entity.members` is listed greyed out, with the caption under its label
- Removing `disabledText` keeps the accounts disabled but renders the list on one line per option, as before

### Multiple Selection Example

```ts
const definition = {
  name: 'roleIds',
  input: 'DynamicList',
  type: 'Array',
  required: false,
  inputSettings: {
    route: '/api/roles',
    optionLabel: '{{ name }}',
    optionValue: '{{ id }}',
    multiple: true,
  },
};
```

- An entity holding `{ roleIds: [1, 2] }` shows the two roles as chips, read as `['1', '2']` like the option values
- Each preset value gets a placeholder until its option is loaded, and keeps its option enabled under `optionDisabled`
- Clearing the selection, or a route change, sets the value to `[]`

### Templated Route Example

A route may depend on another attribute of the same entity. Here the list of units is scoped to the organization currently selected on the entity, and `routeDependencies` declares the value that route needs:

```json
{
  "name": "unit",
  "type": "String",
  "input": "DynamicList",
  "inputSettings": {
    "route": "/api/organizations/{{ entity.organizationId }}/units",
    "routeDependencies": ["entity.organizationId"],
    "size": 10
  }
}
```

- While `organizationId` is empty the select is **disabled** and `/api/organizations//units` is never requested
- Picking `org-1` enables the field and fetches `/api/organizations/org-1/units`
- Moving to `org-2` fetches its page 0, discards the units of `org-1` and drops the selected unit from the entity
- Clearing the organization suspends instead: the units, the selection and the cursor are kept, and restoring `org-1` resumes without a request

Several dependencies can be declared, and they do not have to appear in the route:

```json
{
  "name": "accountId",
  "type": "String",
  "input": "DynamicList",
  "inputSettings": {
    "route": "/organizations/{{ entity.organizationId }}/accounts",
    "routeDependencies": ["entity.organizationId", "entity.unitId"]
  }
}
```

- The list stays disabled until **both** `organizationId` and `unitId` hold a value
- `unitId` is not part of the route, which the component never checks: emptying it disables the field, but changing it from one non-empty value to another asks for the same URL and reloads nothing

---

## **✅ Advantages**

- **Lazy loading:** Fetches options on demand, avoiding large upfront data transfers
- **Infinite scrolling:** Seamless pagination via Quasar's virtual scroll
- **Contextual routes:** The endpoint can depend on other entity attributes, keeping the options scoped to the current selection
- **Declared dependencies:** The values the route needs are configuration, not guesswork — the field stays disabled until they are all filled in, without reporting an error
- **Race-safe:** A slow response from a load that no longer applies never corrupts the list on screen
- **No stale selection:** On a route change, a value picked under the previous scope is removed from the entity rather than surviving as a fabricated option
- **Resumable:** A load held back by a missing value keeps its options and its cursor, so filling the value back in costs nothing
- **Loading and error states:** Visual feedback during data fetching
- **Focused responsibility:** Dedicated to dynamic list-based selection attributes
- **Immutable updates:** Avoids mutating the parent entity directly
- **Localized UI:** Supports multiple translatable UI elements
- **Highly customizable:** Fully integrated with the UI design system
- **Reusable:** Works across modules with different schemas
- **Framework-native:** Built using Vue 3 Composition API and Quasar standards

---

## **🧪 Testing Considerations**

- Verify initial selected value matches the entity state
- Assert `getDynamicListPage` is called on mount with `{ page: 0, size: configuredSize }` and the current fetch's abort signal
- Test default page size (20) when `size` is not configured
- Verify options are populated with `{ label, value }` objects after a successful fetch
- Verify `configurationError` reports a missing `route` setting, reports nothing when a configured one renders empty, and cannot be cleared by the loading flow
- Verify `displayedError` shows the configuration error over a fetch failure
- Verify a `route` that renders empty after a load suspends: no request, no `missingRoute`, everything kept
- Test error state on fetch failure
- Verify a templated `route` is rendered against the entity before being fetched
- Verify a route change reloads from page 0, drops the selection, emits `update:entity` with `null`, and rebuilds no placeholder
- Verify the preset value **survives** the first load, including when the entity arrives after mount
- Verify a route coming back to an already loaded one requests nothing, and the next scroll asks for the following page
- Verify `clearSelection` emits nothing when no value is selected — which is what keeps a route change silent in that state
- Verify **no** reload occurs when the entity changes outside of the values the route depends on
- Verify the field behaves as if it had no dependency when `routeDependencies` is absent
- Verify a dependency is satisfied only by a non-empty value: `undefined`, `null`, blank strings and empty arrays are missing, while `0` and `false` are values
- Verify a dependency located in a nested path is resolved
- Verify **no** request is sent while a declared dependency is empty, and that the state itself reports no error
- Verify the fetch happens once every dependency holds a value, including when several are declared
- Verify a dependency that changes the rendered route reloads the options **once**
- Verify the options, the selection, the cursor **and** the fetch error are all kept when a dependency becomes empty, and nothing is emitted
- Verify a route change **does** clear the fetch error, since `cancelFetch()` kills the fetch that owned it
- Verify a page arriving after a dependency was emptied is **kept**, placeholder included — suspending does not abort
- Verify `cancelFetch` aborts the request **and** drops `currentFetch`, clearing the spinner and the error it owned
- Verify `fetchPage` requests nothing when one of its requests is already pending, or when the last page was reached
- Verify the in-flight request is aborted on unmount
- Verify a response arriving after the route changed appends nothing, sets no `error`, and leaves the `isLoading` spinner its replacement owns
- Verify a response from a superseded load of the **same** route is discarded: going `A → B → A` while the first request for `A` is in flight must not append page 0 twice
- Verify a failure from a superseded load does not set the error state
- Verify a response carrying no `content` sets the fetch error, clears `isLoading` and leaves the pagination cursor where it was
- Verify fetching stops when the last page is reached
- Test that a second request for the same page is prevented while the first is awaiting (`hasPendingRequest`, not `isLoading`)
- Test virtual scroll triggers next page fetch when reaching the end
- Test virtual scroll does not fetch when not at the end of the list
- Test virtual scroll does not fetch when `hasMore` is `false`
- Verify a placeholder is added when the entity's preset value is not in the loaded options
- Verify no placeholder is added when the preset value is found in the options
- Verify no placeholder is added when the entity has no value
- Verify `toOptionValue` converts a number to a string, keeps a string and reads an unset value as `null`
- Verify a numeric entity value, given initially or set from outside the field, is read as a string and matches its
  option without placeholder, whether the option value is rendered or a number from the backend
- Verify the placeholder is removed when the real option is loaded on a subsequent page
- Assert `update:entity` emission stores the `value` string (not the full object) on selection changes
- Verify `ignoreRules` prop bypasses validation rules
- Verify validation rules are applied when `ignoreRules` is `false`
- Verify that `localValue` is updated when the entity value at `definition.name` changes
- Verify that `localValue` is **not** overwritten when only other entity attributes change
- Verify `isDisabled` is `true` when `definition.inputSettings.disable` is `true`, and also when it is truthy without being a boolean
- Verify `isDisabled` is `true` while a declared dependency is empty, and `false` when neither cause applies
- Verify an option is disabled when `optionDisabled` renders to `true`, and stays enabled for `false`, any other string or a missing property
- Verify `optionDisabled` reads the edited entity as `entity`, and that an element property of the same name wins over it
- Verify the options carry no `disable` flag when `optionDisabled` is not configured
- Verify the option holding the preset value is never disabled, a numeric one included, and that a value picked in the field does not become the preset
- Verify the loaded options are rendered again when the entity changes, without any request, and that the placeholder survives it
- Verify a template that fails to render sets the fetch error, appends nothing and leaves the page to be requested again
- Verify `disabledText` is empty without the translation and holds it otherwise

---

## **📌 Notes**

- The component assumes `definition.input === 'DynamicList'`
- Uses `FieldDynamicListSettings` type for `inputSettings`, which requires a `route` property
- The `route` property is **mandatory** in `FieldDynamicListSettings` — without it, the component displays an error
- The `route` is rendered as a Nunjucks template with the edited entity exposed as `entity`; a route without `{{` is used as-is
- Declaring every value a templated `route` interpolates is the **integrator's** responsibility: an omission silently erases the stored value — see _Declaring the interpolated values is the integrator's responsibility_
- A route change drops the selection, discards the options and refetches from page 0; anything else that cannot load **suspends**, keeping everything — see _A disabled field still carries its value_
- A slow response from a load that no longer applies is discarded, even when it targets the same URL as the load in progress
- Unmounting the component aborts the request in flight, so leaving a form while its list is loading costs nothing
- The field is rendered as non-interactive when `definition.inputSettings.disable` is **truthy**, like every other attribute field
- Options are fetched lazily and accumulated across pages
- The `entity` prop is reactive: a change to the value at `definition.name` is reflected in the field, and a change to any other attribute is not
- Validation is handled internally using `useQuasarRules` with a `unique` rule and can be configured via `inputSettings`
- Missing translations safely fall back to default values
- Intended for use via `EntityAttributeField` dispatcher, not directly in most cases
- The backend endpoint must return a Spring `Page<Map<String, String>>` response with `{ label, value }` elements
- Works in conjunction with the DLVP (Dynamic List Validation Plugin) on the backend
- Quasar's `option-label`, `option-value`, `emit-value`, and `map-options` props handle the label/value mapping natively
- A pre-filled value missing from the first page is shown as a placeholder once that page has loaded, and replaced by the real option — proper label included — when a later page brings it in

---

## **🏗️ Architecture Summary**

**EntityAttributeDynamicListField** is a **leaf component** in the attribute rendering hierarchy.

It is responsible only for:

- Resolving its route template against the edited entity, holding it back until its declared dependencies are filled in, and keeping the options **and the selection** in sync with both
- Fetching `{ label, value }` elements lazily from a backend DLVP route endpoint
- Rendering the select dropdown with labels while storing values in the entity
- Managing local UI state (pagination, loading, error)
- Emitting normalized entity updates

All higher-level concerns such as validation, schema resolution, and layout orchestration are handled upstream, ensuring a clean and maintainable architecture.
