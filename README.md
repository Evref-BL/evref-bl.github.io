# evref-bl.github.io

The Evref-BL website, at <https://evref-bl.github.io>: guides, experiments, projects and news from the Evref-BL organization.

To write a post, read [How to write a post](src/content/posts/writing-a-post.md).

```sh
npm install
npm run dev      # http://localhost:4321, drafts included
npm run check    # type-checks the components and the posts' frontmatter
npm run build    # the site and its search index, in dist/
npm run preview  # serves dist/, where search works
```

A pull request builds the site. A push to `main` publishes it to GitHub Pages.

## Layout

The pages, styles and Markdown plugins come from the theme [astro-blog-theme](https://github.com/Gabriel-Darbord/astro-blog-theme), which other blogs share; `package.json` names its version, a tag of its repository. This repository holds the content and the settings:

- `blog.config.ts`: the site's name, logo, links and kinds of post.
- `src/content/posts/`: the posts, one Markdown or MDX file each; their images in `src/assets/posts/`.
- `src/content/authors.yaml`, `src/content/series.yaml`: the authors and series that posts name. `src/content/references.bib`: what posts cite.
- `public/`: the favicon and the logo.

A change to how the site looks or works belongs in the theme.

## For agents

Every post is also served as Markdown at its path plus `.md`, `/llms.txt` lists them, and `/llms-full.txt` holds them all.
