<p align="center">
  <a href="https://lab.revaea.com/">
    <img src="./assets/Lab.png" alt="Cedarflake Lab" width="960"/>
  </a>
</p>

#

Personal monorepo for apps, packages, local Python projects, and assorted experiments.

## Workspaces

| Path                                 | Project                                                                        | Live                                          |
| ------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------- |
| `apps/ame-screenshot-studio`        | Local Windows workspace for capturing Ame and composing screenshot exports.   | —                                             |
| `apps/copilot-task`                  | Vite/React AI Agent preview site.                                              | [3kf1.test.i0c.cc](https://3kf1.test.i0c.cc/) |
| `apps/focus-orb-demo`                | Demo app for the Focus Orb package.                                            | —                                             |
| `apps/landing`                       | Landing page for the Cedarflake Lab project index.                             | [lab.revaea.com](https://lab.revaea.com/)     |
| `apps/liminal-drift`                 | Vite/React game project.                                                       | [4po7.test.i0c.cc](https://4po7.test.i0c.cc/) |
| `apps/maimai-transition`             | Vite/React transition experience.                                              | [7gkp.test.i0c.cc](https://7gkp.test.i0c.cc/) |
| `apps/personal-email`                | React Email templates and mail scripts.                                        | —                                             |
| `apps/shika`                         | Single-owner personal status app with explicit private and public projections. | —                                             |
| `apps/youtube-auto-resume-extension` | Chromium Manifest V3 YouTube playback assistant.                               | —                                             |
| `packages/*`                         | Reusable frontend packages.                                                    | —                                             |
| `workbench/*`                        | Local Python utilities and small projects.                                     | —                                             |
| `others/*`                           | Standalone game tools, userscripts, interface studies, and archived experiments. | —                                             |

Archived tools include [Refrain Trainer](./others/game-tools/refrain-trainer/README.md), a one-off Chinese Windows trainer for Labyrinth of Refrain. See the [Others index](./others/README.md) for the full inventory.

## Commands

```bash
pnpm install
pnpm check
pnpm build
pnpm dev:landing
pnpm dev:shika
pnpm dev:focus-orb
pnpm render:email
```

Use `pnpm --filter <package-name> <script>` for project-specific frontend/package commands.

Python workbench checks:

```powershell
uvx ruff format workbench
uvx ruff check workbench
```

## Brand artwork

The [Lab wordmark](assets/Lab.png) and [site icon](assets/favicon.png), including their variants on the landing page, may be displayed under the [Cedarflake brand guidelines v1.1](https://github.com/Cedarflake/Cedarflake/blob/2570cf86bc26c2162460a3a6864219aea6edb276/BRANDING.md).

The [Ame mark](apps/ame-screenshot-studio/README.md#license) and [Shizuku artwork](workbench/files/revaea-dreamfield-studio/projects/Shizuku/) belong to their respective projects. For approved screenshots and demos, see the [Ame](https://github.com/Cedarflake/Cedarflake-Ame/tree/main/docs/images) and [Shizuku](https://github.com/Cedarflake/Cedarflake-Shizuku/tree/main/docs/images) media lists. Lab project cards, preview images and third-party marks are not automatically included.

## Repository Maintenance

See [Repository Rules](./docs/repository-rules.md) before adding, moving, archiving, or deleting a project. The rules define when to update the landing catalog, README indexes, Live links, licenses, workspace metadata, and CI.
