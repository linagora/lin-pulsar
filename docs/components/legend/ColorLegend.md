# **ColorLegend 🎨**

The **ColorLegend** component renders a static legend: a row of items, each shown as a colored icon next to its label,
after an optional title. It explains the colors used elsewhere on the page, for example the colors of the
[StatusBadge](../badge/StatusBadge.md) values of a table, grouped by category.

The legend is information only: its items are not clickable. It lists every configured item, whatever the data
displayed on the page.

---

## **🎯 Purpose**

- Explains at a glance the colors of a page, such as the categories of the badges of a table
- Lists every item of its configuration, not only the ones matching the displayed data
- Is configured entirely from the module: its items, their labels through i18n and their colors through the design

---

## **⚙️ Props**

| Prop name     | Type       | Default | Description                                                                                                                  |
| ------------- | ---------- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `items`       | `String[]` | —       | Keys of the items, in display order; each key selects the label and the design of its item                                   |
| `instanceId`  | `String`   | —       | Instance identifier, used as UI namespace and i18n scope fallback                                                            |
| `uiNamespace` | `String`   | —       | Base UI namespace of the design of the items                                                                                 |
| `i18nScope`   | `String`   | —       | Identifier used to scope translations                                                                                        |
| `acl`         | `AclRule`  | —       | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it |
| `entity`      | `unknown`  | —       | Entity the ACL rule is evaluated with, given by the hosting zone                                                             |

An item key is used as an i18n key and as a design key, so it must not contain dots, which would split both keys into
two levels, nor be `title`, the key of the title. Each key must also appear only once in `items`, since it identifies
its item. The legend does not check them: such a key is a configuration error.

---

## **🧩 Internal Behavior**

- The title is shown only when the `title` message exists; without it, the legend shows its items alone
- Each item shows a `circle` icon, colored by the design of the item, followed by its `[ITEM].label` message
- The items follow the `items` prop when it changes
- A legend without any item renders nothing, so that it leaves no empty row on the page
- An item without a `[ITEM].label` message shows the missing key, as EntityLink does
- The attributes the hosting zone injects without being props of the legend, such as `isLoading`, are not put on its
  element

---

## **🌍 Internationalization**

All keys are resolved under `${i18nScope}.ColorLegend`, the `i18nScope` prop falling back to the `instanceId` prop.
When neither is provided, the scope is `ColorLegend` alone:

| Key            | Description                                            | Parameters |
| -------------- | ------------------------------------------------------ | ---------- |
| `title`        | Title shown before the items, optional                 | —          |
| `[ITEM].label` | Label of an item, where `[ITEM]` is its key in `items` | —          |

```json
{
  "[SCOPE]": {
    "ColorLegend": {
      "title": "Role categories:",
      "ACCOUNTS": { "label": "Accounts" },
      "GROUPS": { "label": "Groups" }
    }
  }
}
```

---

## **🎨 UI Design**

The icon of each item is a `QIcon`, whose design is resolved under `[NAMESPACE].color-legend.[ITEM]`, where
`[NAMESPACE]` is the `uiNamespace` prop, falling back to the `instanceId` prop. When neither is provided, the namespace
is `color-legend.[ITEM]` alone. A prop missing from the design of the item is taken from `default.q-icon`.

```json
{
  "[NAMESPACE]": {
    "color-legend": {
      "ACCOUNTS": {
        "q-icon": { "color": "light-blue-8", "size": "xs" }
      },
      "GROUPS": {
        "q-icon": { "color": "orange-8", "size": "xs" }
      }
    }
  }
}
```

The icon is a `circle` by default: a `name` in the design of an item replaces it, and so does a `name` in
`default.q-icon`, which then applies to every item without a `name` of its own.

To match the colors of a [StatusBadge](../badge/StatusBadge.md), give each item the `color` of the `status-badge`
values it stands for.

---

## **🧩 Usage Examples**

### Legend of the categories of the badges of a GenericTablePage

The `header.after` zone of a [GenericTablePage](../../pages/GenericTablePage.md) (see [zones](../../generic-pages.md))
sits between the search and the table,
and injects the `instanceId`, `uiNamespace` and `i18nScope` of the page, so the zone entry only lists the items:

```json
{
  "zones": [
    {
      "zone": "moduleRolesPage.header.after",
      "plugin": "LinPulsar/ColorLegend",
      "props": {
        "items": ["ACCOUNTS", "GROUPS"]
      }
    }
  ]
}
```

Each item then takes its label from `moduleRolesPage.ColorLegend.[ITEM].label` and its color from the
`moduleRolesPage.color-legend.[ITEM].q-icon` design, as in the examples above.
