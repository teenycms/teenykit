# TeenyKit

**Zero-dependency, featherweight Vanilla JS & CSS UI kit (`7.40 KB` minified + gzipped) — built for [TeenyCMS](https://github.com/teenycms), static sites, and blogs.**

Drop in one CSS file and one JS file to get **13 accessible interactive components** with zero bundler, zero framework, and zero build step.


---

## Core Principles

- **Zero-JS for Users**: Activate every component declaratively using `data-teeny-*` HTML attributes.
- **Accessible (a11y) by Default**: Automatic `aria-*` wiring, focus trapping, scroll locking, and full keyboard navigation.
- **Event Delegation**: Listeners are bound to `document`, so dynamically injected HTML works without re-initialization.
- **Low-Specificity CSS**: Uses `:where()` selectors so your TeenyCMS theme or custom stylesheet overrides defaults cleanly without `!important`.

## How to Use TeenyKit

### Option 1: Via CDN (jsDelivr — Recommended)

Add these two lines inside the `<head>` of your HTML file or TeenyCMS layout:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/teenycms/TeenyKit@1.1.0/dist/teenykit.min.css">
<script src="https://cdn.jsdelivr.net/gh/teenycms/TeenyKit@1.1.0/dist/teenykit.min.js" defer></script>
```

### Option 2: Self-Host

Download `dist/teenykit.min.css` and `dist/teenykit.min.js` from this repository, place them in your project's assets folder, and link them locally:

```html
<link rel="stylesheet" href="/assets/teenykit.min.css">
<script src="/assets/teenykit.min.js" defer></script>
```

### Start Building with `data-teeny-*` Attributes

No JavaScript initialization is required. Add `data-teeny-*` attributes directly to your HTML elements:

```html
<!-- Accessible Modal -->
<button data-teeny-open="hello-modal">Open Modal</button>

<div id="hello-modal" data-teeny-modal hidden>
  <div data-teeny-modal-content>
    <h2>Hello from TeenyKit</h2>
    <p>Press Escape or click Close to dismiss.</p>
    <button data-teeny-close>Close</button>
  </div>
</div>

<!-- Toast Notification -->
<button data-teeny-toast="Saved successfully!" data-teeny-type="success">
  Show Toast
</button>
```

Open `demo/index.html` directly in any browser (`file://`) to explore all 13 components.

## Components & `data-teeny-*` Attributes

| Component | Attribute | Description |
| --- | --- | --- |
| **Modal** | `data-teeny-open="id"`, `data-teeny-modal`, `data-teeny-modal-content`, `data-teeny-close` | Focus-trapped dialog with scroll lock and `Esc` close |
| **Tabs** | `data-teeny-tabs` (`="hash"`), `data-teeny-tablist`, `data-teeny-tab="name"`, `data-teeny-panel="name"` | Roving tabindex tabs with optional URL hash sync |
| **Toast** | `data-teeny-toast="Msg"`, `data-teeny-type="success\|error\|info"`, `data-teeny-duration="3500"` | Stackable `aria-live` notifications (pauses on hover/focus) |
| **Lightbox** | `data-teeny-lightbox="gallery"`, `data-caption` | Fullscreen gallery viewer with next-image preloading |
| **Accordion** | `data-teeny-accordion`, `data-teeny-single`, `data-teeny-accordion-trigger`, `data-teeny-accordion-panel` | Collapsible FAQ/disclosure with optional single-open mode |
| **Clipboard** | `data-teeny-copy="text"`, `data-teeny-copy-target="#id"`, `data-teeny-copied="Copied!"` | One-click copy with fallback for `file://` |
| **Drawer** | `data-teeny-drawer-open="id"`, `data-teeny-drawer="left\|right"`, `data-teeny-drawer-panel`, `data-teeny-drawer-close` | Slide-over panel for mobile navs & sidebars |
| **Dropdown** | `data-teeny-dropdown`, `data-teeny-dropdown-trigger`, `data-teeny-dropdown-menu` | Accessible action menu (`data-teeny-align="right"` optional) |
| **Tooltip** | `data-teeny-tooltip="Text"`, `data-teeny-pos="top\|bottom"` | Pure-CSS hover & keyboard-focus tooltip |
| **Alert** | `data-teeny-alert`, `data-teeny-dismiss`, `data-teeny-persist="key"` | Dismissible banner with optional `localStorage` memory |
| **Quick Filter** | `data-teeny-filter="#list"`, `data-teeny-filter-item`, `data-teeny-shortcut="k"` | Live client-side list/card filtering (`Ctrl/Cmd+K` focus) |
| **Reading Progress** | `data-teeny-progress` | Fixed top scroll-progress bar for long articles |
| **Back-to-Top** | `data-teeny-top` | Smooth scroll-to-top button revealed after scrolling |
| **Char Counter** | `data-teeny-count="#out"` | Live character counter for `<input>` and `<textarea>` |

### JavaScript API

```js
window.TeenyKit.toast('Saved successfully!', { type: 'success', duration: 3000 });
window.TeenyKit.openModal('subscribe-modal');
window.TeenyKit.closeModal();
window.TeenyKit.openDrawer('mobile-nav');
window.TeenyKit.closeDrawer();
window.TeenyKit.init(containerElement);
```

## License

Apache-2.0
