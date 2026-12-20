# create-josiah-templates

Interactive CLI installer for **josiahdev1** full-stack starter templates. It fetches a live `templates.json` manifest from GitHub so new starters, descriptions, and availability updates roll out automatically without republishing the npm package.

## Quick Start

```bash
npx create-josiah-templates@latest my-client-app
```

Or run without a folder argument and enter it interactively:

```bash
npx create-josiah-templates@latest
```

## Available Templates

| Template         | Stack                                                  | Status                  |
| :--------------- | :----------------------------------------------------- | :---------------------- |
| **Next.js**      | Next.js + Tailwind CSS + shadcn/ui + Supabase          | Available (Recommended) |
| **Laravel PHP**  | Laravel + React / Inertia + Tailwind CSS               | Coming soon             |
| **Laravel Rust** | Laravel Rust (Axum/Tokio) + Inertia / React / Tailwind | Coming soon             |
| **Laravel Go**   | Laravel Go (net/http) + Inertia / React / Tailwind     | Coming soon             |
| **Rust + Tauri** | Rust + Tauri + Vite & React Desktop App                | Coming soon             |
| **Vanilla PHP**  | Lightweight PHP Starter                                | Coming soon             |

## Features

- **Dynamic Manifest Sync**: Pulls `templates.json` live from GitHub (`main`) on every run, with a bundled local fallback when offline.
- **Zero-History Cloning**: Uses `giget` to download clean starter templates without copying upstream `.git` history.
- **Auto Post-Install Setup**: Ensures a `tickets/` directory exists, initializes a fresh Git repository on the `dev` branch, and optionally runs the template's install command (`npm install` / `composer install`).
- **Live Stack Detection**: Reads the downloaded project's `package.json`, `composer.json`, or `Cargo.toml` to display the actual framework version.

## Adding or Updating Templates (No npm Publish Needed)

Because the CLI reads `templates.json` from this repository at runtime:

1. Create your new public starter template repository on GitHub.
2. Add or edit its entry in `templates.json` (set `"available": true`).
3. Push to the `main` branch.

Users running `npx create-josiah-templates@latest` will see the updated list automatically once GitHub's raw CDN refreshes (typically within a few minutes).

> **Note:** Keep both this repository and all starter template repositories **public** so unauthenticated fetching and cloning work for everyone.

## Local Development

```bash
git clone https://github.com/josiahdev1/create-josiah-templates.git
cd create-josiah-templates
npm install

# Test locally
node index.js test-app
```

Only run `npm version patch && npm publish` when modifying `index.js`, changing dependencies, or updating the bundled offline fallback.

## License

MIT License — see [LICENSE](./LICENSE) for details.
