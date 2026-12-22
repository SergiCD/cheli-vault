# Cheli Vault

My personal component library: every component I have built or adapted, with a
live preview, adjustable settings, its props and code ready to copy. Also the
fonts and resources I keep coming back to, so they are not lost in bookmarks.

Built with React, TypeScript, Vite, TanStack Router and Tailwind CSS.

## Use a component

Every component installs on its own in any React project, with the
[shadcn](https://ui.shadcn.com) installer. Tailwind is not needed.

```bash
npx shadcn@latest add https://cheli-vault.vercel.app/r/voice-input.json
```

It lands in `components/cheli-vault/<slug>` with its styles and an
`example.tsx` with sample data. The colours, with dark mode, are a separate
item: install `/r/tokens.json` once and import `tokens.css` in your entry file.
The sample pictures load from the site, so pass your own.

## Run it

```bash
npm install
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how work flows and how the project
is laid out, and [STYLE.md](STYLE.md) for how components should look and move.
