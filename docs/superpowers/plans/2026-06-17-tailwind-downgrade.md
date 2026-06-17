# Tailwind CSS v3.4 Downgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Downgrade the Tailwind CSS styling framework from version 4 to version 3.4 to restore rendering compatibility on Chrome 106 and older Android systems.

**Architecture:** We will replace the Tailwind v4 dependency with Tailwind v3, revert the CSS `@theme` definitions into JS configuration under `tailwind.config.cjs`, update `postcss.config.cjs` to use the standard `tailwindcss` plugin, and replace `@import 'tailwindcss';` with standard v3 directives in `index.css`.

**Tech Stack:** React 19, Vite, PostCSS 8, Autoprefixer 10, Tailwind CSS v3.4.17

---

### Task 1: Revert package dependencies

**Files:**
- Modify: `package.json`

- [ ] **Step 1: Modify package.json to update Tailwind dependencies**
  Edit [package.json](file:///Users/danielbiacan/Desktop/5DEB/package.json) to remove v4 dependencies and add standard v3 dependencies.
  Remove lines:
  ```json
      "@tailwindcss/postcss": "^4.2.4",
      "tailwindcss": "^4.2.4",
  ```
  Add line under `devDependencies`:
  ```json
      "tailwindcss": "^3.4.17",
  ```
  
- [ ] **Step 2: Run npm install**
  Run command:
  ```bash
  npm install
  ```
  Expected output: Lockfile updated and node_modules installed successfully.

- [ ] **Step 3: Commit package changes**
  Run command:
  ```bash
  git add package.json package-lock.json
  git commit -m "build: downgrade tailwindcss to v3.4.17 and remove v4 postcss plugin"
  ```
  Expected output: Successful commit.

---

### Task 2: Revert PostCSS and Tailwind Configurations

**Files:**
- Modify: `postcss.config.cjs`
- Modify: `tailwind.config.cjs`

- [ ] **Step 1: Rewrite postcss.config.cjs**
  Replace contents of [postcss.config.cjs](file:///Users/danielbiacan/Desktop/5DEB/postcss.config.cjs) with:
  ```javascript
  module.exports = {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  }
  ```

- [ ] **Step 2: Rewrite tailwind.config.cjs**
  Replace contents of [tailwind.config.cjs](file:///Users/danielbiacan/Desktop/5DEB/tailwind.config.cjs) with:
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

- [ ] **Step 3: Commit config updates**
  Run command:
  ```bash
  git add postcss.config.cjs tailwind.config.cjs
  git commit -m "config: configure tailwind v3 and revert postcss plugin to tailwindcss"
  ```
  Expected output: Successful commit.

---

### Task 3: Update CSS Stylesheet

**Files:**
- Modify: `src/index.css`

- [ ] **Step 1: Replace Tailwind imports and theme blocks**
  Edit [src/index.css](file:///Users/danielbiacan/Desktop/5DEB/src/index.css).
  Replace lines 1 to 11:
  ```css
  @import 'tailwindcss';

  @theme {
    --color-primary: #1e40af;
    --color-primary-hover: #1d4ed8;
    --color-primary-light: #eff6ff;
    --color-accent: #3b82f6;
    --color-neutral-dark: #0f172a;
    --color-neutral-muted: #475569;
    --color-border-custom: #cbd5e1;
  }
  ```
  With:
  ```css
  @tailwind base;
  @tailwind components;
  @tailwind utilities;
  ```

- [ ] **Step 2: Commit CSS changes**
  Run command:
  ```bash
  git add src/index.css
  git commit -m "style: revert css tailwind imports to v3 directives and remove v4 theme variables"
  ```
  Expected output: Successful commit.

---

### Task 4: Project Verification

**Files:**
- None (verification task)

- [ ] **Step 1: Run Lint checks**
  Run command:
  ```bash
  npm run lint
  ```
  Expected output: No ESLint errors.

- [ ] **Step 2: Run Type checking**
  Run command:
  ```bash
  npx tsc -b
  ```
  Expected output: Compilation passes without type errors.

- [ ] **Step 3: Run production build**
  Run command:
  ```bash
  npm run build
  ```
  Expected output: Production build finishes successfully with CSS/JS bundle generated.

- [ ] **Step 4: Commit verification outcome**
  Run command:
  ```bash
  git commit --allow-empty -m "chore: verify build and linting check pass post-downgrade"
  ```
  Expected output: Successful empty commit.
