import type { FeaturedProject } from "../../types/project"

export const featuredProjectEntries = [
  {
    title: "Copilot Task Study",
    path: "apps/copilot-task",
    externalAction: {
      kind: "live",
      url: "https://3kf1.test.i0c.cc/",
    },
    updatedAt: "2026-10-24T17:14:25Z",
    summary:
      "A study of the Copilot Tasks preview interface, recreating its layout and animated transitions.",
    kind: "app",
    presentation: "featured",
    section: "featured",
    showcase: {
      accentColor: "#7DD3FC",
      label: "Interface study",
      note: "Unofficial study recreation",
      tags: ["React", "Motion", "Vite"],
      cover: {
        src: "/covers/copilot-task.png",
        alt: "Copilot Task Study interface preview",
        width: 1600,
        height: 900,
      },
    },
  },
  {
    title: "Liminal Drift",
    path: "apps/liminal-drift",
    externalAction: {
      kind: "live",
      url: "https://4po7.test.i0c.cc/",
    },
    updatedAt: "2026-10-24T17:51:49Z",
    summary:
      "A dreamcore driving game with an endless curving highway, momentum-based drifting, and half-remembered exits.",
    kind: "app",
    presentation: "featured",
    section: "featured",
    showcase: {
      accentColor: "#C3B36F",
      label: "Playable experiment",
      tags: ["React Three Fiber", "Three.js", "Game"],
      cover: {
        src: "/covers/liminal-drift.png",
        alt: "A grainy old-screen view of a car on a guarded desert highway through empty buildings and dream relics",
        width: 1440,
        height: 900,
      },
    },
  },
  {
    title: "Maimai Transition",
    path: "apps/maimai-transition",
    externalAction: {
      kind: "live",
      url: "https://7gkp.test.i0c.cc/",
    },
    updatedAt: "2026-10-24T17:14:25Z",
    summary:
      "A rhythm-game-inspired opening sequence built as an animation and scene-transition study.",
    kind: "app",
    presentation: "featured",
    section: "featured",
    showcase: {
      accentColor: "#F9A8D4",
      label: "Motion experiment",
      note: "Unofficial technical demo",
      tags: ["React", "GSAP", "Motion"],
      cover: {
        src: "/covers/maimai-transition.png",
        alt: "Maimai Transition pastel scene artwork",
        width: 1920,
        height: 1080,
      },
    },
  },
] as const satisfies readonly FeaturedProject[]
