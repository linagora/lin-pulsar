# **GenericEditionPage**

The **GenericEditionPage** component provides a reusable, federated page template for editing an existing entity.

It follows the same generic and configurable approach as `GenericTablePage` and `GenericCreationPage`: the page is fully driven by the module host configuration and can be integrated into different modules without requiring a custom implementation.

---

## **Purpose**

- Provide a reusable edition page for any entity
- Load and display entity data based on the entity identifier from the route
- Render a configurable edition form based on entity attribute definitions
- Group form fields into ordered sections
- Handle entity persistence through the generic entity update mechanism
- Redirect the user back to the parent page after successful update

---

## **Configuration**

The page resolves its options from the module host configuration (`getModuleHostConfiguration(instanceId).options`), typed by `ModuleGenericEditionPageOptions`.

| Option         | Type            | Required | Description                                                                                                                                                                                                                                                  |
| -------------- | --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `formSections` | `FormSection[]` | Yes      | Sections grouping the entity attributes displayed in the edition form                                                                                                                                                                                        |
| `idKey`        | `string`        | Yes      | Entity attribute used to retrieve the identifier from the entity data                                                                                                                                                                                        |
| `parentPath`   | `string`        | Yes      | Route path used to navigate back on cancel and after saving the entity. Supports Nunjucks template interpolation with the `entity`, `params` and `query` variables (e.g. `"/groups/{{ query.groupId }}/members"`)                                            |
| `acl`          | `AclRule`       | No       | ACL rule deciding whether the loaded entity can be edited, evaluated with it. When it is refused, the user is sent back to the parent path (see [Entity Loading](#entity-loading)). The access to the page before the load is set by the `acl` of the module |

Each `FormSection` defines a group of fields rendered in the form.

| Field    | Type                                | Required | Description                                                              |
| -------- | ----------------------------------- | -------- | ------------------------------------------------------------------------ |
| `id`     | `string`                            | Yes      | Unique section identifier used for translations and UI design namespaces |
| `fields` | `LinPulsarAttributeConfiguration[]` | Yes      | Ordered list of entity attributes rendered inside the section            |

Example module configuration:

```json
{
  "instanceId": "moduleApplicationsEditionPage",
  "remoteName": "LinPulsar",
  "entity": "applications",
  "lifecycleRemote": "LinPulsar/PageLifecycle",
  "routesRemote": "LinPulsar/PageRoutes",
  "i18nRemote": "LinPulsar/EmptyI18n",
  "apiEndpoint": "applications",
  "basePath": "/applications",
  "options": {
    "layout": "LinPulsar/BaseLayout",
    "page": "LinPulsar/GenericEditionPage",
    "idKey": "id",
    "parentPath": "/applications",
    "pagePath": ":id/edit",
    "formSections": [
      {
        "id": "general",
        "fields": [
          {
            "name": "code",
            "type": "String",
            "input": "Text",
            "required": true
          },
          {
            "name": "name",
            "type": "String",
            "input": "Text",
            "required": true
          },
          {
            "name": "type",
            "type": "String",
            "input": "Text",
            "required": true
          },
          {
            "name": "description",
            "type": "String",
            "input": "Text",
            "required": true
          }
        ]
      }
    ]
  }
}
```

---

## **Entity Loading**

When the page is mounted:

1. The page enters a loading state.
2. The entity identifier is extracted from the route parameters (`route.params.id`).
3. The entity data is loaded using `getEntityById(instanceId, entityId, apiEndpointContext)`.
4. When the `acl` rule is allowed for the loaded entity, or when there is none:

   - The fields that need an initial value get it (a `TextList` attribute is written as a list of strings, an empty
     list when it is absent or `null`; a `CheckboxList` attribute likewise, its known `defaultValue` when it is absent
     or `null`).
   - The entity data populates the form fields.

5. When the `acl` rule is refused for the loaded entity:

   - The page displays the `{instanceId}.editionDenied` message (falling back to `{instanceId}.error`) instead of its
     form, so that nothing can be submitted while the navigation is pending, or when the route guard cancels it.
   - A negative notification of the same message is displayed.
   - The page is replaced with the parent route, rendered with the loaded entity: a user who cannot edit an entity can
     usually see it, and the parent page applies its own ACL (see
     [ACL](../acl.md#4-details-and-edition-pages-redirection)).

   An error thrown by the rule is not caught, so that the rule gets fixed.

6. When the API answers `404` or `403`, the entity being missing or out of the scope of the user, as in
   [GenericDetailsPage](./GenericDetailsPage.md#access-control):

   - The page displays the `{instanceId}.notFoundOrAccessDenied` message (falling back to `{instanceId}.error`)
     instead of its form, without telling whether the entity does not exist or is out of the scope of the user.
   - A negative notification of the same message is displayed.
   - The page is replaced with the landing route of the user, `resolveRedirect()` of lin-pulsar-core, unless it is
     the page itself. The parent path is not used: it can be rendered from the entity that could not be loaded.

7. When the load fails with another HTTP status:

   - A negative notification (`{instanceId}.error`) is displayed.
   - The user is redirected to the parent route.

Nothing is notified nor navigated when the page was left meanwhile, and the `acl` rule is not evaluated.

---

## **Form Rendering**

The edition form is generated from the configured `formSections`.

- Each section is rendered as a dedicated card.
- Sections are displayed in the order declared in the configuration.
- Each configured attribute is rendered using `EntityAttributeField`.
- A field whose attribute `acl` rule is refused for the entity is hidden, and a section whose fields are all refused
  is hidden too, so that it leaves no empty card. Their field components stay instantiated, so that the values of the
  hidden fields stay consistent, such as a dynamic list dropping its selection when its route changes (see
  [ACL](../acl.md#2-components-without-actions)).
- Field values are automatically synchronized with the loaded entity through `v-model:entity`.
- Form fields are pre-populated with the existing entity data.

---

## **Data Saving**

When the form is submitted:

1. The page enters a loading state.
2. The entity is saved using `updateEntity(instanceId, entityId, entity, apiEndpointContext)`.
3. On success:

   - A positive notification (`{instanceId}.success`) is displayed.
   - The user is redirected back to the parent route.

4. On failure:

   - A negative notification (`{instanceId}.error`) is displayed.
   - The user remains on the edition page.

Both success and cancel go through the same back navigation: `parentPath` is rendered as a Nunjucks
template and pushed as-is, with no identifier appended.

```text
{renderString(parentPath, { entity, params, query })}
```

`entity` is the edited entity state, `params` the parameters of the route of the edition page and
`query` its query string. Prefer `params` or `query` for the segments identifying the parent route —
they are read from the URL, so they resolve even when the entity failed to load.

---

## **Navigation Behavior**

- The header `ButtonsCard` provides a cancel action.
- Cancel navigation redirects the user to the rendered `parentPath`.
- The edition page should generally not be exposed in the main navigation menu (`addNavigationMenu` disabled).

After successful edition, the user is redirected to the same rendered `parentPath` — see [Data Saving](#data-saving).

---

## **Layout Structure**

The page is composed of:

- Header section containing:

  - Optional page title, displayed when the `{instanceId}.title` translation exists
  - `ButtonsCard` with cancel action and optional custom actions through zones

- Optional header zones for extensibility
- Configurable form sections
- Footer `ButtonsCard` containing:

  - Submit action
  - Optional custom actions through zones

- In place of all the above, when the `acl` rule is refused for the loaded entity: the `{instanceId}.editionDenied`
  message (`.generic-edition-page--edition-denied`, `data-cy="generic-edition-page_edition-denied"`)
- In place of all the above, when the API answers `404` or `403`: the `{instanceId}.notFoundOrAccessDenied` message
  (`.generic-edition-page--access-denied`, `data-cy="generic-edition-page_access-denied"`)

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
data-cy="field-container_{fieldName}"
```

---

## **Zones**

This page exposes all default generic page zones described in the main **Zones** documentation.

No additional page-specific zones are provided.

Every zone receives the edited `entity`, an empty object until the page has loaded it, the `header.actions` zone
included: the `acl` of its entries and of its components is evaluated with that empty entity in the meantime (see
[ACL](../acl.md#2-components-without-actions)).

---

## **Internationalization**

| Key                                          | Description                                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `{instanceId}.title`                         | Optional page title                                                                                                |
| `{instanceId}.success`                       | Entity edition success notification                                                                                |
| `{instanceId}.error`                         | Entity edition error notification                                                                                  |
| `{instanceId}.editionDenied`                 | Message of a refused `acl` rule, notified and displayed instead of the form, falling back to `{instanceId}.error`  |
| `{instanceId}.notFoundOrAccessDenied`        | Message of a `404` or `403` load, notified and displayed instead of the form, falling back to `{instanceId}.error` |
| `{instanceId}.ButtonsCard.cancel`            | Cancel button label                                                                                                |
| `{instanceId}.ButtonsCard.confirm`           | Submit button label                                                                                                |
| `{instanceId}.formSections.{id}.title`       | Form section title                                                                                                 |
| `{instanceId}.formSections.{id}.description` | Form section description                                                                                           |

A default `fr-FR` and `en-US` translation of `{instanceId}.editionDenied` and `{instanceId}.notFoundOrAccessDenied` is
available through the federated remote
`LinPulsar/EditionPageI18n` (implemented in `src/federation/edition-page-i18n.ts`). Setting it as the `i18nRemote` of
the module configuration, instead of `LinPulsar/EmptyI18n`, provides it under the `{{ config.instanceId }}` placeholder
key, which the module host replaces with the actual `instanceId` of the configuration. The translations of the host
always take precedence over it.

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
  "moduleApplicationEditionPage.form-section-identity": {
    "q-card": {
      "flat": true,
      "bordered": true
    }
  }
}
```

---

## **Dependencies**

- `LinPulsarZoneRenderer` (zone injection points)
- `EntityAttributeField` (dynamic entity attribute rendering)
- `ButtonsCard` (navigation and form actions)
- `getEntityById` / `updateEntity` / `getModuleHostConfiguration` from `@linagora/lin-pulsar-core`
- `useScopedI18n` (translations)
- `useUiDesign` (UI customization)
- `useNotify` (user notifications)
