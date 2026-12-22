# OS Visualizer

An interactive operating systems course built with React, TypeScript and SVG. Follow a process through a Round Robin CPU schedule, trace a byte through a page table, or see where an operating system stops a denied file request.

![The Round Robin lesson explains why P2 runs next as P1 moves to the back of the queue](docs/rr-prediction.png)

## Phase 5 · Predict, trace and verify

**Who runs after P1’s first two ticks?** Make a prediction in the [Round Robin lesson](http://127.0.0.1:5173/os/tutorials/lesson/II.12?step=1). Advance one step to see the answer, replay the handoff and copy the workload into the playground.

- **Trace the schedule.** Expand **Scheduling events** below a chart. Use Tab and Enter to jump to an interval and see which job finishes or returns to the queue.
- **Check a prediction against Linux.** In L05, predict the first interval’s end tick. A verified run compares your prediction with the value printed by the C program.
- **Keep your place.** Open **Scheduling formulas** from the Linux lab and choose **Return to Linux draft**. Each policy keeps its own C draft in browser storage. With the same playground inputs, the lab also restores your workload and prediction. Access codes and terminal sessions stay out of the draft.

![Keyboard selection in the event list for the pinned two-tick schedule alongside the four-tick simulation](docs/rr-events.png)

## Phase 4 · Linux scheduling lab

Compare FCFS, SJF, Priority and Round Robin using the same jobs. Step through each scheduling decision, edit C, then compare the output from a disposable Linux guest with the animated model. [Local setup and trial results](docs/linux-lab.md) cover the Windows and WSL pilot.

![Shortest Job First dispatches P3 while three longer jobs wait](docs/linux-sjf.png)

Try delaying P3 until tick 2 in the [Linux lab](http://127.0.0.1:5173/os/practicals/L05?linux=1). Predict who runs first, compile with GCC and inspect the first differing interval. Open a temporary terminal or save the source, diagnostics and comparison as a local record for review. Run `pnpm lab:access` after setting up the local guest.

<details>
<summary>Preview four upcoming Linux practicals</summary>

Installation, scheduled backups, kernel modules and RPM packaging have animated walkthroughs. Live execution for these four labs is pending.

![Installer and disk, backup clock, kernel module and RPM build previews](docs/linux-previews.png)

</details>

## Phase 3 · Round Robin

![Round Robin playground comparing two schedules at tick 2](docs/round-robin-playground.png)

**Can two schedules have the same mean wait while one process waits longer?** Start the app and choose **Compare q = 2 and 4** in the playground. At tick 2, P2 gets the CPU in the first run while P1 keeps it in the second. P2 starts two ticks later, yet both runs average 3.5 ticks of waiting.

| Activity | What you can do |
| --- | --- |
| [Tutorial](http://localhost:5173/os/tutorials/lesson/II.12?step=1) | Follow eight animated steps and copy the example to the playground. |
| [Playground](http://localhost:5173/os/playground/P05) | Edit jobs, drag rows or use the reorder buttons, pin a baseline and scrub both Gantt charts to find their first difference. |
| [C practical](http://localhost:5173/os/practicals/L05) | Predict the first interval, compile your scheduler, inspect the first mismatched line and download the source with your inputs. |
| [Challenge](http://localhost:5173/os/exercises/II.12) | Arrange the queue at quantum expiry, predict completion time, use progressive hints and retry with different inputs. |
| [Quick reference](http://localhost:5173/os/reference/round-robin) | Check the dispatch rule, formulas and a worked example with per-job metrics. |

**My work** lets you resume a saved workload, return to your C draft and review challenge attempts.

<details>
<summary>Animated tutorial and C practical</summary>

![Four process stacks ready for their first CPU turn](docs/round-robin.png)

![Editable C scheduler with eight verified output intervals](docs/round-robin-practical.png)

</details>

<details>
<summary>Challenge feedback and quick reference</summary>

![Submitted queue order and feedback at the quantum boundary](docs/round-robin-challenge.png)

![Round Robin Gantt chart, waiting times and worked calculation](docs/round-robin-reference.png)

</details>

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

The five-unit catalog contains 76 lessons and 546 steps. Most lessons still use reading views. The 15 practicals, 15 playgrounds and 68 exercises have outlines or prompts. Round Robin connects a working playground, C practical, scored boundary exercise and quick reference. L05 supports four scheduling policies in the local Linux lab. L12–L15 have animated previews. The Reference section has space for quick reference, study materials and previous papers. Private course files are excluded.

<details>
<summary>See the paging example</summary>

![Page 2 maps to frame 7 with the same byte offset](docs/paging.png)

</details>

## Simulator and compiler details

The [scheduling model](packages/rr.ts) drives the tutorial, simulator and output checks. [Scheduling tests](tests/rr.ts) cover boundary cases and 120 generated workloads.

- Edit up to five jobs with arrivals from 0 to 20, bursts and quantum from 1 to 8. Reorder rows to break arrival ties. Each job has one CPU burst and switching costs zero ticks.
- The [C practical](http://localhost:5173/os/practicals/L05) compiles an editable scheduler using a local Clang WebAssembly toolchain. First use loads about 60 MB. A disposable browser worker runs the program for up to three seconds. Each output line contains start, end, job ID and remaining burst. Zero represents idle time.
- The [boundary challenge](http://localhost:5173/os/exercises/II.12) compares two conventions for arrivals at expiry. The [reference](http://localhost:5173/os/reference/round-robin) explains the metrics.
- The [toolchain adapter](apps/web/compiler.ts) uses @chriskoch/cpp-wasm under Apache 2.0. Serve the complete dist/compiler directory at /compiler including the extensionless binaries and LICENSE.txt. No application server or student code upload is required.
- With the development server running on port 5173, run `python tests/round.py` for the connected workflow. Set CS23431_URL to test a preview server.

## Development

- [Scene engine](packages/scene/engine.ts) handles projection, camera bounds and transition timing. Use the local [motion inspector](http://localhost:5173/motion.html) to scrub a transition.
- [Illustrations and lesson scenes](packages/scene/Machine.tsx) define the hardware, queues and page frames.
- [Course catalog](content/os/catalog.json) supplies the lesson sequence. [Featured lessons](content/os/featured.ts) add guided examples.
- Run `pnpm build` for content checks, motion tests, TypeScript and the production bundle. Output goes to `apps/web/dist`.
- For browser tests, run `python -m pip install -r phase0/requirements.txt`, `python -m playwright install chromium` and `pnpm test` from the project root.

The phase folders contain development utilities. Some capture and catalog generation scripts depend on local planning files or reference captures. The public build and tests use the checked-in catalog and layout fixtures.

## Design credit

[OS Visualized](https://os-visualized.vercel.app/) inspired the page layout, isometric illustrations and motion timing. This independent student project uses its own React components, SVG drawings and course structure. The reference application and its assets are excluded from the repository.
