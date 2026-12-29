# Life of Shivankur

A personal creator hub built with [Hugo](https://gohugo.io/), with a dedicated founder page for **The House of DUM3 S#!T** and its first product, **DUM3 S#!T**.

## Live projects

- Creator website: https://life-of-shivankur.pages.dev
- THODS founder page: https://life-of-shivankur.pages.dev/founder/
- DUM3 S#!T PWA: https://content-desk-9t5.pages.dev

## Life of Shivankur website

The homepage collects ideas, experiments, stories and things worth sharing. The founder page introduces The House of DUM3 S#!T, its first creator tool and the person building it.

### Run locally

1. Install Hugo (extended version recommended).
2. Clone this repository.
3. Start the local server:

```sh
hugo server -D
```

4. Open http://localhost:1313.

### Build

```sh
hugo --minify
```

The generated site is written to `public/`.

## DUM3 S#!T scheduler

The scheduler is a separate installable PWA in `scheduler/`, deployed as its own Cloudflare Pages project from the same GitHub repository.

- Build command: `npm run build`
- Build output directory: `dist`
- Account and content storage: Cloudflare D1
- Themes: Obsidian, Silver and Paper
- Publishing: manual; there are no direct-posting integrations

To install on iPhone, open the PWA in Safari, tap Share, then choose **Add to Home Screen**.

## Repository structure

- `config.toml` - Hugo site configuration
- `content/` - creator site content, including the founder page
- `data/sections.toml` - homepage sections and featured links
- `themes/life-of-shivankur/` - website layouts and styles
- `scheduler/` - DUM3 S#!T PWA and its Cloudflare Pages Function API

## Deployment

Both Cloudflare Pages projects are connected to this GitHub repository. The creator site watches repository changes; the scheduler is configured to build from the `scheduler/` directory.

The project structure takes inspiration from Buffer's open-source showcase. This is an independent personal project and is not affiliated with Buffer.
