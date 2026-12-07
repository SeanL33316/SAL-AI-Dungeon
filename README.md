# Story Arc Light (SAL) for AI Dungeon

**SAL v1.3.14** — lightweight story direction that puts the player's choices first.

Live AI Dungeon acceptance testing is pending. Optimized Context is unsupported. Keep it disabled.

## Choose your version

| Folder | Description |
| --- | --- |
| [SAL-only](SAL-only/) | Story Arc Light by itself. |
| [src](src/) | Inner Self + SAL, with Auto-Cards included. |
| [Seven-Kingdoms](Seven-Kingdoms/) | Separate scenario-specific NPC auto-registration addon. |

## Installation

1. Open the folder for your chosen version.
2. Open your AI Dungeon scenario's scripting editor.
3. For SAL-only or Inner Self + SAL, replace all four matching tabs: Library, Input, Context and Output. Follow the separate instructions for Seven Kingdoms.
4. Save and enter `/sal status` to check your version.

Back up custom scripts first. Do not mix the two main packages.

## Commands

| Command | What it does |
| --- | --- |
| `/sal` or `/sal status` | Show SAL status. |
| `/sal redo` | Generate a new story arc. |
| `/sal stop` | Cancel a pending refresh. |
| `/sal help` | Show help. |

SAL observes 10 story turns before its first automatic arc and refreshes every 35 story turns by default. Settings can be changed in the SAL Settings Story Card.

[Full guide](.github/maintenance/README.md) · [Troubleshooting](.github/maintenance/docs/TROUBLESHOOTING.md) · [Changelog](.github/maintenance/CHANGELOG.md) · [Report a bug](https://github.com/SeanL33316/SAL-AI-Dungeon/issues)

**Credits:** Inner Self and Auto-Cards by [LewdLeah](https://github.com/LewdLeah/Inner-Self). Story Arc Engine concept by [Yi1i1i](https://github.com/Yi1i1i/Story-Arc-Engine).

[MIT license](LICENSE) · [Inner Self license](LICENSE-INNER-SELF) · [Third-party notices](.github/maintenance/THIRD_PARTY_NOTICES.md)

Community project; not an official AI Dungeon project.
