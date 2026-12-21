# OS Visualizer

An interactive operating systems course built with React, TypeScript and SVG. Follow a process through a Round Robin CPU schedule, trace a byte through a page table, or see where an operating system stops a denied file request.

![Round Robin scheduling with four processes in the ready queue, an idle CPU and a timeline](docs/round-robin.png)

## Try three experiments

| Open after starting the app | What to watch |
| --- | --- |
| [Round Robin scheduling](http://localhost:5173/os/tutorials/lesson/II.12?step=2) | Replay P1’s first turn. Each block represents one tick. Why do three blocks return to the queue? |
| [Memory paging](http://localhost:5173/os/tutorials/lesson/IV.04?step=4) | Advance one step. The same logical byte moves from physical address 7620 to 3524. Which part of the address stayed fixed? |
| [File permissions](http://localhost:5173/os/tutorials/lesson/I.01?step=4) | Deny read access, then restore it. Find the point where the OS allows the request to reach storage. |

## Run locally

Use Node.js 24 LTS and pnpm 11.9.0.

```sh
git clone https://github.com/YashwanthDevelops/os-visualizer.git
cd os-visualizer
pnpm install --frozen-lockfile
pnpm dev
```

Open [the course](http://localhost:5173/os). Use the arrow keys to change steps and Ctrl+K to search. Notes, bookmarks and progress stay in the browser. Temporary mode is available for shared computers.

## What works today

Four lesson previews use a shared SVG animation engine. The fourth is [keyboard input](http://localhost:5173/os/tutorials/lesson/S01?step=2). The engine keeps object identity across steps, fits the camera to the scene, draws connections as objects arrive and respects reduced motion.

The five-unit catalog contains 76 lessons and 546 steps. Most lessons still use reading views. The 15 practicals, 15 playgrounds and 68 exercises have outlines or prompts. Editable scheduling, evaluated challenges and isolated Linux execution are planned. The Reference section has space for quick reference, study materials and previous papers. Private course files are excluded.

<details>
<summary>See the paging example</summary>

![Page 2 maps to frame 7 with the same byte offset](docs/paging.png)

</details>

## Development

- [Scene engine](packages/scene/engine.ts) handles projection, camera bounds and transition timing. Use the local [motion inspector](http://localhost:5173/motion.html) to scrub a transition.
- [Illustrations and lesson scenes](packages/scene/Machine.tsx) define the hardware, queues and page frames.
- [Course catalog](content/os/catalog.json) supplies the lesson sequence. [Featured lessons](content/os/featured.ts) add guided examples.
- Run `pnpm build` for content checks, motion tests, TypeScript and the production bundle. Output goes to `apps/web/dist`.
- For browser tests, run `python -m pip install -r phase0/requirements.txt`, `python -m playwright install chromium` and `pnpm test` from the project root.

The phase folders contain development utilities. Some capture and catalog generation scripts depend on local planning files or reference captures. The public build and tests use the checked-in catalog and layout fixtures.

## Design credit

[OS Visualized](https://os-visualized.vercel.app/) inspired the page layout, isometric illustrations and motion timing. This independent student project uses its own React components, SVG drawings and course structure. The reference application and its assets are excluded from the repository.
