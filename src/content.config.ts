import { blogCollections } from '@gabriel-darbord/astro-blog-theme/content';
import config from '../blog.config.ts';

export const collections = blogCollections(config);
