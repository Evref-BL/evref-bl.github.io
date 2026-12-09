// @ts-check
import blog from '@gabriel-darbord/astro-blog-theme';
import { defineConfig } from 'astro/config';
import config from './blog.config.ts';

export default defineConfig({
	site: 'https://evref-bl.github.io',
	integrations: [blog(config)],
});
