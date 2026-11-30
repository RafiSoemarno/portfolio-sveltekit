# Portfolio - SvelteKit

A personal portfolio for Rafi Soemarno — full-stack developer building with agents. Built with [SvelteKit](https://kit.svelte.dev/) and styled with [Tailwind CSS](https://tailwindcss.com/), with smooth animations, 3D graphics, and responsive layouts.

## 🚀 Tech Stack

- **Framework**: [SvelteKit](https://kit.svelte.dev/) - A full-stack JavaScript framework
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS framework
- **3D Graphics**: [Three.js](https://threejs.org/) - JavaScript 3D library for interactive visuals
- **Content**: Local JSON files in `src/lib/data/`
- **Deployment**: [Cloudflare Workers](https://workers.cloudflare.com/) static assets
- **Language**: TypeScript - For type-safe development
- **Node Version**: >=22.12

## 📦 Project Structure

```
src/
├── routes/
│   ├── +layout.svelte   # Shell, header, and section navigation
│   └── +page.svelte     # Home page
├── lib/
│   ├── components/      # Reusable UI components
│   ├── data/            # Local content (works, skills, experience, achievements, publications)
│   └── starfield/       # Three.js background
└── app.html             # HTML entry point
```

## 🛠️ Getting Started

### Prerequisites

- Node.js >= 22.12
- npm or pnpm package manager

### Installation

```bash
# Install dependencies
npm install
```

### Development

Start a development server with:

```bash
npm run dev

# or open the app in a new browser tab automatically
npm run dev -- --open
```

Navigate to `http://localhost:5173/` to view the site.

### Building

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## 📝 Available Scripts

| Command                  | Description                                        |
| ------------------------ | -------------------------------------------------- |
| `npm run dev`            | Start development server                           |
| `npm run build`          | Build for production                               |
| `npm run preview`        | Preview production build with Vite                 |
| `npm run preview:worker` | Build and preview the Worker locally with Wrangler |
| `npm run deploy`         | Build and deploy to Cloudflare Workers             |
| `npm run check`          | Type-check and lint with svelte-check              |
| `npm run check:watch`    | Watch mode for type-checking                       |
| `npm run lint`           | Run ESLint and Prettier checks                     |
| `npm run format`         | Format code with Prettier                          |

## 🚢 Deployment

The site is a static SvelteKit build served by an assets-only **Cloudflare Worker**. There is no server process and no runtime database.

The Worker configuration lives in `wrangler.jsonc`:

- `assets.directory` points at `build/`.
- `not_found_handling` is `single-page-application`, matching the adapter's `index.html` fallback.

Deploy from a machine authenticated with Wrangler:

```bash
npx wrangler login
npm run deploy
```

`npm run deploy` always rebuilds before uploading, so a stale local `build/` cannot be published.

To use a custom domain, add it under **Workers & Pages → [worker] → Settings → Domains & Routes**, or add a `routes` entry with `custom_domain: true` to `wrangler.jsonc` and redeploy.

If dynamic data is needed later, use Cloudflare D1 or R2 with a Worker script rather than reintroducing a separate database provider.

## 🎨 Features

- **Responsive Design**: Mobile-friendly layout using Tailwind CSS
- **Interactive 3D Elements**: Three.js integration for immersive visuals
- **Type Safety**: Full TypeScript support
- **Local Content**: Works, skills, experience, achievements, and publications live in versioned JSON files
- **Modern Development**: ESLint, Prettier, and Svelte Check for code quality

## 📄 License

This project is private.
