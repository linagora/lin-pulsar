# **FormDialogButton 📝**

The **FormDialogButton** component provides a reusable action button opening the shared `FormDialog`
to collect user input, then sending it through a configurable `POST` or `PUT` HTTP request.

The request URL and body are resolved from Nunjucks templates, so the whole action is driven by
configuration: no dedicated component is needed to expose a custom entity action backed by a form.

---

## **🎯 Purpose**

- Displays an action button opening the shared `FormDialog` with configurable fields
- Validates the configured fields before submitting the request
- Sends the collected input through a configurable `POST` or `PUT` request
- Resolves the request URL and body from Nunjucks templates rendered with the entity, its parent
  and the form values
- Optionally pre-fills the form with the entity values
- Emits an event with the API response after a successful request
- Can notify a hosting page after a submit through `emitOnSubmit`, so it can react (e.g. reload its
  own entity)

---

## **⚙️ Props**

| Prop name            | Type                                | Default  | Description                                                                                                                                                                                      |
| -------------------- | ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `url`                | `String`                            | —        | Request URL, defined as a Nunjucks template                                                                                                                                                      |
| `method`             | `'POST' \| 'PUT'`                   | `'POST'` | HTTP method used to send the request                                                                                                                                                             |
| `body`               | `Record<string, unknown>`           | `{}`     | JSON payload sent as the request body. Every nested string property is a Nunjucks template. Ignored when `multipart` is enabled                                                                  |
| `extraBodyTypes`     | `LinPulsarValueTypes`               | —        | Types of the body values that are not form fields, by the path the template reads (e.g. `{ "entity.parentId": "Long" }`). See [Typed values](#typed-values). Ignored when `multipart` is enabled |
| `multipart`          | `Boolean`                           | `false`  | Sends the submitted form data as a `multipart/form-data` body, one part per non-empty form field, instead of the JSON `body` — required to upload a file selected through a `File` field         |
| `formFields`         | `LinPulsarAttributeConfiguration[]` | —        | Form fields rendered in the form dialog (see `FormDialog`)                                                                                                                                       |
| `entity`             | `Record<string, unknown> \| null`   | —        | Entity associated with the current context, provided to the Nunjucks context. Injected by the hosting zone                                                                                       |
| `parent`             | `Record<string, unknown> \| null`   | —        | Parent of the entity (e.g. the application owning a role), provided to the Nunjucks context                                                                                                      |
| `fillFormWithEntity` | `Boolean`                           | `false`  | Pre-fills the form fields with the matching entity properties when the dialog opens                                                                                                              |
| `disable`            | `Boolean`                           | `false`  | Disables the button, preventing the dialog from opening                                                                                                                                          |
| `instanceId`         | `String`                            | —        | Instance identifier passed to the form dialog fields (e.g. API validation rules)                                                                                                                 |
| `emitOnSubmit`       | `String`                            | —        | When set, emits an event with this key on `uiEventSubject` after a successful submit, with the response body as data                                                                             |
| `uiNamespace`        | `String`                            | —        | Base UI namespace used for design system customization                                                                                                                                           |
| `i18nScope`          | `String`                            | —        | Identifier used to scope translations                                                                                                                                                            |
| `acl`                | `AclRule`                           | —        | ACL rule deciding whether the component is displayed, evaluated with `entity` (see [ACL](../../acl.md)). No rule displays it                                                                     |

### Templating

The `url` and every nested string property of `body` are Nunjucks templates, rendered when the form
is submitted with a context containing `entity` (the configured entity merged with the submitted
form values) and `parent`. Form values take precedence over entity properties with the same name,
so templates can read both the current context and the user input through the same variable:

```typescript
{
  url: '/applications/{{ entity.id }}/export',
  body: {
    name: '{{ entity.name }}', // filled by the "name" form field
    applicationId: '{{ entity.id }}',
  },
}
```

A property reduced to a single lookup, such as `tags: '{{ entity.tags }}'`, sends the value it reads as is, an array or
an object included, rather than its text: this is how a field holding a list, such as a grouped dynamic list, is sent.

#### Typed values

Apart from the arrays and objects read by a single lookup (see above), a template renders to a string:
`'{{ entity.parentId }}'` sends `"12"`, even when `parentId` is the number `12`. A body value made of a single
`{{ entity.<field> }}` lookup of a form field, whatever its key, is therefore converted to the `type` of that field:

| Field `type`                 | Sent value                                      |
| ---------------------------- | ----------------------------------------------- |
| `Integer`, `Long`            | a whole number (`"12"` → `12`)                  |
| `Float`, `Double`            | a number (`"12.5"` → `12.5`)                    |
| `Boolean`                    | a boolean (`"true"` → `true`)                   |
| `String`, any other, no type | the rendered string (`"01000"` stays `"01000"`) |

The type names are the backend ones, matched case-insensitively. For a converted type, an empty value is sent as
`null`, and a value that is not of the type (`"12.5"` for an `Integer`, `"yes"` for a `Boolean`) is sent as the
rendered string, for the API to reject it. An `Integer` or a `Long` that JavaScript cannot represent exactly (beyond
`9007199254740991`) is sent as the rendered string too, so that it is never rounded: a large `Long` identifier may
therefore be sent as a string. Any other template stays a string: a lookup of a value that is neither a form field nor
typed in `extraBodyTypes` (see below), an expression, a filter (`'{{ entity.parentId | default("") }}'`) or a template
mixing text. An array or an object read by a single lookup is sent as it is, its items never converted: a multiple
`DynamicList` typed `Long` whose options are strings sends `["12", "13"]`. Type an identifier as `Integer`, `Long` or
`String`, never as `Float` or `Double`, which may round a large value.

```json
{
  "body": { "parentId": "{{ entity.parentId }}" },
  "formFields": [{ "name": "parentId", "type": "Long", "input": "DynamicList" }]
}
```

sends `{ "parentId": 12 }`, or `{ "parentId": null }` when no parent is selected.

A value that is not a form field, such as an identifier read from the entity, is typed through `extraBodyTypes`, by
the path the template reads. These types are converted the same way, and take precedence over the type of a form field
read at the same path:

```json
{
  "body": { "name": "{{ entity.name }}", "parentId": "{{ entity.parentId }}" },
  "formFields": [{ "name": "name", "type": "String", "input": "Text" }],
  "extraBodyTypes": { "entity.parentId": "Long" }
}
```

Neither the form field types nor `extraBodyTypes` apply when `multipart` is enabled: like `body`, they are ignored,
and each part is sent as its form value.

> **Note:** this conversion applies to `FormDialogButton`, and so to the edition of `EntityProfilePanel`
> (`extraUpdateBodyTypes`), to the bodies of `GenericEditableTableCard` (`extraUpdateBodyTypes`) and to the `body` of
> `ConfirmDialogButton` (`bodyTypes`).

When the button targets an entity owned by another one (e.g. a role of an application), the owner is
provided through the `parent` prop and stays untouched by the form values:

```typescript
{
  url: '/applications/{{ parent.id }}/roles/{{ entity.id }}',
  method: 'PUT',
  body: {
    name: '{{ entity.name }}', // filled by the "name" form field
  },
}
```

The component works when `entity` is `null`: templates are then rendered with the form values only.

> **Note:** the context has exactly two root keys, `entity` and `parent`. There is **no `form` key** — the submitted
> values are read through `entity`, which they overwrite. A `{{ form.name }}` template does not fail: Nunjucks renders
> an unknown variable as an empty string, so the request silently sends `""` for that property and wipes the attribute
> server-side.

---

## **📤 Events**

| Event       | Payload   | Description                                                                   |
| ----------- | --------- | ----------------------------------------------------------------------------- |
| `submitted` | `unknown` | Emitted with the response body returned by the API after a successful request |

---

## **🧩 Internal Behavior**

- The button opens the shared `FormDialog` with the configured `formFields`; the entity properties
  are available as named parameters in the dialog title and content translations
- When `fillFormWithEntity` is enabled, the form is pre-filled with the entity values: fields whose
  name matches an entity property are initialized with the entity value, which is useful for `PUT`
  edition use cases
- On submit, the `url` and `body` templates are rendered with a context containing `entity` merged
  with the form values and `parent`, and the request is sent with the configured method
- When `multipart` is enabled, the `body` template is ignored: the form values are sent as a
  `multipart/form-data` body, one part per non-empty field, named after the field — a `File` field
  named `file` is therefore received as the `file` part
- On success: positive notification, `submitted` event with the API response, the `emitOnSubmit` key
  (if any) published on `uiEventSubject` with the response body, dialog closes
- On failure: negative notification, the dialog stays open for correction, nothing is emitted

---

## **🌍 Internationalization**

All keys are resolved under `${i18nScope}.FormDialogButton`, the `i18nScope` prop falling back to
the `instanceId` prop. When neither is provided, the scope is `FormDialogButton` alone:

| Key                  | Description                                                          |
| -------------------- | -------------------------------------------------------------------- |
| `title`              | Label of the button                                                  |
| `FormDialog.title`   | Title of the form dialog (entity properties interpolable)            |
| `FormDialog.content` | Optional content of the form dialog (entity properties interpolable) |
| `FormDialog.*`       | Scope given to the `FormDialog` (buttons, field labels)              |
| `submitSuccess`      | Notification shown after a successful request                        |
| `submitError`        | Notification shown when the request fails                            |

---

## **🎨 UI Design**

Design keys are resolved under `${uiNamespace}.form-dialog-button`:

| Namespace                                       | Type       | Description                                         |
| ----------------------------------------------- | ---------- | --------------------------------------------------- |
| `${uiNamespace}.form-dialog-button`             | `q-btn`    | Action button (e.g. custom `icon`, `color`)         |
| `${uiNamespace}.form-dialog-button.form-dialog` | `q-dialog` | Form dialog opened by the button (see `FormDialog`) |

---

## **🧩 Usage Examples**

### Through a zone configuration

The button is declared in the `zones` property of the module host configuration (see
[Generic Pages](../../generic-pages.md)). The hosting zone injects the page `entity`, along with
`instanceId`, `uiNamespace` and `i18nScope`:

```json
{
  "zone": "moduleApplicationDetailsPage.buttons-card.append",
  "plugin": "LinPulsar/FormDialogButton",
  "props": {
    "url": "/applications/{{ entity.id }}/export",
    "method": "POST",
    "body": {
      "name": "{{ entity.name }}",
      "description": "{{ entity.description }}",
      "applicationId": "{{ entity.id }}"
    },
    "formFields": [
      {
        "name": "name",
        "type": "String",
        "input": "Text",
        "required": true,
        "inputSettings": {}
      },
      {
        "name": "description",
        "type": "String",
        "input": "TextArea",
        "required": false,
        "inputSettings": {}
      }
    ]
  }
}
```

### Direct usage

```vue
<FormDialogButton :entity="application" url="/applications/{{ entity.id }}/export" method="POST" :body="body" :form-fields="formFields" ui-namespace="applications.details" i18n-scope="applications.details" instance-id="applications" @submitted="onExportCreated" />
```

---

## **✅ Advantages**

- **Standardized:** One consistent flow for form-backed entity actions
- **Composable:** Built on top of the shared `FormDialog`
- **Configurable:** URL, method, body and form fields are driven by configuration
- **Zone-ready:** Designed to be rendered through a zone with the page entity injected
