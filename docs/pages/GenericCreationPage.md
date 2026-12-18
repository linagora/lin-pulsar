# **GenericCreationPage**

The **GenericCreationPage** component provides a reusable, federated page template for creating a new entity.

It follows the same generic and configurable approach as `GenericTablePage` and `GenericDetailsPage`: the page is fully driven by the module host configuration and can be integrated into different modules without requiring a custom implementation.

---

## **Purpose**

- Provide a reusable creation page for any entity
- Render a configurable creation form based on entity attribute definitions
- Group form fields into ordered sections, extensible through zones
- Let injected plugins feed the edited entity through the UI event bus
- Handle entity persistence through the generic entity creation mechanism
- Redirect the user to the created entity details page after successful creation, or to a configurable path

---

## **Configuration**

The page resolves its options from the module host configuration (`getModuleHostConfiguration(instanceId).options`), typed by `ModuleGenericCreationPageOptions`.

| Option           | Type            | Required | Description                                                                                                                                                                                                                                      |
| ---------------- | --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `formSections`   | `FormSection[]` | Yes      | Sections grouping the entity attributes displayed in the creation form                                                                                                                                                                           |
| `idKey`          | `string`        | Yes      | Entity attribute used to retrieve the identifier of the created entity after saving                                                                                                                                                              |
| `parentPath`     | `string`        | Yes      | Route path used for the cancel redirect, and for the post-save redirect when `successPath` is not set. Supports Nunjucks template interpolation with the `entity`, `params` and `query` variables (e.g. `"/groups/{{ query.groupId }}/members"`) |
| `successPath`    | `string`        | No       | Route path the user is redirected to after a successful creation, overriding the default details page redirect. Supports the same Nunjucks interpolation as `parentPath`                                                                         |
| `updateEntityOn` | `string[]`      | No       | UI event keys (from the `uiEventSubject` bus) whose payload is merged into the edited entity                                                                                                                                                     |

Each `FormSection` defines a group of fields rendered in the form.

| Field    | Type                                | Required | Description                                                              |
| -------- | ----------------------------------- | -------- | ------------------------------------------------------------------------ |
| `id`     | `string`                            | Yes      | Unique section identifier used for translations and UI design namespaces |
| `fields` | `LinPulsarAttributeConfiguration[]` | Yes      | Ordered list of entity attributes rendered inside the section            |

Example module configuration:

```json
{
  "instanceId": "moduleApplicationCreationPage",
  "remoteName": "LinPulsar",
  "apiEndpoint": "applications",
  "basePath": "/applications",
  "options": {
    "layout": "LinPulsar/BaseLayout",
    "page": "LinPulsar/GenericCreationPage",
    "pagePath": "create",
    "parentPath": "/applications",
    "idKey": "id",
    "formSections": [
      {
        "id": "identity",
        "fields": [
          {
            "name": "code",
            "type": "string"
          },
          {
            "name": "name",
            "type": "string"
          }
        ]
      },
      {
        "id": "configuration",
        "fields": [
          {
            "name": "enabled",
            "type": "boolean"
          }
        ]
      }
    ]
  }
}
```

---

## **Form Rendering**

The creation form is generated from the configured `formSections`.

- Each section is rendered as a dedicated card.
- Sections are displayed in the order declared in the configuration.
- Each configured attribute is rendered using `EntityAttributeField`.
- A field whose attribute `acl` rule is refused for the entity is hidden, and a section whose fields are all refused
  is hidden too, so that it leaves no empty card, unless its `prepend` or `append` zone has an entry allowed for the
  entity by the `acl` of the zone entry, a component hiding itself through its own `acl` prop still counting. Their
  field components stay instantiated, so that the values of the hidden fields stay consistent (see
  [ACL](../acl.md#2-components-without-actions)).
- Field values are automatically synchronized with the current entity through `v-model:entity`.

The entity starts as an empty object holding only the initial values of the fields that need one (an empty list for a
`TextList` field, the known `defaultValue` of a `CheckboxList` field or an empty list without it), and is progressively
populated while the user fills the form.

---

## **Entity Synchronization**

Beyond the form fields, the edited entity can also be fed by the UI event bus (`uiEventSubject`), so a plugin injected in one of the page zones can contribute to the entity being created.

- The page subscribes to the bus on mount and unsubscribes on unmount.
- When `updateEntityOn` is configured, the data of every UI event whose key is listed is **merged** into the entity state.
- The merge is shallow: the emitted keys overwrite the values already typed in the form, the other ones are preserved. A partial payload is therefore enough to feed a few attributes.
- Events carrying a payload that is not a plain object (`null` and arrays included) are ignored.
- After the merge, the fields that need an initial value get it again, for example when the event sets a `TextList`
  or `CheckboxList` attribute to `null` or to a single value, written as a list of strings (the known `defaultValue` of
  a `CheckboxList` field for `null`).
- Without `updateEntityOn`, UI events are ignored and the entity is only driven by the form fields.

```json
{
  "options": {
    "updateEntityOn": ["applicationTemplateSelected"]
  }
}
```

---

## **Data Saving**

When the form is submitted:

1. The page enters a loading state.
2. The entity is saved using `saveEntity(instanceId, entity, apiEndpointContext)`.
3. On success:

- A positive notification (`{instanceId}.success`) is displayed.
- The user is redirected to `successPath` when configured, and otherwise to the created entity details page using the returned identifier.

4. On failure:

- A negative notification (`{instanceId}.error`) is displayed.
- The user remains on the creation page.

By default, the redirect path is generated by rendering `parentPath` as a Nunjucks template, then appending the identifier of the created entity:

```text
{renderString(parentPath, { entity, params, query })}/{entity[idKey]}
```

When `successPath` is configured, it replaces that path entirely: it is rendered as a Nunjucks template and used as-is, with no identifier appended.

```text
{renderString(successPath, { entity, params, query })}
```

In both cases, `entity` is the submitted entity merged with the backend response (the response takes precedence), `params` holds the parameters of the route of the creation page, and `query` holds the query string the creation page was reached with. A templated path can therefore reference the fields typed in the form, the ones generated server-side — regardless of whether the backend echoes the full entity back — and the parent identifiers carried by the URL:

```json
{
  "options": {
    "parentPath": "/groups/{{ query.groupId }}/members"
  }
}
```

Use `successPath` when the entity has no details page to land on, or when creation should chain into a follow-up step instead of ending on the entity itself:

```json
{
  "options": {
    "parentPath": "/applications",
    "successPath": "/applications/{{ entity.id }}/permissions"
  }
}
```

Cancel still returns to `/applications`, while a successful creation lands directly on the permissions step of the newly created application. To send the user back to the listing instead, set `successPath` to the same value as `parentPath`.

Both redirects are pushed to the router as a string, so a rendered path may carry a query string and a fragment — `"/applications?created={{ entity.id }}#summary"` arrives intact. The same holds for the cancel redirect.

The identifier appended at the end of the default path is read from the merged context, exactly like a `{{ entity[idKey] }}` interpolation would be. It therefore resolves whether the backend generated the identifier or the user typed it in the form, and a response without a body does not break the redirect.

---

## **Navigation Behavior**

- The footer `ButtonsCard` provides the cancel action.
- Cancel navigation redirects the user to the path produced by rendering `parentPath` as a Nunjucks template, with the current entity state (`entity`), the route parameters (`params`) and the query string (`query`) as context.
- A static path (e.g. `"/applications"`) works as-is; a dynamic path can reference the route parameters (e.g. `"/structures/{{ params.structureId }}/hierarchies"`), the query string (e.g. `"/groups/{{ query.groupId }}/members"`) or entity fields.
- Cancel can fire before the form is touched, and `entity` is empty until then. A `parentPath` interpolating `entity` therefore renders an empty segment on an immediate cancel — use `params` or `query` for anything identifying the parent route.
- The creation page should generally not be exposed in the main navigation menu (`addNavigationMenu` disabled).

After successful creation, the user is redirected to the details page of the newly created entity, unless `successPath` is configured — see [Data Saving](#data-saving).

---

## **Layout Structure**

The page is composed of:

- Optional page title, displayed when the `{instanceId}.title` translation exists
- Header `ButtonsCard` containing:

  - Only the custom actions injected through the `header.actions` zone (its own cancel and confirm buttons are disabled)

- Configurable form sections, each one wrapping its fields between the `prepend` and `append` zones
- Footer `ButtonsCard` containing:

  - Cancel and submit actions
  - Optional custom actions through zones

Each form section card receives:

- `data-cy="form-section-card_{id}"`
- UI design namespace:

```text
{instanceId}.form-section-{id}
```

- Translation scope:

```text
{instanceId}.formSections.{id}
```

Each field container receives:

```text
data-cy="field-container_{id}"
```

---

## **Zones**

This page exposes all default generic page zones described in the main **Zones** documentation, plus two additional page-specific zones rendered for **each** configured form section:

| Zone                                             | Location                                        | Typical Use                                                 |
| ------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------------------- |
| `{instanceId}.content.form-section-{id}.prepend` | Inside the section card, before the first field | Section introduction, template picker, custom leading field |
| `{instanceId}.content.form-section-{id}.append`  | Inside the section card, after the last field   | Extra custom fields, contextual help, computed summary      |

Both zones receive the current `entity`, so an injected plugin can react to the values being typed and, combined with `updateEntityOn`, emit a payload merged back into the entity.

Since these zones are rendered inside the field container (`row q-col-gutter-md`), injected components should carry their own grid classes (for example `col-12 col-sm-6 col-md-4`) to align with the generated fields.

---

## **Internationalization**

| Key                                          | Description                          |
| -------------------------------------------- | ------------------------------------ |
| `{instanceId}.title`                         | Optional page title                  |
| `{instanceId}.success`                       | Entity creation success notification |
| `{instanceId}.error`                         | Entity creation error notification   |
| `{instanceId}.ButtonsCard.cancel`            | Cancel button label                  |
| `{instanceId}.ButtonsCard.confirm`           | Submit button label                  |
| `{instanceId}.formSections.{id}.title`       | Form section title                   |
| `{instanceId}.formSections.{id}.description` | Form section description             |

Field-specific translations (labels, hints, validation messages, placeholders) are handled by `EntityAttributeField`.

---

## **UI Customization**

The page uses the `lin-pulsar-core` design system through `useUiDesign()`.

### Form Sections

Each section card can be customized through:

```text
{instanceId}.form-section-{id}
```

Applied to:

```text
q-card
```

The section header (title and description) and the section holding the fields are customized with nested keys:

| Namespace                                       | Type             | Description                         |
| ----------------------------------------------- | ---------------- | ----------------------------------- |
| `{instanceId}.form-section-{id}.header-section` | `q-card-section` | Section header (title, description) |
| `{instanceId}.form-section-{id}.fields-section` | `q-card-section` | Section holding the fields          |

Example:

```json
{
  "moduleApplicationCreationPage.form-section-identity": {
    "q-card": {
      "flat": true,
      "bordered": true
    }
  }
}
```

The same namespace is also passed to the fields of the section and to its `prepend` and `append` zones, so an injected plugin is customized under the same key as the fields surrounding it.

---

## **Dependencies**

- `LinPulsarZoneRenderer` (zone injection points)
- `EntityAttributeField` (dynamic entity attribute rendering)
- `ButtonsCard` (navigation and form actions)
- `saveEntity` / `getModuleHostConfiguration` / `uiEventSubject` from `@linagora/lin-pulsar-core`
- `useScopedI18n` (translations)
- `useNunjucks` (Nunjucks template rendering for `parentPath` and `successPath`)
- `useUiDesign` (UI customization)
