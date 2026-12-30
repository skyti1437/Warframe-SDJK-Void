# Warframe SDJKBOT Void v1.6.1

[简体中文](https://github.com/skyti1437/Warframe-SDJK-Void/blob/main/README.md) · **English** · [Changelog](https://github.com/skyti1437/Warframe-SDJK-Void/blob/main/CHANGELOG.en.md) · [Report an issue](https://github.com/skyti1437/Warframe-SDJK-Void/issues) · [Repositories](#editions-and-related-projects) · [Install](#install-or-upgrade)

**A Warframe assistant for AstrBot.** Check live missions, find Prime parts, compare market prices, analyze Rivens and test weapon builds in chat. Track weekly rotations and get alerts for the missions you want.

**Void** adds interactive WebChat views for filtering offers, editing builds and tracking collections. Use the same commands in QQ, Telegram or Discord.

Send `wfhelp -en` to see which of the **66 main commands** are enabled in this chat. Add `-en` to any example to request an English reply.

## Void dashboard

Drag the Moon, zoom in, then select a mission node to find its command. Turn off 3D for a flat chart. This preview uses simulated activity.

![The Void console with a 3D Moon, mission nodes and command index](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/console-en.png)

Click **Quick wheel** and use the arrow keys to pick a tool. Press Esc to close. In **Appearance**, test colors on a sample card before saving.

| Quick wheel · jump to a tool | Appearance · preview a relic card |
| --- | --- |
| ![The six shortcuts on the quick wheel](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/controls-en.png) | ![Void color controls with a live relic preview](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/appearance-en.png) |

## Chat examples

These are cards rendered by this edition with sample data. Prices, timers, seller names and damage values are illustrative.

| Steel Path fissures · `fissures steel` | World cycles · `timers` |
| --- | --- |
| ![Missions by era with nodes, factions and time left](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/fissures-en.png) | ![Open-world cycles and daily and weekly timers](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/timers-en.png) |

## Editions and related projects

**Enable one edition per AstrBot instance.** Both understand the same commands. To change the look of chat cards while keeping your current panel, install a skin.

| Repository | When to use it |
| --- | --- |
| [Classic · Orokin](https://github.com/skyti1437/Warframe-SDJK-Bot) · [Downloads](https://github.com/skyti1437/Warframe-SDJK-Bot/releases) | Keep the original plugin, subscriptions, Orokin cards, dashboard, fissure filters and build comparison |
| [Void](https://github.com/skyti1437/Warframe-SDJK-Void) · [Downloads](https://github.com/skyti1437/Warframe-SDJK-Void/releases) | Use the Void dashboard and WebChat views to filter offers, test builds, plan relic runs and track progress |
| [Languages, fonts and Wiki content](https://github.com/skyti1437/Warframe-SDJK-Assets) · [Downloads](https://github.com/skyti1437/Warframe-SDJK-Assets/releases) | English and Simplified Chinese come with the plugin. Use the panel to select Traditional Chinese, extra fonts or longer Wiki entries |
| [Card skins and Interface workshop](https://github.com/skyti1437/Warframe-SDJK-Skins) | Get Atlas, Void and Prism skins or learn how to design cards, interactive views and dashboards. Void includes all three skins |
| [Damage engine](https://github.com/skyti1437/warframe-damage-engine) | Both editions can use the same service for damage, build and Riven stat recommendations. Basic queries work without it |

## Try a command

| Task | Send | What you get |
| --- | --- | --- |
| Cycles and missions | `timers`, `fissures steel`, `arbi`, `sortie` | World cycles, fissure eras and factions, Arbitration ratings and time left |
| Weekly rotations and vendors | `incarnon`, `baro`, `steelpath`, `natahgasa` | Rotating weapons, visits, stock and costs |
| Relics and drops | `relic Meso A1`, `parts Wisp Prime Systems Blueprint`, `drops Hammer Shot` | Relic rewards, relics for a specific part and mod drop locations |
| Squad runs | `wfplan Volt Prime 4p 2r 200t`, `ducats gold` | A plan based on your squad, rounds and Void Traces, plus Ducat values |
| Market and auctions | `wm Serration`, `trend Serration`, `wr Rubico`, `xh Kuva Hek` | Sell orders, trade history, Riven and weapon auctions |
| Rivens and builds | `dispo Rubico Prime`, `rivenranges Rubico Prime 3+1-`, `damage Karak`, `build Phenmor` | Disposition, stat ranges, damage and suggested builds |
| Build screenshots | Send `scan` with a screenshot, then `scandamage` | Check mod slots and ranks before calculating damage |
| Personal progress | `checklist`, `foundry Volt Prime`, `mastery Volt Prime`, `today 40m` | Record progress, check missing parts and plan a session |
| Reference | `wiki Serration`, `translate Serration` | Wiki entries and names in English and Chinese |
| Notifications | `subscribe fissures steel survival 1h` | Get an alert when a matching mission appears, where push is enabled |

Damage calculations, builds and Riven stat recommendations require an engine connection. Screenshot reading needs a configured image reader. Your platform and administrator determine which commands and notifications are available.

Mention the bot first if required. In official QQ groups, help buttons fill the composer. Review and send the command to run it.

Use `-w` for text, `-t` for an image and `-2` for page two. The command language and reply language are independent. For example, `裂隙 -en` returns the fissure list in English.

## Market prices and volume

Compare what sellers are asking with the recent median trade price. An offer may change before you contact the seller.

| Sell orders · `wm Serration` | Trade history · `trend Serration` |
| --- | --- |
| ![Serration offers with price, quantity and seller status](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/wm-en.png) | ![Median prices and trade volume for Serration](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/trend-en.png) |

## Missions, Rivens and builds

| Relic rewards · `relic Meso A1` | Arbitration · `arbi` |
| --- | --- |
| ![Meso A1 rewards with rarity, Ducats and reference prices](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/relic-en.png) | ![Current node, mission type, rating and next Arbitration](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/arbitration-en.png) |

To check a roll, try `rivenanalysis Rubico Prime CriticalChance225 CriticalDamage178 -Zoom36`. To test a build, send `scan` with your screenshot, check the recognized slots and send `scandamage` in the same chat.

| Riven analysis · `rivenanalysis` | Build screenshot and damage · `scan → scandamage` |
| --- | --- |
| ![Rubico Prime critical chance, critical damage and negative zoom rolls within their ranges](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/analysis-en.png) | ![Target settings, Serration rank and average DPS over 30 seconds for a scanned Karak build](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/scandamage-en.png) |

## Planning and weekly shops

| I have 40 minutes | What can I get this week? |
| --- | --- |
| ![Timed mission plan with an ordered list of tasks](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/session-en.png) | ![Natahgasa with quantities and resource costs](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/weekly-en.png) |
| `today 40m -en` estimates how much you can fit into a session. | `natahgasa -en` shows the timestamp, quantities and materials. |

The plan uses sample progress. The shop card shows a community snapshot from December 28, 2026. Check this week's prices in the game before spending resources.

**You control what other people see.** Plans accept 5–180 minutes. Durations are estimates. A group plan uses public information by default. Add `mine` to include selected personal goals in that chat, or ask in private. Use `public` to omit personal records in a direct message. Planning leaves your checklist unchanged. The plugin has no access to your game account or inventory.

## Continue from a result

| Open | What you can do |
| --- | --- |
| Query card | Filter the current page, sort sellers or refresh a shop. Searching for `Tenet Agendus` also finds its Simplified Chinese entry |
| Fissure watch | Narrow the list and confirm the conditions before subscribing |
| Player tools and collection | Check drops, plan a session and update your own missing parts or mastery |
| Loadout studio and comparison | Change mods, Riven stats or targets, then compare both builds under the same conditions. Cancelling an explanation keeps the results |
| Relic expedition in AstrBot extensions | Set your target, rounds, squad and budget. Live price and fissure lookups are optional |
| Admin console | Drag or zoom the map, then use arrow keys on a selected node. Press `/` outside an input or use `Ctrl / ⌘ + K` to search. A flat map is available with 3D disabled |

Interactive cards check the original user and chat. If a card has expired, send the command again. No additional keyword is required.

## Install or upgrade

Use Python 3.10+ and AstrBot `>=4.30.0,<5`. These steps install the standalone Void plugin. You can test it in WebChat before connecting another platform.

1. Keep a copy of the working plugin, its settings and `data/plugin_data/astrbot_plugin_sdjk_void/`. Enable one plugin for this command set at a time. Keep separate data directories when changing editions.
2. Install the **plugin ZIP** through AstrBot. For manual installation, put `metadata.yaml` directly inside `data/plugins/astrbot_plugin_sdjk_void/` and run `python -m pip install -r requirements.txt` in the host's Python environment from that directory.
3. Reload, send `wfhelp -en` and `timers -w -en`, then check the timestamps in the admin panel under **Data → Data sources**. Repeat a familiar command after upgrading. To roll back, disable the plugin, restore the matching version and backup, then enable it again.

New installs use the Void layout and sync [bot-data snapshots](https://github.com/skyti1437/Warframe-SDJK-Bot/tree/bot-data) by default. Upgrades preserve your layout, palettes, subscriptions and any opt-out from scheduled sync. Extended updates, notifications, live expedition lookups and automatic resource downloads start off.

## Languages, fonts and Wiki descriptions

English and Simplified Chinese are included. A suffix such as `-en`, `-cn` or `-tc` takes precedence over the chat and global settings. An admin can use `.language en` to set a chat default and `.language default` to inherit the global setting. The dashboard language is independent.

For Traditional Chinese cards, install **both** the language and font packs in **Maintenance**. Test with `fissures -tc`. For offline installation, open **Resource packs and offline import**. The panel shows the target version, filename and SHA-256.

| Purpose | Expected file | Release |
| --- | --- | --- |
| Traditional Chinese text | `locale-tc-1.1.1.zip` | [assets-v1.2.1](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.2.1) |
| Traditional Chinese fonts | `fonts-tc-1.0.0.zip` | [assets-v1.1.0](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.1.0) |
| Full Wiki descriptions | `wiki-intro-1.0.1.zip` | [assets-v1.2.1](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.2.1) |
| Extended Simplified Chinese fonts | `fonts-sc-enhanced-1.0.0.zip` | [assets-v1.0.0](https://github.com/skyti1437/Warframe-SDJK-Assets/releases/tag/assets-v1.0.0) |

![Resource panel showing the installed version and checksum](https://raw.githubusercontent.com/skyti1437/Warframe-SDJK-Void/main/assets/readme/packs-en.png)

Select a pack and install it online, or download the exact release attachment. Keep the original filename and contents. Choose the local ZIP, confirm the import after validation, then refresh the status. If validation fails, download the expected attachment again. The repository source ZIP cannot be used as a resource pack.

## Customize your cards

Void includes Void, Atlas, Prism and a compact classic layout. Try Prism to make factions easier to spot in long tables, or Atlas for grouped summaries. Included layouts are ready to use.

Open **Appearance** and preview the 30-fissure example to check the table, then check section order on the timers card. Apply when ready. Layouts keep separate palettes and share this installation's background and clan badge. Long cards can extend the colors at the lower edge of the background.

- Use the base skin ZIP importer for a registered layout.
- Use the style importer for a shared JSON preset or a style ZIP. JSON needs an installed layout. The ZIP can include a verified base skin.
- Exports omit uploaded artwork and exclude the signature by default. A download link works once for 90 seconds. Export again if it expires. Reopen a stale panel after a reload or another administrator's save.

## Design a layout in Interface workshop

In **Create → Start from the card library**, search by name or command and select cards across collections. There are dedicated fields for 51 commands, depending on the reply. Try Tenet and Coda together, then adjust the weapon, element and bonus columns. Each new draft gets its own ID. Fill in the author and license before sharing.

Open **Appearance → Interface workshop v2 → Guide** and select **Open tutorial draft**. Group fissures by planet, move the faction label and preview 90 missions. Orbital Beacon and Ivory Index are also available as full starting points. Previews use synthetic data.

1. Import a layout ZIP or edit the fields, heading artwork and colors. Use **Export selected layouts** to share a single card. The export includes referenced artwork and credits. It excludes your personal background, clan emblem and chats.
2. Choose **Review & install**. Check the scope, author, license and digest. In **Library**, select the fissure card and apply it. Try `fissures -t` for an image, `fissures -w` for text or `fissures` for a supported WebChat view. Filtering a mission requires a separate confirmation to subscribe.
3. Use **Undo last change** or **Restore defaults** to return to the built-in interface. Removing a pack clears undo history. An update with the same ID needs a fresh selection of targets.

Void supports the fissure watch, build comparison, query board, player tools, collection, loadout studio and expedition views. Both editions can rearrange the dashboard, navigation and data sections. Layout packs contain declarations and optional PNGs. They cannot add actions or grant permissions. Check the author and artwork before sharing. Registered skins, styles and language packs keep their own importers.

## Check the source before acting

- **World state** shows its last successful read and the channel used under Data. If a section is missing, try its own command. When a local HTTP proxy assigns built-in hosts addresses in `198.18.0.0/15`, verify its DNS configuration before considering `builtin_proxy_dns`. Keep the private-network guard enabled.
- **Tenet, Coda, Acrithis and Natahgasa** rely on community updates. The Wiki, WFHelper and [bot-data snapshots](https://github.com/skyti1437/Warframe-SDJK-Bot/tree/bot-data) may share a source. Natahgasa resets on Monday at 00:00 UTC. A countdown alone cannot confirm new stock. Refresh to check for corrections. Unchanged records keep their original timestamp.
- **Markets** show asking prices. Check the timestamp, rank and seller status. Use `-r` for whisper text and confirm the listing in the game.
- **Simulations and build recommendations** require the [separate damage engine](https://github.com/skyti1437/warframe-damage-engine). Have an administrator check service compatibility and game data, then enable the desired commands. Run a fresh calculation after changing engines. Screenshot reading needs its own setup.

## Background activity and privacy

The plugin checks five community snapshots in the background at startup. Tenet and Coda share one file. Acrithis and Natahgasa each have a weekly list, and the remaining two files contain Arbitration ratings and Baro visit history. Rotation checks run every 30 minutes and static checks every three hours. Natahgasa prices are rechecked about every six hours even during the same week. Failed checks preserve cached data and freshness warnings.

Under **Settings → Data sources**, **Sync community snapshots** is on by default. If you turn it off, queries still fetch missing or expired rotations on demand. **Extended updates and market rankings** requires sync and adds Wiki revision checks, market ranking updates and item list warmup. Fissures and world cycles use live world state. Individual orders and trends are queried on demand.

Snapshot sync and notification delivery have separate switches. Reload after changing the update settings or enabling notifications. Turning delivery off stops it immediately and preserves saved subscriptions. Official QQ bots, including those using webhooks, can send alerts and daily briefings to authorized groups. Upgrades keep your settings and subscriptions. If both notification switches were already on, review any saved schedules that can now resume.

1. If notifications are off, an administrator can enable authorized notifications and reload the plugin. If the panel says “Reload to enable”, the setting is already saved.
2. For an official QQ bot, the group owner must allow the bot to initiate messages in the group. A group administrator must also enable group notifications in the plugin. Delivery depends on platform permissions and available quota. If AstrBot loses the group session after a restart, mention the bot and send `wfhelp` in that group. Saved alerts and briefings wait for the group to be recognized.
3. While notifications are off, existing records remain available. Members can check or cancel their subscriptions and administrators can turn off a daily briefing. New alerts and schedules are blocked. If the setting changes during a save, check the receipt for a pause notice.

The optional fissure and price lookup switches apply to relic expedition requests. Crop private information from screenshots before using configured vision services. Optional alignment diagnostics keep counts for the three most recent attempts in memory and are disabled by default.

## Troubleshooting

| Symptom | Try first |
| --- | --- |
| Help gets no response | Mention the bot, send `wfhelp -en` and check wake rules and per-chat settings |
| Missing images or buttons | Compare `fissures -w -en` and `fissures -t -en`, then check the platform's image and Markdown support |
| Missing glyphs | Check both the language and font versions in Maintenance |
| Yesterday's stock after reset | Check the original timestamp and allow time for community updates |
| ZIP rejected | Match the file to the correct importer for resources, skins or shared styles |

[Report a problem](https://github.com/skyti1437/Warframe-SDJK-Void/issues) with the plugin and AstrBot versions, platform, language, steps and expected result. Replace personal command arguments with sample values. Crop screenshots and share only relevant error lines. Remove account and chat IDs, QR codes, tokens, private addresses and local paths. Keep full logs and configuration backups private.

## Offline checks

Use a full source checkout and Python 3.10 or later, preferably in a virtual environment. Both editions ship the same tests, fixtures and verification tools in their source repositories. Installation archives contain runtime files only.

```sh
python -m pip install -r requirements.txt -r scripts/requirements-dev.txt
python -B tests/test_distribution.py --projected
python -B tests/test_core_boundary.py --each
python -B scripts/run_checks.py all
```

- The distribution check covers plugin identity, views, 66 commands, 132 examples, player tools, short-session planning, data sources and style sharing.
- The boundary check loads each business module independently with the interface unavailable.
- The full check reports regression and data health results separately. Replace `all` with `regression` for code checks alone. Install Node.js and Chrome or Chromium for interaction and layout tests. Set `SDJK_AUDIT_PACKS` to a directory of offline asset packs for language and font checks. Review any skipped checks in the report.

The fixtures use temporary directories and do not require game credentials. Include the output mode (text or image) when reporting a test problem.

## License and credits

Code is licensed under GPL-3.0. See [third-party notices](THIRD_PARTY_NOTICES.md) for data and artwork credits. This non-commercial fan project is independent of Digital Extremes.
