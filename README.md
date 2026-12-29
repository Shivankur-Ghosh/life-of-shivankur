# Life of Shivankur

A personal creator hub built with [Hugo](https://gohugo.io/), adapted from the structure of Buffer's open-source showcase.

The site is organised around a simple idea: make the work, interests and experiments behind **Life of Shivankur** easy to explore.

## Run locally

1. Install Hugo (extended version recommended).
2. Clone this repository.
3. Start the local server:

```sh
hugo server -D
```

4. Open http://localhost:1313.

## Add a project or topic

Edit `data/sections.toml`. Each section has a title, intro and list of entries. Entries can link to a post, project, video, podcast or external resource.

## Build

```sh
hugo --minify
```

The generated site is written to `public/`.

## Deploy

The production site is deployed through Cloudflare Pages from the `main` branch.

- Build command: `hugo --minify`
- Build output directory: `public`
- Hugo version: `0.147.7`
- Production URL: https://life-of-shivankur.pages.dev
- Build watch paths: all repository files

New commits to `main` trigger production deployments. Other branches can generate preview deployments.

## Structure

- `config.toml` - site configuration and creator links
- `content/` - Hugo content
- `data/sections.toml` - homepage sections and featured links
- `themes/life-of-shivankur/` - layouts and styles
- `static/` - assets served as-is

## Credits

The project structure takes inspiration from Buffer's open-source showcase. This is an independent personal project and is not affiliated with Buffer.
