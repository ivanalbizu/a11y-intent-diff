# Textos de intención para Figma (fase 3)

Transcripción de [la ficha de la fase 1](phase1-annotation-sheet.md) a la sintaxis de `plan.md`. Cada bloque va en una capa de texto, en la página `A11y intent`. La capa va **fuera** del frame, en el mismo nivel, y se llama `<nombre exacto del frame> | A11y intent`.

Lo que no está en la ficha no aparece; si un campo de la ficha no estuviera decidido, valdría `sin datos`. El nombre accesible del botón de cerrar del Dialog es «sin datos» y no tiene clave (decisión 3 de `plan.md`).

## Button → capa `Button | A11y intent`

```
[component]
name.from: content
name.iconOnly: aria-label
states: disabled, pressed, loading
keys.activate: Enter, Space

[instance sds-primitives-buttons--story-button]

[instance sds-primitives-buttons--story-button-icon-only]
```

## Input field → capa `Input field | A11y intent`

```
[component]
label.visible: yes
name.from: label
name.notFrom: placeholder
description.linked: yes
description.announced: yes
error: aria-invalid, linked-message
required: attribute, visible-text

[instance sds-primitives-inputs--story-input-field]
type: email
autocomplete: email
```

## Dialog → capa `Dialog | A11y intent`

Los encabezados y el orden de foco salen de Include (`include: yes`).

```
[component]
name.from: title
type: modal
focus.initial: self
focus.trap: yes
dismiss: Escape, outside-click, buttons
dismiss.visibleButton: yes
focus.return: trigger
description.linked: yes
heading.level: per-instance

[instance sds-primitives-dialog--story-dialog]
include: yes
name: Refund

[instance sds-primitives-dialog--story-dialog-controlled]

[instance sds-primitives-dialog--story-dialog-body-bleed]
```

## Tabs → capa `Tabs | A11y intent`

```
[component]
name.required: yes
keys.move: Arrows, Home, End
keys.wrap: yes
activation.default: automatic
activation.configurable: yes
panel.focus: if-no-interactive

[instance sds-primitives-tabs--story-tabs]
name: Estados
items: Default, Danger, Positive, Warning, Neutral
selected: Default
```
