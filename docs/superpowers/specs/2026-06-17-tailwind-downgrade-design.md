# Design Spec: Downgrading to Tailwind CSS v3.4 for Legacy Browser Support

## Goals & Context
The current application uses Tailwind CSS v4.2.4, which relies on modern CSS variables (`@property` rule) and `color-mix()` functions. These features require Chrome 111+ or newer browser engines. Since the application must run on older Android devices running Chrome 106, the UI styling breaks.

We are downgrading the CSS framework to **Tailwind CSS v3.4** to restore backward compatibility down to older browsers (Chrome 106, Android 6+), while maintaining the exact styling and layout of all existing components.

## Proposed Changes

### 1. Dependencies Setup
We will update dependencies in `package.json` to revert styling tooling:
- Uninstall `@tailwindcss/postcss` and `tailwindcss` (v4).
- Install `tailwindcss@3.4.17` and keep `autoprefixer` and `postcss` in `devDependencies`.

### 2. Configuration Setup
We will map Tailwind v4 theme settings into Tailwind v3 configuration files.

#### PostCSS Configuration (`postcss.config.cjs`)
Revert the PostCSS configuration to use the standard v3 `tailwindcss` plugin:
```javascript
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

#### Tailwind Configuration (`tailwind.config.cjs`)
Inject custom styling colors previously defined under `@theme` into the theme extension:
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1e40af',
        'primary-hover': '#1d4ed8',
        'primary-light': '#eff6ff',
        accent: '#3b82f6',
        'neutral-dark': '#0f172a',
        'neutral-muted': '#475569',
        'border-custom': '#cbd5e1',
      },
    },
  },
  plugins: [],
}
```

### 3. Stylesheet Configuration (`src/index.css`)
Update the global stylesheet to import Tailwind v3 layers:
- Remove `@import 'tailwindcss';` and `@theme { ... }`.
- Insert Tailwind v3 directives:
  ```css
  @tailwind base;
  @tailwind components;
  @tailwind utilities;
  ```
- Retain all other custom CSS selectors, scrollbar overrides, and `@media print` rules.

## Verification Plan

### Automated Checks
- Verify type check passes: `npx tsc -b`
- Verify project builds successfully: `npm run build`
- Verify lint rules pass: `npm run lint`

### Manual Verification
- Start development server: `npm run dev`
- Inspect that all dashboard layouts, text styling, and custom theme colors (`primary`, `primary-light`) are rendered correctly.
