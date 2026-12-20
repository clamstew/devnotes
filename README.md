# Notes.Build

Markdown build notes for developer issues — an Evernote-inspired notepad with drag-and-drop sections, local persistence, and JSON import/export.

**Demo:** [https://notes.build](https://notes.build)

## Features

- Issue tabs with reorderable sections (`Do Next`, `ToDo`, `Clean up`, …)
- Editable markdown (GFM, including clickable task checkboxes)
- Persistent browser storage (localStorage) with reset / sample restore
- Download workspace as JSON; drag-and-drop a `.json` export onto the window to restore
- Light and dark themes (preference persisted)

## Local development

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
```

## Netlify

`netlify.toml` builds with `npm run build` and publishes `dist`.
