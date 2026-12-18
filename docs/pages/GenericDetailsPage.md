# **GenericDetailsPage**

The **GenericDetailsPage** component provides a reusable, federated page template for displaying the details of a single entity.

It follows the same generic and configurable approach as `GenericTablePage`: the page is fully driven by the module host configuration and can be integrated into different modules without requiring a custom implementation.

---

## **Purpose**

- Provide a reusable details page for any entity
- Display entity attributes with `EntityDetailsCard`, grouped by configurable sections
- Load the entity automatically on page initialization
- Offer navigation back to the previous page, and optionally to the entity edit page

---

## **Configuration**

The page resolves its options from the module host configuration (`getModuleHostConfiguration(instanceId).options`), typed by `ModuleGenericDetailsPageOptions`:

| Option            | Type              | Required | Description                                                                                                                                                                                                                 |
| ----------------- | ----------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sections`        | `DetailSection[]` | Yes      | Sections grouping the displayed attributes by category, rendered in the declared order                                                                                                                                      |
| `editPath`        | `string`          | No       | Nunjucks template of the edit page path, rendered with the loaded `entity`, the route `params` and the `query` string as context; when set, an edit button is displayed                                                     |
| `reloadDetailsOn` | `string[]`        | No       | UI event keys (from the `uiEventSubject` bus) triggering a reload of the entity                                                                                                                                             |
| `enableActions`   | `boolean`         | No       | Renders the header actions bar: back button, edit button and the `header.actions` zone (default `true`)                                                                                                                     |
| `acl`             | `AclConfig`       | No       | ACL of the page: display of the loaded entity (`view`) and actions (`edit`, `actions`), see [Access control](#access-control)                                                                                               |
| `parentPath`      | `string`          | Yes      | Route path used as the back-navigation fallback when there is no browser history. Supports Nunjucks template interpolation with the `entity`, `params` and `query` variables (e.g. `"/groups/{{ query.groupId }}/members"`) |

Each `DetailSection` is defined as:

| Field                 | Type               | Required | Description                                                              |
| --------------------- | ------------------ | -------- | ------------------------------------------------------------------------ |
| `key`                 | `string`           | Yes      | Unique key used for translations and UI design namespaces                |
| `fieldOrder`          | `string[]`         | Yes      | Ordered list of entity attribute keys displayed in the section           |
| `showRemainingFields` | `boolean`          | No       | Also displays the attributes not listed in any `fieldOrder` (default no) |
| `formatters`          | `FieldFormatter[]` | No       | Formatters applied to specific section attributes before display         |

Example module configuration:

```json
{
  "instanceId": "moduleApplicationDetailsPage",
  "remoteName": "LinPulsar",
  "apiEndpoint": "applications",
  "basePath": "/applications",
  "options": {
    "layout": "LinPulsar/BaseLayout",
    "page": "LinPulsar/GenericDetailsPage",
    "pagePath": ":id",
    "parentPath": "/applications",
    "sections": [
      { "key": "identity", "fieldOrder": ["code", "name", "description"] },
      {
        "key": "audit",
        "formatters": [
          {
            "field": "insertDate",
            "formatter": "toDate",
            "formatOptions": {
              "formatKey": "application.dateFormat"
            }
          },
          {
            "field": "updateDate",
            "formatter": "toDate",
            "formatOptions": {
              "formatKey": "application.dateFormat"
            }
          }
        ],
        "fieldOrder": ["createdBy", "updatedBy", "insertDate", "updateDate"]
      }
    ]
  }
}
```

---

## **Value Formatting**

Section attributes can be formatted before display using the optional `formatters` property.
For detailed information about available formatters and configuration options, see the
[**Value Formatting Guide**](../value-formatting.md).

The `formatters` array contains `FieldFormatter` objects that specify:

- `field` — The attribute name to format
- `formatter` — The formatter name (e.g., `'toDate'`)
- `formatOptions` — Configuration options for the formatter
- `type` — Optional rendering type of the value: `text` (default), `json`, `jinja` (Jinja template, indented when JSON-shaped), `link` or `list` (items of a list as chips)
- `to` — With `"type": "link"`, Nunjucks template of the link destination, rendered with the entity (`entity`)
- `routeDependencies` — With `"type": "link"`, paths the `to` template needs; while any is empty the value is displayed as text
- `linkAcl` — With `"type": "link"`, [ACL rule](../acl.md) of the link, evaluated with the entity; when it is refused the value is displayed as text

With `"type": "json"`, the attribute value (object, array or JSON string) is kept raw and rendered as a
collapsible, highlighted JSON tree by the InformationCard. `formatter` is optional, so a field can be declared as
JSON only:

```json
"formatters": [{ "field": "metadata", "type": "json" }]
```

With `"type": "link"`, the attribute value is rendered as a link to the destination rendered from `to` (see
[InformationCard links](../components/card/InformationCard.md#links)):

```json
"formatters": [
  {
    "field": "manager",
    "type": "link",
    "to": "/accounts/{{ entity.managerId | urlencode }}",
    "routeDependencies": ["entity.managerId"]
  }
]
```

With `"type": "list"`, the items of a list value are rendered as chips, each translated with
`{instanceId}.sections.{key}.EntityDetailsCard.options.{field}.{item}` when the key exists (see
[InformationCard lists](../components/card/InformationCard.md#lists)):

```json
"formatters": [{ "field": "scopes", "type": "list" }]
```

---

## **Data Loading**

- On page mount (`onMounted`), the entity is automatically fetched with `getEntityById(instanceId, entityId, apiEndpointContext)`.
- The entity identifier comes from the `:id` route parameter.
- A link to another entity of the same module mounts the page again (see [BaseLayout](../layouts/BaseLayout.md)), which
  fetches the new entity.
- The endpoint URL is resolved from the module configuration file (`apiEndpoint`), rendered with the route of the page
  when it is templated (see [Nested Resources](../generic-pages.md#-nested-resources)).
- When the API answers `404` or `403`, or when the `view` ACL is refused for the loaded entity, the page displays and
  notifies `{instanceId}.notFoundOrAccessDenied`, then is replaced with the landing route of the user, unless it is
  that route itself (see [Access control](#access-control)).
- On another failure of the load, a negative notification (`{instanceId}.error`) is displayed and the user is navigated
  back. An error thrown by the `view` rule is not a load failure: it is not caught, so that the rule gets fixed.
- Nothing is notified nor navigated when the page was left meanwhile, and the `view` rule is not evaluated.
- When `reloadDetailsOn` is configured, the entity is reloaded every time a UI event with one of the configured keys is emitted.

---

## **Navigation Behavior**

- Detail pages should not enable the `addNavigationMenu` module option, so the module stays out of the host main navigation menu (it is disabled by default).
- The button card displays a cancel button navigating back to the previous page.
- The navigation uses the browser history when possible, and falls back to `parentPath` otherwise.
- The fallback path is produced by rendering `parentPath` as a Nunjucks template with the loaded entity (`entity`), the route parameters (`params`) and the query string (`query`) as context. A static path (e.g. `"/applications"`) works as-is; a dynamic path can reference the route parameters (e.g. `"/structures/{{ params.structureId }}/hierarchies"`), the query string (e.g. `"/groups/{{ query.groupId }}/members"`) or entity fields.
- When `editPath` is set, an edit button links to the rendered path, using the same context (e.g. `/applications/{{ entity.id }}/edit`). The link is handled by the Vue Router, so `Ctrl`, `Cmd` or middle click opens the edit page in a new tab.
- The edit button and the components of the `header.actions` zone are displayed once the entity is loaded: until then, the edit path would be rendered without the entity, and the ACL evaluated with an empty one.

> **Note:** the back navigation is also triggered when the entity fails to load, and at that point
> `entity` is still empty. A `parentPath` referencing `entity` fields therefore renders an empty
> segment on that path. `params` and `query` are read from the URL and stay available, so prefer them for the
> segments identifying the parent route when the page must degrade to a usable route on load
> failure.

---

## **Access control**

The `acl` option restricts the page once its entity is loaded (see [ACL](../acl.md)). It is either a rule applied to
all the actions, or a rule per ACL type, evaluated with the loaded entity: the actions are not displayed before it is
loaded.

| ACL type  | Controlled element                                                                                    |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `view`    | Display of the loaded entity. Only read from an explicit key, never from the array form nor `default` |
| `edit`    | Edit button, rendered with `editPath`                                                                 |
| `actions` | Components of the `header.actions` zone. The back button stays displayed                              |

```json
{
  "instanceId": "moduleAccountDetailsPage",
  "options": {
    "page": "LinPulsar/GenericDetailsPage",
    "acl": {
      "view": ["canSeeAccount"],
      "default": ["canEditAccount"]
    }
  }
}
```

An invalid `acl`, neither a rule nor an object of rules (such as `"acl": "canSeeAccount"`), refuses the loaded entity
like a refused `view` rule, as it refuses every action of the page, and logs
`[LinPulsar] Invalid ACL of the actions, a rule or an object of rules is expected`.

When the API answers `404` or `403`, or when the `view` rule or an invalid `acl` refuses the loaded entity, the page:

1. displays `{instanceId}.notFoundOrAccessDenied` (falling back to `{instanceId}.error`) instead of its content, and
   notifies it, without telling whether the entity does not exist or is out of the scope of the user, the API hiding
   the entities the user cannot see;
2. replaces itself with the landing route of the user, `resolveRedirect()` of lin-pulsar-core: the first navigation
   menu item allowed for the user, otherwise the fallback route registered by the host. When the landing route is the
   page itself, such as the account of a user without menu item, the page stays and keeps displaying the message: any
   other navigation could only lead back to it, a refused route being redirected to the landing route.

The access to the page before its entity is loaded, without entity, is set by the `acl` at the root of the module
configuration. The components of the zones carry their own `acl`, evaluated with the entity of their zone: an empty
entity until the page has loaded it, apart from the `header.actions` zone, rendered once it is loaded. Put the buttons
acting on the entity in that zone (see [ACL](../acl.md#2-components-without-actions)).

---

## **Layout Structure**

- Optional page title, displayed when the `{instanceId}.title` translation exists
- A `ButtonsCard` hosting the back button and the optional edit button
- One `EntityDetailsCard` per configured section, rendered in the declared order
- In place of all the above, when the access to the entity is denied: the `{instanceId}.notFoundOrAccessDenied`
  message (`.generic-details-page--access-denied`, `data-cy="generic-details-page_access-denied"`)

Each section card receives:

- `data-cy="details-section_{key}"`
- The i18n scope `{instanceId}.sections.{key}` (title: `...EntityDetailsCard.title`, labels: `...EntityDetailsCard.attributes.{field}`)
- The UI design namespace `{instanceId}.sections.{key}`
- The `instanceId` of the page, given to the components of its `header-actions` zone
- `isLoading` while the entity is not loaded yet, its first render included, so that the card shows loading placeholders
  and renders no `header-actions` zone with an empty entity

---

## **Zones**

This page exposes all default generic page zones described in the main **Zones** documentation, plus three additional page-specific zones:

| Zone                                                             | Location                          | Typical Use                                              |
| ---------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------- |
| `{instanceId}.side-left`                                         | Left sidebar of the details page  | Related entities, navigation menu                        |
| `{instanceId}.side-right`                                        | Right sidebar of the details page | Metadata, related information                            |
| `{instanceId}.sections.{key}.entity-details-card.header-actions` | Right of the title of a section   | Button editing the section, such as a `FormDialogButton` |

The `header-actions` zone of a section is rendered by its `EntityDetailsCard`, with the `entity`, the `instanceId`, the
UI namespace `{instanceId}.sections.{key}.entity-details-card` and the i18n scope
`{instanceId}.sections.{key}.EntityDetailsCard` (see
[EntityDetailsCard header actions zone](../components/card/EntityDetailsCard.md#zones)). It is rendered once the
entity is loaded, like `header.actions`, but the `actions` ACL of the page does not apply to it: the `acl` of each zone
entry sets who sees its component. The title section of the card is rendered when the title is translated or the zone
is rendered.

Every zone rendered by the page additionally receives the `entity`, an empty object until the page has loaded it, and the configured `parentPath` — so a plugin rendering its own back navigation does not have to duplicate the path — and the `content.before`, `content.after`, `side-left`, and `side-right` zones also receive `entityId` and `isLoading`.

`parentPath` is forwarded **as configured**, not as a resolved route: the page renders it through Nunjucks only when it navigates itself. A plugin that builds its own back navigation from this prop must therefore render it too, with the same context — the `entity` it also receives, plus the route parameters and the query string read from `useRoute()`. `EntityProfilePanel` does exactly this.

---

## **Internationalization**

| Key                                                                    | Description                                                                                                                         |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `{instanceId}.title`                                                   | Optional page title                                                                                                                 |
| `{instanceId}.error`                                                   | Entity loading error notification                                                                                                   |
| `{instanceId}.notFoundOrAccessDenied`                                  | Entity not found or access denied message, notified and displayed instead of the page content, falling back to `{instanceId}.error` |
| `{instanceId}.ButtonsCard.cancel`                                      | Back button label                                                                                                                   |
| `{instanceId}.ButtonsCard.edit`                                        | Edit button label                                                                                                                   |
| `{instanceId}.sections.{key}.EntityDetailsCard.title`                  | Section title                                                                                                                       |
| `{instanceId}.sections.{key}.EntityDetailsCard.attributes.{field}`     | Attribute label                                                                                                                     |
| `{instanceId}.sections.{key}.EntityDetailsCard.options.{field}.{item}` | Label of an item of a field with `type: 'list'`, falling back to the item                                                           |

Default `fr-FR` and `en-US` translations for the components hosted by the zones of the page are available through the
federated remote `LinPulsar/DetailsPageI18n` (implemented in `src/federation/details-page-i18n.ts`). Setting it as the
`i18nRemote` of the module configuration, instead of `LinPulsar/EmptyI18n`, provides them under the
`{{ config.instanceId }}` placeholder key, which the module host replaces with the actual `instanceId` of the
configuration. The components placed directly in a zone of the page receive this `instanceId` as `i18nScope`, so they
use these defaults, and the translations of the host always take precedence over them. The remote ships the
`{instanceId}.notFoundOrAccessDenied` message of the page, and the default labels of the
[`LifecyclePanel`](../components/panel/LifecyclePanel.md), under `{instanceId}.LifecyclePanel`, which are also available
alone through the `LinPulsar/LifecycleI18n` remote.

---

## **UI Customization**

The page uses the `lin-pulsar-core` design system through `useUiDesign()`:

- **Edit button**: `{instanceId}.buttons-card.edit-button` → applies to `q-btn`
- **Section cards**: `{instanceId}.sections.{key}.entity-details-card` namespaces (see `EntityDetailsCard`)

---

## **Dependencies**

- `LinPulsarZoneRenderer` (zone injection points)
- `EntityDetailsCard` (attribute rendering)
- `ButtonsCard` (navigation actions)
- `getEntityById` / `getModuleHostConfiguration` / `uiEventSubject` from `@linagora/lin-pulsar-core`
- `useScopedI18n` (translations)
- `useNunjucks` (Nunjucks template rendering for `parentPath` and `editPath`)
- `useUiDesign` (UI customization)
- `useNotify` (loading error notification)
