export const featured: Record<
  string,
  { summary: string; goals: string[]; copy: string[][] }
> = {
  S01: {
    summary:
      "Follow a letter from the keyboard to a saved file. See what stays on your computer when the power goes out.",
    goals: [
      "Identify the hardware that receives input and displays the result",
      "Trace a keypress to the processor",
      "Find the working copy in RAM",
      "Save a file to storage",
      "Explain what survives a restart",
    ],
    copy: [
      [
        "A computer has several parts working together. The **keyboard** sends input, the **CPU** carries out instructions, and the **display** shows the result.",
        "The operating system coordinates these parts. Select a component in the diagram to see its job.",
      ],
      [
        "Press a key and a controller reports the event to the operating system. It delivers the event to the active editor.",
        "The letter on screen is part of the working copy. Nothing has been saved to the drive yet.",
      ],
      [
        "The processor executes the instructions that insert the letter. In this example the character A is represented by the number **65**.",
        "The editor moves the cursor forward by one position.",
      ],
      [
        "The editor keeps its working copy in **RAM**. Typing another letter changes that copy immediately.",
        "The drive can still hold an older version, or no file at all.",
      ],
      [
        "Save AB. The OS arranges a write to storage. In this model the write has finished before you type C.",
        "RAM now holds ABC. The saved file still contains AB.",
      ],
      [
        "When the computer loses power, volatile memory loses its contents. Reopen the file to see the last completed write.",
        "Compare what happens if you save C first.",
      ],
      [
        "Imagine that you saved A, typed BC and then lost power. Autosave is off.",
      ],
      [
        "The keyboard supplied input, the CPU executed instructions and the editor kept a working copy in RAM.",
        "The last completed write determines which letters return.",
      ],
    ],
  },
  "I.01": {
    summary:
      "Follow a request from an application through the kernel to the hardware that stores your file.",
    goals: [
      "Locate the kernel",
      "Follow a file request",
      "Check a name and permissions",
      "Trace the data into RAM",
      "Explain a cache hit",
    ],
    copy: [
      [
        "An editor and a music player both need files. The **operating system** gives them a common way to ask for data.",
        "Its kernel coordinates access to devices and keeps applications from interfering with each other.",
      ],
      [
        "The editor asks to open **notes.txt**. A system call transfers control to the kernel.",
      ],
      [
        "The kernel resolves each part of the path. If the name is missing, lookup stops before the file data can be read.",
      ],
      [
        "A valid name is only one check. The OS uses the caller’s identity and access rules to decide whether to allow the request.",
      ],
      [
        "For an uncached read, the OS arranges to transfer data from storage to a buffer in memory.",
      ],
      [
        "The application receives the bytes. A later read can use the cached copy while it remains valid.",
      ],
      [
        "Suppose the editor asks for a name that does not exist. Follow the request until the first failed check.",
      ],
      [
        "The kernel resolves names, enforces access and arranges data transfer. The application can use the same interface for many different devices.",
      ],
    ],
  },
  "IV.04": {
    summary:
      "Trace a byte from a logical page to a physical frame. Watch which part of the address stays the same.",
    goals: [
      "Choose a page size",
      "Split an address",
      "Look up a frame",
      "Preserve the offset",
    ],
    copy: [
      [
        "Divide memory into equal units of 1024 bytes. A logical page fits exactly into one physical frame.",
      ],
      [
        "Address 2500 is two full pages and 452 more bytes from zero. We need page 2, offset 452.",
      ],
      [
        "The page table maps logical page 2 to physical frame 7. Each frame holds 1024 bytes.",
      ],
      [
        "Start at frame 7 and move 452 bytes from its base to reach the requested byte.",
      ],
      [
        "The OS moves page 2 to frame 3 and updates the mapping. Follow the same byte to its new address.",
      ],
      [
        "Try address 1030. Page 1 maps to frame 4. What number do you add to the frame base?",
      ],
      [
        "Return to address 2500. The page table replaces the page number with a frame number and preserves the byte offset.",
      ],
    ],
  },
  "II.12": {
    summary:
      "Give each ready process a turn on one CPU. Follow the queue as a turn expires or a process finishes.",
    goals: [
      "Build a ready queue",
      "Apply the time quantum",
      "Distinguish expiry from completion",
      "Calculate waiting time",
      "Compare two schedules",
    ],
    copy: [
      [
        "In **Round Robin**, the process at the front runs for up to one time quantum. An unfinished process rejoins the tail.",
        "All four jobs arrive at time zero. We use their input order and assume switching takes no time.",
      ],
      [
        "P1 starts with five ticks of work. Its two-tick turn expires at time 2. The three remaining ticks travel with P1 to the tail.",
      ],
      [
        "P2 uses two ticks, then P3 needs just one. P3 finishes at time 5, so P4 can start without waiting another tick.",
      ],
      [
        "Follow each job to its final bar. The last bar for P1 ends at 13, while P3 finished at 5.",
      ],
      [
        "For these CPU-only jobs, subtract burst time from turnaround time. The four waits add to 27 ticks.",
      ],
      [
        "Compare the original quantum of 2 with a quantum of 3. The first switch moves from time 2 to time 3.",
      ],
      [
        "The quantum is now longer than the longest burst. Predict how often a running job will return to the queue.",
      ],
      [
        "A quantum limits a turn. The job finishes or moves to the back. A different quantum changes the order and lengths of waits.",
      ],
    ],
  },
};
export const parts: Record<string, string> = {
  Controller: "A controller reports keyboard events to the processor.",
  CPU: "The processor executes instructions and updates registers.",
  RAM: "Memory holds the editor’s working copy while power is on.",
  Keyboard: "Pressing a key sends an input event to the computer.",
  Display: "This output device shows the text the editor has drawn.",
  Storage: "The drive keeps completed writes when power is off.",
  OS: "The kernel coordinates access to hardware for running applications.",
};
