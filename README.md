# Md. Yeasin Hasan Sunny | Developer Portfolio

A hand-built personal portfolio in plain HTML, CSS and JavaScript, with no frameworks and no build step. The site is designed like a filesystem: each section is a directory, the hero has a working terminal, and the whole page responds to the visitor.

**Live site:** [https://im-ajax.github.io/Yeasin-Hasan-Sunny-Portfolio/](https://im-ajax.github.io/Yeasin-Hasan-Sunny-Portfolio/)

---

## Features

### Interactive
- **Terminal.** Commands include `help`, `ls`, `cd projects`, `skills`, `github`, `contact`, `open github`, `neofetch`, `time`, `theme light` and `matrix`. It supports Tab completion and ↑/↓ history. Press `/` anywhere to jump into it. (Try `sudo hire sunny`.)
- **Command palette.** Press Ctrl/⌘ + K, or use the search button, to jump to sections, open projects and profiles, filter projects, switch theme, copy the email address, or start matrix mode.
- **Live GitHub section.** Repo, star and follower counts, a language breakdown bar, recent public activity (pushes, new repos, stars) and recently pushed repositories. Responses are cached for 10 minutes per visit to stay under GitHub's rate limit.
- **Project filters.** A sliding indicator shows the active filter, with a count per tag. Clicking a skill (for example Tailwind or ESP32) jumps to the matching projects.
- **Message form.** Validates input, then opens the visitor's email app with the message filled in.
- **Extras.** Copy-email button, live Dhaka clock, toasts, a back-to-top button with a scroll-progress ring, and matrix mode (also unlocked by the Konami code).

### Motion
- A boot sequence on the first visit of each session (click or press any key to skip)
- The name and section headings "decode" from random characters, with a glitch on hover
- A hero background grid that reacts to the cursor, with data pulses moving through it
- 3D tilt, glare and parallax on the portrait, with floating tech chips
- Tilt and spotlight effects on cards, magnetic buttons, and a cursor glow
- Scroll reveals, a journey line that draws itself as you scroll, counting numbers, a tech marquee, the terminal's rotating neon border, and a scroll progress bar

### Quality
- **Responsive.** Tested at 320px, 390px, 768px, 1024px, 1440px and 1920px widths, plus a phone in landscape. Nothing scrolls sideways.
- **Touch devices.** Hover-only effects (tilt, cursor glow, magnetic buttons) turn off automatically.
- **Reduced motion.** `prefers-reduced-motion` turns off every animation, and all content still shows.
- **Accessible.** Skip link, visible keyboard focus, `aria-live` terminal and toasts, a keyboard-operable palette and menu.
- **Strict Content Security Policy.** No inline scripts or styles.

## Optional files

| File | What it does |
| --- | --- |
| `cv.pdf` | Shows a **Download CV** button and enables `open cv` in the terminal and palette. If the file isn't there, the button stays hidden. |

## Project structure

```text
Yeasin-Hasan-Sunny-Portfolio/
├── index.html     # page structure and content (the contact email lives here)
├── styles.css     # syntax-theme palette, layout, motion, dark/light themes
├── theme.js       # applies the saved theme before first paint; decides on the boot screen
├── script.js      # terminal, command palette, GitHub/Codeforces data, filters, form
├── fx.js          # animations: boot, decode text, hero canvas, tilt, reveals, counters
├── assets/
│   ├── portrait.webp  # background-removed, color-graded portrait
│   └── og.jpg         # 1200×630 link preview for LinkedIn, Facebook, WhatsApp
└── README.md
```

## Editing content

- **Email:** change the `mailto:` link and the `data-email` attribute on the **Copy email** button in `index.html`. The scripts read the address from there.
- **Projects:** edit the `.proj` blocks in `index.html`. Set `data-repo` to the exact GitHub repo name so live demo links and stars attach, and `data-tags` to control the filters. Keep the `PROJECTS` list in `script.js` in sync for the terminal and palette.
- **Journey:** each `<li class="commit">` is one entry. The newest goes on top, and the first one has `is-head`.
- **Terminal commands:** add entries to the `COMMANDS` object in `script.js`.
- **Typed phrases in the hero:** edit `data-words` on `#typed` in `index.html` (separate phrases with `|`).
