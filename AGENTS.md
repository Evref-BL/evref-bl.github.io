# Agent guidance

Read `README.md` first.

- The pages, layouts and styles are the theme's (`node_modules/@gabriel-darbord/astro-blog-theme`, read its `AGENTS.md`): change them in the theme's repository, not here.
- A post's frontmatter is checked by the theme's schema; run `npm run check` after writing one.
- Astro's compiler drops the space between text and an element on the next line: keep `text <a>link</a>` on one line, or write `{' '}`.
- Run the dev server in the background with `astro dev --background`, and manage it with `astro dev stop`, `astro dev status` and `astro dev logs`.
