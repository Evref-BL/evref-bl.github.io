import { defineBlogConfig } from '@gabriel-darbord/astro-blog-theme';

export default defineBlogConfig({
	title: 'Evref-BL',
	description: 'Guides, experiments and projects from the Evref-BL project.',
	tagline: 'Guides, experiments and projects from the Evref-BL project. Our code is on <a href="https://github.com/Evref-BL">GitHub</a>.',
	lang: 'en',
	palette: 'catppuccin',
	logo: { src: '/logo.svg', hidesTitleOnPhones: true },
	kinds: {
		guide: { label: 'Guide', plural: 'Guides', path: 'guides', intro: 'How to do something with our tools, step by step. Guides are kept up to date.', colour: 'green' },
		experiment: { label: 'Experiment', plural: 'Experiments', path: 'experiments', intro: 'What we tried, how we measured it, and what we found.', colour: 'mauve' },
		project: { label: 'Project', plural: 'Projects', path: 'projects', intro: 'What one of our projects does, why it exists and where it is going.', colour: 'blue' },
		news: { label: 'News', plural: 'News', path: 'news', intro: 'Releases, talks, papers and other announcements.', colour: 'peach' },
	},
	links: [{ label: 'GitHub', href: 'https://github.com/Evref-BL', icon: 'github' }],
	repository: { url: 'https://github.com/Evref-BL/evref-bl.github.io', editPath: '/edit/main/', host: 'GitHub' },
});
