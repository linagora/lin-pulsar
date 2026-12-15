# **GenericTablePage**

The **GenericTablePage** component provides a reusable, federated page template for displaying and managing tabular data.

It is designed to work with Module Federation-based modules and relies on a host-provided configuration to dynamically render:

- table structure
- data loading
- navigation behavior
- optional action panel
- optional, URL-synced filter panel

---

## **Purpose**

- Provide a standard table-based page layout across modules
- Abstract pagination, data fetching, and routing logic
- Integrate seamlessly with Module Federation configuration
- Support optional actions via a configurable action card
- Support optional filtering via a configurable smart filter, synced with the URL
- Enable consistent navigation to entity creation and detail pages
- Ensure full compatibility with Quasar QTable ecosystem

---

## **Configuration**

The component is driven by `ModuleGenericTablePageOptions`:

```ts
interface ModuleGenericTablePageOptions {
  idKey: string;
  columns: GenericTableColumn[];
  defaultSort?: GenericTableDefaultSort;
  enableActions: boolean;
  enableSeeButton?: boolean;
  creationPagePath?: string;
  keepQueryParams?: string[];
  filters?: LinPulsarFilter[];
  reloadTableOn?: string[];
  acl?: AclConfig;
}

interface GenericTableDefaultSort {
  sortBy: string;
  descending?: boolean; // defaults to false (ascending)
}
```

### **Options**

| Option             | Type                      | Description                                                                                                                                                                      |
| ------------------ | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `idKey`            | `string`                  | Key used to identify each row and build detail routes                                                                                                                            |
| `columns`          | `GenericTableColumn[]`    | Table column definitions (extends Quasar QTableColumn with formatting options)                                                                                                   |
| `defaultSort`      | `GenericTableDefaultSort` | Optional. Initial sort of the table, kept until the user sorts a column. Without it, no `sort` parameter is sent (see [Sorting](#sorting))                                       |
| `enableActions`    | `boolean`                 | Enables or disables the actions card above the table                                                                                                                             |
| `enableSeeButton`  | `boolean`                 | Optional. Shows the per-row "see" button unless explicitly set to `false`                                                                                                        |
| `creationPagePath` | `string`                  | Optional. Route path used for the "create" button navigation, which is not rendered without it. Supports Nunjucks template interpolation with the `params` and `query` variables |
| `keepQueryParams`  | `string[]`                | Optional. URL query parameter keys to preserve as-is when the active filters are synced to the URL                                                                               |
| `filters`          | `LinPulsarFilter[]`       | Optional. Filter definitions rendered by `LinPulsarSmartFilter`. Omitted or empty disables the smart filter                                                                      |
| `reloadTableOn`    | `string[]`                | Optional. UI event keys (from the `uiEventSubject` bus) triggering a reload of the table data (see [Data Loading](#data-loading))                                                |
| `acl`              | `AclConfig`               | Optional. ACL of the actions of the page (see [Access control](#access-control))                                                                                                 |

---

## **Access control**

The `acl` option restricts the actions of the page (see [ACL](../acl.md)). It is either a rule applied to all the
actions, or a rule per ACL type:

| ACL type | Controlled element                                                  | Evaluated with |
| -------- | ------------------------------------------------------------------- | -------------- |
| `create` | Create button, rendered with `enableActions` and `creationPagePath` | no entity      |
| `see`    | See button of each row, unless `enableSeeButton` is `false`         | the row        |

```json
{
  "instanceId": "moduleGroupsPage",
  "acl": ["canAccessGroupTab"],
  "options": {
    "page": "LinPulsar/GenericTablePage",
    "acl": { "create": ["canCreateGroup"] }
  }
}
```

- The access to the page itself, and to its navigation menu item, is set by the `acl` at the root of the module
  configuration, checked by the route guard of lin-pulsar-core.
- The row actions of the `row-actions` zone are restricted by the `acl` of their zone entries, evaluated with the row.

---

## **Column Formatting**

See [Value Formatting](../value-formatting.md) for details on supported formatters and configuration.

### **Example Configuration**

```ts
{
  columns: [
    {
      name: 'id',
      label: 'generic.table.columns.id',
      field: 'id',
    },
    {
      name: 'createdAt',
      label: 'generic.table.columns.createdAt',
      field: 'createdAt',
      formatter: 'toDate',
      formatOptions: { formatKey: 'application.dateTimeFormat' },
    },
    {
      name: 'updatedAt',
      label: 'generic.table.columns.updatedAt',
      field: 'updatedAt',
      formatter: 'toDate',
      formatOptions: { formatKey: 'application.dateFormat' },
    },
  ];
}
```

#### **Example i18n Configuration**

```json
{
  "application": {
    "dateTimeFormat": "DD/MM/YYYY HH:mm:ss",
    "dateFormat": "DD/MM/YYYY"
  }
}
```

---

## **Layout Structure**

The page is composed of four main sections:

### **1. Header (optional)**

Displayed only if a translation key `title` exists.

- Title is resolved via scoped i18n (`instanceId`)
- Rendered as a page header

---

### **2. Actions Section (optional)**

Rendered only when `enableActions = true`.

Includes:

- `ButtonsCard` (local `LinPulsar` component, directly imported)
- Extension zone for additional buttons, rendered via `LinPulsarZoneRenderer` (Module Federation)
- A default **Create button**, rendered when `creationPagePath` is set and hidden when the `create` ACL is refused

#### **Create button behavior**

- Navigates to `creationPagePath`, rendered as a Nunjucks template with the route parameters (`params`) and the query
  string (`query`) as context (e.g. `"/structures/{{ params.structureId }}/hierarchies/new"`)
- Fully configurable via Module Federation options
- Styled via design system (`buttons-card.create-button`)

---

### **3. Filter Section (optional)**

Rendered only when `options.filters` is a non-empty array.

Includes:

- `LinPulsarSmartFilter` (federated component)
- Active filters are initialized from the URL query params on mount
- Filter changes reset pagination to page 1, sync the URL, and reload the table data

See [LinPulsarSmartFilter](../components/smart-filter/LinPulsarSmartFilter.md) for the filtering UI itself.

---

### **4. Table Section**

Renders a table component:

- `GenericEntityTable` (local `LinPulsar` component, directly imported)
- Supports pagination
- Supports dynamic column labels (i18n scoped)
- Uses `idKey` to identify rows

#### **Row rendering**

Each row includes:

- dynamic cells based on column definition
- a **See button** for navigation to detail page, hidden when the optional `enableSeeButton` option is explicitly set to `false`, or when the `see` ACL is refused for the row

---

## **Navigation Behavior**

Both buttons are links handled by the Vue Router: a click navigates in the single-page application, while `Ctrl`, `Cmd` or middle click opens the page in a new tab and the browser context menu actions keep working.

### **Create Navigation**

The create button links to the rendered path:

```vue
<q-btn :to="renderString(creationPagePath, { params, query })" />
```

---

### **Detail Navigation**

The "See" button of each row links to the detail page of its item:

```vue
<q-btn :to="`${parentPath}/${row[idKey]}`" />
```

- `idKey` is used to extract the row identifier
- Navigation is relative to the parent route, whose parameters are filled with those of the current
  route: on `/structures/7/hierarchies`, a table mounted on the `basePath`
  `/structures/:structureId/hierarchies` links to `/structures/7/hierarchies/42` (see
  [Nested Resources](../generic-pages.md#-nested-resources))
- The parameters of the parent route must be plain `:name` segments: a custom regexp, an optional or a repeatable
  parameter breaks the link

---

## **Data Loading**

Data is fetched using:

- `getEntities(instanceId, filters, pagination, apiEndpointContext)`
- pagination mapping utilities

### **Flow**

1. Component mounts
2. `loadData()` is called
3. API request is executed
4. Table state is updated
5. Pagination is synchronized
6. Errors trigger a notification

### **Reload on UI event**

When `reloadTableOn` is configured, the page subscribes to `uiEventSubject` on mount and calls `loadData()`
again every time an event with one of the configured keys is emitted, keeping the current pagination and
active filters. This lets a zone-injected action (e.g. a [`FormDialogButton`](../components/button/FormDialogButton.md)
with `emitOnSubmit`, or a `GenericSortableListCard` with `emitOnSave` or
`emitOnCreate`) refresh the table after it succeeds.
The subscription is released when the page unmounts.

---

## **Pagination**

The component supports full server-side pagination:

- Quasar pagination format (`QuasarPagination`)
- Converted internally using `usePagination`
- Updated on every request event

---

## **Sorting**

Columns marked as `sortable: true` can be sorted by clicking their header.

Each click cycles through: **No sort → Ascending → Descending → No sort** with the column's default `sortOrder`
(`'ad'`), and **No sort → Descending → Ascending → No sort** with `sortOrder: 'da'`.

The sort is sent to the backend as a single `sort=<column>,<asc|desc>` query parameter, where `<column>` is the `name`
of the sorted column. When no column is sorted, no `sort` parameter is sent and the backend applies its own default
order.

### **Default sort**

`defaultSort` sorts the table from its first request, and shows the sorted column as such in the table header. It is
kept by the following requests (page change, filters, `reloadTableOn`) until the user sorts a column:

```json
"defaultSort": {
  "sortBy": "updateDate",
  "descending": true
}
```

- `sortBy` is sent as is as the sort column. The table header only shows it as sorted when it matches the `name` of a
  column marked as `sortable: true`.
- `descending` is optional and defaults to `false` (ascending).
- Once the user sorts a column, the selected sort replaces the default sort.
- When a click clears the sort, no `sort` parameter is sent: the default sort is only applied again when the page is
  displayed again.
- A click on the column of the default sort continues its cycle from the default direction, following the
  `sortOrder` of the column: with the default `'ad'` (ascending → descending → no sort), the first click clears a
  `"descending": true` default sort; with `'da'` (descending → ascending → no sort), it switches it to ascending.

---

## **Filtering**

Rendered only when `options.filters` is provided and non-empty.

- Filter definitions (`options.filters`) are passed as the catalog to `LinPulsarSmartFilter`
- Active filters are initialized on mount from the URL via `getFiltersFromUrl` (from `useLinPulsarFilterUrl`), matched against the configured filter definitions
- On `update:filters`:
  1. The active filters are updated
  2. Pagination is reset to page 1
  3. The URL is updated via `setFiltersInUrl`, preserving any keys listed in `keepQueryParams`
  4. `loadData()` is called, sending the active filters as a query filter (built by `toQueryFilter`) to `getEntities`

Each active filter is serialized to a query param using `filter.toString()`, keyed by `filter.name`. Several active filters on the same field, as a URL or a favorite can hold, are all sent instead of only the last one: those of type `list` or `tree` are joined with `|` into a single query param, read as an OR, and those of type `text`, `number` or `date` are sent as the same query param repeated (`age=gt_18&age=lt_65`), read as an AND. See `useLinPulsarFilterUrl` in `@linagora/lin-pulsar-core` for the exact URL format, and [LinPulsarSmartFilter](../components/smart-filter/LinPulsarSmartFilter.md) for the filtering UI and supported filter types.

---

## **Zones**

This page exposes all default generic page zones described in the main **Zones** documentation, plus two
page-specific zones:

| Zone                          | Props                                                               | Description                                                                                                            |
| ----------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `{instanceId}.row-actions`    | `entity`, `row`, `rowKey`, `instanceId`, `uiNamespace`, `i18nScope` | Before the per-row See button                                                                                          |
| `{instanceId}.columns.{name}` | `entity`, `instanceId`, `uiNamespace`, `i18nScope`                  | Replaces the cell content of the column `{name}` (see [GenericEntityTable](../components/table/GenericEntityTable.md)) |

`entity` and `row` both carry the row data — `entity` is provided for consistency with other zones injecting
components that expect an `entity` prop (e.g. `GenericEditableTableCard`).

The `header.actions` zone is rendered inside the actions card, before the create button, and therefore receives a
`uiNamespace` scoped to `.buttons-card` and an `i18nScope` scoped to `.ButtonsCard`.

The actions column (`table_actions`) is rendered when a row has an action to display. When the see button is displayed
on every row, `enableSeeButton` not being `false` and no rule of `acl` applying to `see` (see
[Access control](#access-control)), the column is always rendered, even before the first load and without row, so that
the header of the table does not change. Otherwise, it is rendered only when a loaded row has an action to display: an
entry of the `row-actions` zone allowed by its `acl` for the row, or the see button of the row. When the rule of a row
action reads the row, the column therefore follows the rows of the current page, and it is not rendered before the
first load nor without row. A component hiding itself through its own `props.acl` still counts as an action: put its
rule on its zone entry (see [ACL](../acl.md)).

The page renders the column zones itself, with the same behavior as the
[`GenericEntityTable`](../components/table/GenericEntityTable.md) column zones: the zone replaces
the cell content of the column, `entity` carries the row, and a `multiItem` column renders the zone
once per item of the array resolved from `itemPath`. In the zones of a `multiItem` column, `entity`
carries the item instead of the row.

### **Example: per-row update button with table reload**

The `row-actions` zone receives the row through its `entity` prop, so a
[`FormDialogButton`](../components/button/FormDialogButton.md) declared there can update it in place with
`fillFormWithEntity` and a `PUT` request addressed by `entity.id`. Pairing its `emitOnSubmit` with a matching
`reloadTableOn` key makes the table reload once the update succeeds:

```json
{
  "instanceId": "moduleApplicationTablePage",
  "remoteName": "LinPulsar",
  "apiEndpoint": "applications",
  "basePath": "/applications",
  "zones": [
    {
      "zone": "moduleApplicationTablePage.row-actions",
      "plugin": "LinPulsar/FormDialogButton",
      "props": {
        "url": "/applications/{{ entity.id }}",
        "method": "PUT",
        "fillFormWithEntity": true,
        "formFields": [
          {
            "name": "name",
            "type": "String",
            "input": "Text",
            "required": true,
            "inputSettings": {}
          }
        ],
        "emitOnSubmit": "applications:updated"
      }
    }
  ],
  "options": {
    "layout": "LinPulsar/BaseLayout",
    "page": "LinPulsar/GenericTablePage",
    "pagePath": "",
    "idKey": "id",
    "enableActions": true,
    "creationPagePath": "/applications/new",
    "reloadTableOn": ["applications:updated"],
    "columns": [
      { "label": "columns.name", "name": "name", "field": "name" },
      { "label": "columns.actions", "name": "table_actions", "field": "" }
    ]
  }
}
```

---

## **Internationalization**

- Scoped by `instanceId`
- Column labels are translated dynamically
- Default keys:
  - `title`
  - `seeButton`
  - `error`
  - `ButtonsCard.create`
  - `DeleteFavoriteDialog.title` — title of the delete-favorite confirmation dialog
  - `DeleteFavoriteDialog.content` — body of the delete-favorite confirmation dialog (`{label}` placeholder available)
  - `OverrideFavoriteDialog.title` — title of the override-favorite confirmation dialog
  - `OverrideFavoriteDialog.content` — body of the override-favorite confirmation dialog (`{label}` placeholder available)
  - `CreateFavoriteDialog.title` — title of the create-favorite form dialog
  - `CreateFavoriteDialog.content` — body of the create-favorite form dialog
  - `CreateFavoriteDialog.duplicateName` — error notification when the name is already used by another favorite, the form dialog stays open (`{name}` placeholder available)
  - `CreateFavoriteDialog.fields.favoriteName.label` — label of the name field of the create-favorite form dialog
  - `CreateFavoriteDialog.fields.favoriteName.validation.required` — error shown by the form when the name is empty
  - `CreateFavoriteDialog.fields.favoriteName.validation.pattern` — error shown by the form when the name is blank (whitespace only)
  - `RenameFavoriteDialog.title` — title of the rename-favorite form dialog
  - `RenameFavoriteDialog.content` — body of the rename-favorite form dialog
  - `RenameFavoriteDialog.duplicateName` — error notification when the name is already used by another favorite, the form dialog stays open (`{name}` placeholder available)
  - `RenameFavoriteDialog.fields.favoriteName.label` — label of the name field of the rename-favorite form dialog
  - `RenameFavoriteDialog.fields.favoriteName.validation.required` — error shown by the form when the name is empty
  - `RenameFavoriteDialog.fields.favoriteName.validation.pattern` — error shown by the form when the name is blank (whitespace only)
  - `RemoveFavoriteNotifyMessage` — notification message displayed when a favorite filter set is successfully deleted
  - `CreateFavoriteNotifyMessage` — notification message displayed when a new favorite filter set is successfully created
  - `RenameFavoriteNotifyMessage` — notification message displayed when a favorite filter set is successfully renamed (its saved filters are kept)
  - `OverrideFavoriteNotifyMessage` — notification message displayed when an existing favorite filter set is successfully updated with new filters

---

## **UI Customization**

Uses the `lin-pulsar-core` design system via:

- `useUiDesign()`
- Namespaced UI keys:
  - `{instanceId}.see-button`
  - `{instanceId}.buttons-card.create-button`

---

## **Events**

This component does not emit events directly.

Instead, it relies on:

- router navigation
- external data injection via Module Federation

---

## **Dependencies**

- `GenericEntityTable` (local `LinPulsar` component)
- `ButtonsCard` (local `LinPulsar` component, optional)
- `LinPulsarZoneRenderer` from `@linagora/lin-pulsar-core` (renders the zones)
- `LinPulsar/LinPulsarSmartFilter` (optional)
- `uiEventSubject` from `@linagora/lin-pulsar-core` (used when `reloadTableOn` is configured)
- `useNunjucks` from `@linagora/lin-pulsar-core` (renders `creationPagePath`)
- `@linagora/lin-pulsar-core`
- Quasar Framework

---

## **Summary**

The **GenericTablePage** is a fully generic, federated CRUD-like table page that:

- abstracts data loading and pagination
- standardizes navigation patterns
- supports optional action zones
- supports optional, URL-synced filtering via `LinPulsarSmartFilter`
- integrates tightly with Module Federation architecture
