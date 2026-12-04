---
title: "PLexus: as many Pharo images as your agent needs"
description: Why one Pharo image is not enough for an AI agent, and how PLexus creates, starts, stops and deletes images with Pharo MCP inside, and gives the agent all their tools through a single server.
date: 2026-11-24
updated: 2026-12-04
kind: project
tags: [pharo, agentic, plexus]
authors: [gabriel-darbord]
series: agentic-pharo
part: 2
---

The [first post](/posts/pharo-mcp/) of this series presented Pharo MCP, a server that runs inside a Pharo image and lets an AI agent work in it: search the code, change it through Pharo's compiler and refactorings, run the tests. Each image runs its own server, which the agent host connects to on a port.

That covers one agent working in one image. [PLexus](https://github.com/Evref-BL/PLexus) gives an agent as many images as it needs, and lets it create and remove them on its own. This post explains why that matters and how PLexus works.

## Why one image is not enough

An image is one shared world. Everything in it, every class, every method and every open window, is shared by whoever works in it. Agents working on different projects can share an image, but two agents that change the same code get in each other's way: one compiles a method while the other runs the tests that it breaks. And an agent that changes what the others run on, such as Pharo's kernel, SUnit or Pharo MCP itself, can break every agent in the image.

An agent may need several images:

- **Subagents.** Some agent hosts, such as Claude Code, can split a task between subagents that run in parallel. Each subagent that changes code needs an image of its own.
- **Separate subjects.** A bug fix and a feature can each get an image of their own, as they each get a branch of their own.
- **Experiments.** An agent can try a risky change in a fresh image, and delete it afterwards. Your own image stays as it was.
- **Different setups.** Tasks can need different images: a Moose image, another Pharo version, a project with a native library loaded.

Pharo MCP already allows several images at once, since each image runs its own server on its own port:

```mermaid
flowchart LR
  accTitle: One server per image, each on its own port
  agent(["Agent"]) -- ":4001" --> a["Image 1"]
  agent -- ":4002" --> b["Image 2"]
  agent -- ":4003" --> c["Image 3"]
  classDef purple fill:#e1d5e7,stroke:#9673a6,color:#000
  classDef green fill:#d5e8d4,stroke:#82b366,color:#000
  class agent purple
  class a,b,c green
```

But each of those images has to be set up by hand: create it, load Pharo MCP, pick a free port, start the server, declare the port to the agent host, and undo all of it at the end of the task. For images that only live as long as a task, that is a lot of work, and the agent cannot do any of it itself.

## What PLexus does

PLexus has two jobs.

**It manages images.** It lists the templates an image can be made from, and creates, starts, stops, deletes and lists images, so an agent can take an image through its whole life on its own:

![The life of an image: image_create makes a running image, or a stopped one with start: false; image_stop and image_start move it between running and stopped; image_delete removes a stopped image, or a running one with stop: true; image_stop deletes a disposable image.](../../assets/posts/plexus/image-life.drawio.svg)

An image made only for a check, which will hold no work to keep, is created disposable: its first stop deletes it.

**It forwards tool calls.** PLexus is itself an MCP server, the only one the agent host needs to know. Its tool list holds its own tools for managing images, followed by the tools that each running image lists. Each image's tool gets one more argument, `image`, which names the image the call is for. PLexus finds where that image's server listens and passes the call on:

```mermaid
flowchart LR
  accTitle: PLexus forwards each call to its image
  agent(["Agent host"]) -- "a tool call<br/>for image moose" --> plexus["PLexus"]
  plexus -- ":4001" --> a["moose"]
  plexus -- ":4002" --> b["pharo14-dev"]
  plexus -- ":4003" --> c["pharo13-regex"]
  classDef purple fill:#e1d5e7,stroke:#9673a6,color:#000
  classDef orange fill:#ffe6cc,stroke:#d79b00,color:#000
  classDef green fill:#d5e8d4,stroke:#82b366,color:#000
  class agent purple
  class plexus orange
  class a,b,c green
```

The agent names images, never ports: only PLexus knows where each image's server listens. When only one image runs, it may even leave the name out.

## From the agent to the image

Here is how the pieces fit together, from the agent down to the images:

![From the agent to the image: the agent host talks to PLexus over stdio; PLexus talks to Pharo MCP, inside the Pharo image, over Streamable HTTP, and creates, starts, stops and deletes the image.](../../assets/posts/plexus/agent-to-image.drawio.svg)

- The **agent host** launches PLexus as a subprocess, and exchanges MCP messages with it through its standard input and output (stdio).
- **PLexus** decides what to do: manage an image itself, or forward a call to one.
- **Pharo MCP**, inside each running image, answers the calls PLexus forwards to it, over Streamable HTTP.

## How PLexus works

Each tool is a short exchange between the agent host, PLexus and the image. Here are the four that take an image through its life.

### Creating an image: the base is a cache

Images are made from the templates that [Pharo Launcher](https://pharo-project.github.io/pharo-launcher/) offers, the official Pharo versions, Moose and others. PLexus reads the catalog Pharo Launcher publishes and downloads what it lists, without Pharo Launcher installed.

Loading Pharo MCP into an image takes minutes. So the first create from a template builds a **base**: the template with the Pharo MCP release that PLexus pins, loaded and saved. Every later create from that template copies the base, in seconds:

```mermaid
sequenceDiagram
  accTitle: Creating an image, and the base that makes it fast
  participant host-purple as Agent host
  participant plexus-orange as PLexus
  participant catalog as Catalog
  participant bases as Base cache
  participant image-green as Image dev
  host-purple->>plexus-orange: image_create dev
  plexus-orange->>catalog: find the template
  opt first create from this template
    plexus-orange->>catalog: download the template,<br/>and its VM if new
    plexus-orange->>bases: build the base:<br/>load Pharo MCP, save
    Note over plexus-orange,bases: minutes
  end
  plexus-orange->>image-green: copy the base
  Note over bases,image-green: seconds
  plexus-orange->>image-green: start it, as below
  opt the project is a Git checkout
    plexus-orange->>image-green: attach the checkout
  end
  plexus-orange-->>host-purple: dev runs
```

When the project is a Git checkout, the new image has it attached, so the code the agent exports from the image lands in the project's files.

A new release of PLexus that pins another Pharo MCP release builds new bases, and the bases no create has used for a while are removed. From the command line or the library, an image can instead be built by a script of your own, for example to load Pharo MCP from your own checkout.

An image can also be a copy of another one: an image of yours from Pharo Launcher, with your project already loaded, or one of the project's images, to try a risky change on a copy of your work. PLexus only reads the image it copies, as it was last saved, so the copy can be made while that image runs.

### Starting an image

The image's server takes a port the system finds free, so images never compete for one, and writes it in the image's directory:

```mermaid
sequenceDiagram
  accTitle: Starting an image
  participant host-purple as Agent host
  participant plexus-orange as PLexus
  participant image-green as Image dev
  host-purple->>plexus-orange: image_start dev
  plexus-orange->>image-green: launch its VM
  Note over image-green: starts Pharo MCP<br/>on a free port, and<br/>writes the port in<br/>its directory
  plexus-orange->>image-green: is the server answering?
  image-green-->>plexus-orange: yes
  plexus-orange-->>host-purple: dev runs
  plexus-orange-)host-purple: tools changed
  host-purple->>plexus-orange: tools/list
  plexus-orange->>image-green: tools/list
  image-green-->>plexus-orange: its tools
  plexus-orange-->>host-purple: PLexus's tools,<br/>then dev's
```

PLexus says that its tools changed with `notifications/tools/list_changed`, the notification the [protocol defines](https://modelcontextprotocol.io/specification/2026-07-28/server/tools#list-changed-notification) for that. A host that handles it lists the tools again, so the image's tools appear during the session. Stopping and deleting an image send it too, and its tools go away. An image also tells PLexus when its own tools change, as loading a project with tools of its own does, and PLexus passes that on to the host.

### Calling an image's tool

PLexus remembers nothing that can change behind its back. An image is a directory, and a running image is a process: at each call, PLexus asks the system whether the image's VM still runs, rather than trust a record it kept. So if you stop an image yourself, or if it crashes, the next call sees it.

```mermaid
sequenceDiagram
  accTitle: A call to an image's tool
  participant host-purple as Agent host
  participant plexus-orange as PLexus
  participant system as System
  participant image-green as Image dev
  host-purple->>plexus-orange: method_compile,<br/>image dev
  Note over plexus-orange: reads dev's port<br/>and VM from<br/>its directory
  plexus-orange->>system: does that VM<br/>still run?
  system-->>plexus-orange: yes
  plexus-orange->>image-green: method_compile
  image-green-->>plexus-orange: the result
  plexus-orange-->>host-purple: the result, as it is
```

PLexus passes on each image's tools and answers as they are, without knowing them. It tells each image which agent host it serves, so the image lists the tools it would list for that host directly. An image with an older or newer Pharo MCP, or with your own project's tools, is served all the same, and a tool that Pharo MCP adds or changes needs no change in PLexus.

### Stopping an image

Stopping does not save, unless asked: a stopped image starts again as it was last saved. To stop an image, PLexus calls two of its tools itself:

```mermaid
sequenceDiagram
  accTitle: Stopping an image
  participant host-purple as Agent host
  participant plexus-orange as PLexus
  participant image-green as Image dev
  host-purple->>plexus-orange: image_stop dev
  opt save
    plexus-orange->>image-green: save
    image-green-->>plexus-orange: saved
  end
  plexus-orange->>image-green: evaluate: quit
  Note over image-green: quits, or is<br/>killed if it does<br/>not in time
  plexus-orange-->>host-purple: dev is stopped
  plexus-orange-)host-purple: tools changed
```

### Each project sees its own images

Here, a project is the directory you start the agent host in, usually the checkout of the repository you work on. That directory gives the **scope** of the project's images: its name and a hash of its path, such as `shop.3fa9c1d2`. Two projects can each have an image called `dev`: they are different images, and neither project sees the other's, even when their directories have the same name.

Most hosts give that directory to PLexus when they start it. PLexus asks a host that does not: for the directories it gives as MCP roots, or else for the agent to name the directory in its first call.

```mermaid
flowchart LR
  accTitle: Each project sees the images of its scope
  shop(["~/work/shop"]) --> shopImages
  blog(["~/work/blog"]) --> blogImages
  subgraph shopImages["scope shop.3fa9c1d2"]
    sdev["dev"]
    sfix["fix-cart"]
  end
  subgraph blogImages["scope blog.8e41b07a"]
    bdev["dev"]
  end
  classDef green fill:#d5e8d4,stroke:#82b366,color:#000
  class sdev,sfix,bdev green
```

## Three ways to use it

PLexus is a [Node.js](https://nodejs.org/) package, [`@evref-bl/plexus`](https://www.npmjs.com/package/@evref-bl/plexus), which you can use in three ways:

- **As an MCP server for an agent host**, with `plexus mcp`. The host starts it and passes the project's directory, or the environment variable that holds it with `--project-env`. Given neither, PLexus asks the host, as above:

  ```json
  { "mcpServers": { "plexus": { "command": "plexus", "args": ["mcp", "--project", "/path/to/MyProject"] } } }
  ```

  Each agent host has its own configuration format; this one is Claude Code's.
- **As a command line**, with `plexus image create`, `start`, `stop`, `logs` and the others, whose results are JSON, for your own scripts.
- **As a library**, in a Node.js program of your own.

You only need Node.js installed: PLexus downloads the templates and the virtual machines itself. The [README](https://github.com/Evref-BL/PLexus#readme) gives the versions, and the [commands page](https://github.com/Evref-BL/PLexus/blob/main/docs/commands.md) every command and what each one answers.

Whatever your agent host, you do not need to set PLexus up yourself: the next post presents [the pharo-agent plugin](/posts/pharo-agent-plugin/), which sets PLexus up along with everything else in one step.

## Learn more

- [PLexus on GitHub](https://github.com/Evref-BL/PLexus), with its README and documentation
- [Pharo Launcher](https://pharo-project.github.io/pharo-launcher/), whose templates PLexus offers
- The first post of this series: [Pharo MCP](/posts/pharo-mcp/)
