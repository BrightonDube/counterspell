# Counterspell v3: critique and design notes (1 Dec 2026)

⚠️ DEGRADED: single-context critique. No sub-agent tool, and the impeccable tarball on the box is markdown-only, so the `impeccable context` launcher and `impeccable detect` scanner could not run. I read SKILL.md, critique, audit, polish, animate, craft-floor and operate directly. Mode: **Operate** (app UI). The **brief wins** rule applies: the Halloween costume theme is pinned, so themed motion is in scope even though plain Operate guidance would cut decorative motion.

## Evidence
- Live (headless Playwright on the box, demo account, 1440×900): `live/live-{dashboard,submissions,problems,workspace}.png` plus `-full.png`.
- Dashboard before #168 (fixture data): `/workspace/counterspell-dashboard-review/before-dashboard.png`.
- v1/v2 mockups: `/workspace/counterspell-mockups/` (`problems-list-v2.png`, `workspace-v2.png`, v1 `*-redesign.png`).
- Tokens: `web/src/app.css` on the PC (read-only). Spec: `.kiro/specs/dashboard-redesign/requirements.md`.
- (External review transcript not included.)

## Root cause of "too plain"
The `dashboard-redesign` spec (DR-1, grilled on 26 Nov) asked for a "subdued background" and a "compact professional Steel Night interface". The spec was implemented faithfully, and that is what pushed the costume out. The art survives only as a ~10% wash behind content. That wash is invisible, and it also sits behind text, so it fails both goals.

## Live dashboard critique
Specificity verdict: generic. Swap the logo and it could be any SaaS admin page.
- P1: Theme is missing. The only character on screen is a 24px pumpkin in the stat card.
- P1: Hierarchy is inverted. The stat strip (1 / 1 / 1 / 0) is the biggest block, and the "next action" card ranks second even though it's the point of the page (DR-2).
- P2: Same-weight bordered boxes stacked vertically. Concepts and submissions are two identical lists. "More challenges" piles a third list below the fold.
- P2: The heatmap structure is good, but the cells are tiny, and the "Less/More" scale and the "Daily activity details" disclosure add noise.
- P3: The full-width grey difficulty bar reads as a progress bar, not as a breakdown.
- Strength: good heatmap model (Mon–Sun columns, range toggle). Honest data. Good accessible text equivalents.
Heuristics (0–4): status 3, real-world match 2, control 3, consistency 3, error prevention n/a, recognition 3, efficiency 2, aesthetic/minimalist 2 (minimal but empty), errors 3, help 2.

## v2 mockups critique (problems + workspace)
Specificity verdict: generic, polished dark SaaS.
- P0 for this brief: The costume is gone. No art, no characters, no motion. Only the wordmark says "Halloween". This is why Brighton rejected it.
- P1: The problems list made good IA moves (sidebar schools, grouped table, Continue / Random), but the table rows are a plain spreadsheet. Checkbox status has no theme.
- P1: The workspace run pipeline (Queued → Running → Completed) is a strong idea, but the Familiar became a tab label instead of a character, so the product's signature feature vanished.
- P2: The flat browser-chrome frame and the same-grey chips make every element carry equal weight.
- Keep from v2: sidebar schools, grouped table, toolbar order, pipeline stepper, results tabs.

## Live problems and workspace (brief)
- Problems: a large empty right column (a donut plus a tip card). The list is a single text column with no topics. The art is again a wash behind the table.
- Workspace: everything is stacked bordered boxes (complexity toggle, console, results, Familiar) with no lead. The Familiar is text-only ("waiting for a measured result"). "Statement" is repeated twice in the problem pane. Constraints appear twice.

## What v3 changes and why
Principle: **art gets its own stage, and text gets solid ground.** Every screen has one art zone where the key art shows at full strength (header band, rail scene or panel footer). A mask fades it into solid surface before any text starts. Nothing sits behind body text. All theme assets are the approved ones from `web/static/art/`.

Dashboard (`dashboard.png`, `.mp4`, `.gif`)
- Hero "Tonight's ritual: The Calm Gaps" leads (Creepster title, candle accent) with Start practice and Random unsolved. The reason comes from real data ("your last misses were edge cases").
- The moonlit graveyard plays at full strength on the right of the hero, with drifting fog, a floating wraith and bats crossing. The Familiar sits at the seam with a speech bubble reporting the latest verdict. It bobs, and every 7 s it reacts by crossfading to the poison-green "pleased" glow.
- The four stat cards become one ledger strip with prop icons (grimoire, flickering candle, crystal ball, hourglass) and a segmented Easy/Medium/Hard bar instead of the grey full bar.
- The heatmap is kept, renamed "Candle ledger", with bigger 20px cells. Intensity runs moss → candle. Top-level cells glow and today's cell has an ember ring. A hanging lantern swings over the panel corner.
- Concepts to revisit become compact chips with miss counts inside the heatmap panel, so there's one fewer list. Recent submissions have verdict icons (check, skull, ghost for a ghost counterexample). "More challenges" becomes one link.

Problems (`problems.png`, `.mp4`, `.gif`)
- "Grimoire." header band with progress ("18 of 200 spells mastered"). The graveyard art is on the right, with a green wraith, a raven that pecks every 6 s, bats and fog.
- Kept from v2: toolbar order (search with "/", difficulty, status), Continue / Random on the right, sidebar of schools with counts, grouped table with topic chips.
- Status is shown as candles: unlit outline = unsolved, flickering flame = solved. The hovered row lights its candle with a soft amber wash. Each group header carries a grimoire prop and a mini progress bar. The sidebar footer has a flickering candle with the streak nudge.

Workspace (`workspace.png`, `.mp4`, `.gif`)
- Three columns: problem (tabs: Spell / Hints / Submissions; constraints listed once), editor, and the **Familiar rail**.
- The Familiar is a character again. It sits in a moonlit tombstone scene in the right rail with fog and a passing bat, bobs, its eyes pulse, and it comments on the run ("One loop, no extra list… I'm watching"). Below it is the complexity meter and its O(n)/O(1) guess, then a Ghost Engine card with a floating wraith explaining what it does.
- The v2 run pipeline is kept: a pulsing orb on the active step, a shimmer placeholder for the running test, and PASSED/RUNNING/QUEUED tags.
- The problem pane footer is a graveyard/pumpkin art band (fog drifting) with a "Reveal a hint" button. The art fills dead space instead of sitting under text.

Motion system (impeccable animate): loops last 3–12 s with eased drift (no bounce). Fog uses transform only. Flicker uses filter on small props only. Reactions are tied to state: the Familiar reacts to a verdict, a candle lights on hover or solve, and the orb pulses while running. `prefers-reduced-motion: reduce` stops every loop and leaves the still art (verified: 0 animated elements under reduce; stills in `reduced-motion/`).

Type and space: 4px spacing scale (4/8/12/16/24/32/48). Type scale 12/13/15/18/22/28/40–46. Creepster only for the wordmark plus one page title. Numbers in JetBrains Mono. Palette tokens are unchanged from `app.css`.

## Open questions for Brighton
1. Creepster for the page title (Tonight's ritual / Grimoire) as well as the wordmark: is that OK? The spec limited it to the wordmark.
2. The mockups use sample data (18 solved, 6-day streak, 41 active days) so the heatmap reads full. Production would show real data only.
3. The Familiar's reaction crossfade loops every 7 s in the mockup. In the product it would fire once per verdict.
