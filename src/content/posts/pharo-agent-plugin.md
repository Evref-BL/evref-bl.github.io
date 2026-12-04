---
title: "The pharo-agent plugin: Pharo for your coding agent, in one install"
description: What an agent plugin is, and how the pharo-agent plugin brings Pharo MCP, PLexus and their guidance to your coding agent in one install.
date: 2026-11-24
updated: 2026-12-04
kind: project
tags: [pharo, agentic, pharo-agent]
authors: [gabriel-darbord]
series: agentic-pharo
part: 3
---

The first two posts of this series presented the pieces that let an AI agent work in Pharo. [Pharo MCP](/posts/pharo-mcp/) is a server inside a Pharo image, whose tools work through the Pharo IDE. [PLexus](/posts/plexus/) creates and runs as many of those images as the agent needs, and gives it all their tools through a single server.

You can set these pieces up yourself: install PLexus, declare it to your agent host, and install the Pharo guidance for agents into your project. The [pharo-agent plugin](https://github.com/Evref-BL/pharo-agent-plugin) does all of it in one install. This post explains what the plugin is, how it fits with the other pieces, and how to install it.

## What is an agent plugin?

Some agent hosts, such as Claude Code and Codex, can be extended with **plugins**. In Claude Code's [words](https://code.claude.com/docs/en/plugins), a plugin is a directory of skills, agents, hooks, MCP servers or other components. Plugins are installed from a **marketplace**: a repository that lists plugins and where to fetch each one. Once a marketplace is added, one command installs a plugin from it, and updating the marketplace brings the plugin's new releases.

The pharo-agent plugin carries two things:

- **One MCP server**: PLexus, from the plugin's own dependencies. The agent host starts it as a stdio server, and the agent gets its tools.
- **Skills**: the [guidance for agents](/posts/pharo-mcp/#guidance-for-agents) that Pharo MCP ships, and a skill to report problems with the tools.

In Claude Code, the plugin runs no code of its own: everything it does, PLexus and Pharo MCP do.

## From the agent to the image: every layer

Here is how the pieces fit together, from the agent down to the Pharo images. The plugin's box is what it installs. Everything below the agent host runs on the host's machine: PLexus as its subprocess, and Pharo MCP inside each image.

![From the agent to the image: the agent host reads the plugin's skills and talks to PLexus over stdio; PLexus talks to Pharo MCP, inside the Pharo image, over Streamable HTTP, and creates, starts, stops and deletes the image.](../../assets/posts/pharo-agent-plugin/agent-to-image.drawio.svg)

| Layer | What it does |
| --- | --- |
| **Agent host** | Calls the model, starts PLexus, and sends it the tool calls the model asks for. |
| **Skills** | Tell the agent how to carry out tasks such as loading a project, moving code between the image and its files, or reproducing a CI failure. |
| **PLexus** | Manages the images, from the templates and virtual machines it downloads, and forwards each call for an image to that image. |
| **Pharo MCP** | Runs inside each image, and answers the calls through the Pharo IDE, such as its compiler, refactorings and tests. |

Each plugin release pins one release of PLexus and one of Pharo MCP, which were tested together. The images PLexus creates hold that release of Pharo MCP, and the plugin's skills are copied from it, so the guidance always matches the tools.

## A session, step by step

Say you ask the agent to fix a failing test in your Pharo project. Here is what it may do, with nothing set up beforehand:

1. It lists the project's images, and finds none yet. PLexus's instructions, which the host reads when the session starts, and each tool's description tell it how to proceed.
2. It creates an image for the fix from a Pharo template, and starts it, in the background or with its window open, as you prefer.
3. It loads your project into the image, from your Git checkout, which the new image already has attached.
4. It runs the failing test, reads the code involved, and finds its senders.
5. It fixes the method. Pharo compiles it, and the agent runs the tests again.
6. You review the fix and commit it, in the image with Iceberg, or in your checkout once the agent has written the fix there.
7. The agent stops and deletes the image.

The agent chooses its steps on its own, each a tool call or a skill. None of them needs a port, a path to an image or a configuration change from you.

## Installing

You only need [Node.js](https://nodejs.org/) on your machine. The plugin's [README](https://github.com/Evref-BL/pharo-agent-plugin#readme) gives the versions it needs and the current instructions for each agent host.

In Claude Code 2.1.275 or later, one command adds the plugin's marketplace and installs it:

```text
/plugin install pharo-agent --marketplace Evref-BL/pharo-agent-plugin
```

Claude Code updates plugins from marketplaces other than Anthropic's only when you ask. To have it fetch each release on its own, open `/plugin`, go to **Marketplaces**, select `evref-bl` and enable auto-update: a new release then loads in your next session. The Claude desktop app keeps plugin updates off, so there, update it from a terminal with `claude plugin update pharo-agent@evref-bl`.

Installing writes nothing into your project: no configuration file, no copied guidance. The plugin is best enabled only in the projects where you work with Pharo, so that your other projects and conversations do not get its tools. For that, install it for the project, in each clone, from a shell:

```sh
claude plugin install pharo-agent --marketplace Evref-BL/pharo-agent-plugin --scope project
```

In VS Code, Copilot's agent takes the whole plugin too. In the chat, add the plugin's marketplace, then install the plugin from it:

```text
/plugin marketplace add Evref-BL/pharo-agent-plugin
/plugin install pharo-agent@evref-bl
```

Other agent hosts do not take the whole plugin, so its installer writes what they need into the project instead: the skills, and the server entry that runs PLexus. Run it in the project:

```sh
npx --yes @evref-bl/pharo-agent@latest install
```

It writes the skills in `.agents/skills` and the server in `.mcp.json`, which most hosts read. A host that reads them elsewhere takes `--host`, such as `--host codex` for Codex or `--host opencode` for OpenCode: the README lists the others, and what each host needs beyond that. Committed, these files give every clone the same setup.

## Tell us what you need

The tools change as we learn how agents use them, and your experience helps. When a tool failed, misled the agent or needed a workaround, the agent offers once to run the plugin's feedback skill. The skill has it look back over the session's tool calls, draft issues for the tools' maintainers, check that they were not already reported, and file only the ones you name.

When the tools misbehave in a Claude Code session, the plugin's `report` command builds a page of that session: each tool call with its arguments and answer, the plugin's and PLexus's versions, and what the session's images logged. The page holds your prompts, so it stays on your machine, and its **Export view** saves only what you tick as a report to attach to an issue:

```sh
npx --yes @evref-bl/pharo-agent@latest report --session latest
```

You can also open issues directly in the repositories of [the plugin](https://github.com/Evref-BL/pharo-agent-plugin/issues), [PLexus](https://github.com/Evref-BL/PLexus/issues) and [Pharo MCP](https://github.com/Evref-BL/MCP/issues).

## Learn more

- [The pharo-agent plugin on GitHub](https://github.com/Evref-BL/pharo-agent-plugin), with its README
- The first two posts of this series: [Pharo MCP](/posts/pharo-mcp/) and [PLexus](/posts/plexus/)
- [Claude Code's documentation on plugins](https://code.claude.com/docs/en/plugins)
