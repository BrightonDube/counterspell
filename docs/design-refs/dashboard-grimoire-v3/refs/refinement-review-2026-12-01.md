# External design refinement review, round 1
(Source: external design review, 1 Dec 2026.)
(Transcribed from the page text; tables flattened to "a | b" rows, diagrams/images omitted.)

## Counterspell v3 — Final design refinement review

The approved v3 direction should be retained. The Halloween identity is now sufficiently prominent, the layout has a clearer hierarchy, and Counterspell looks like a distinctive coding platform rather than a generic dark-mode administration dashboard.

The dashboard, Grimoire and workspace also feel like parts of the same product. The remaining work is refinement, accessibility, responsiveness and interaction quality—not another redesign.

I am treating the product owner's latest decisions as authoritative, superseding the original brief where they differ.

Design elements to preserve:
- The Steel Night colour palette and existing Halloween artwork.
- Animated fog, ghosts, bats, candles, lanterns and the Efficiency Familiar.
- Creepster exclusively for the Counterspell wordmark.
- Geist for interface text and headings; JetBrains Mono for code and numerical data.
- The GitHub-style activity heatmap, grouped Grimoire and three-panel coding workspace.
- The existing spooky terminology, personality and Halloween costume identity.

## Prioritised refinements
P0 — Release blocker · P1 — High priority · P2 — Visual polish

### 1. Improve contrast without changing the palette
P0 — Critical | All three pages

The biggest remaining visual weakness is the low contrast of secondary information, particularly timestamps, inactive filters, calendar labels and workspace metadata.

Use the existing palette consistently:
- Page background #080D0E
- Panel surface #0F1719
- Raised / selected surface #162226
- Decorative borders #23353A
- Primary text #E6E1D3
- Secondary text #9AA9A6
- Primary action #D9A25B
- Success #7CC458
- Error #E0675A

Avoid reducing the opacity of secondary text.
Use opaque surfaces behind all body text.
Use dark text on amber primary buttons.
Meet 4.5:1 contrast for normal text, 3:1 for large text and 3:1 for essential control boundaries and indicators.
Never communicate difficulty, submission status or selection through colour alone.
Use a visible 2px candle-amber keyboard focus outline with a 3px offset.
The existing decorative border colour should not be relied upon as the sole indicator of an interactive control.

### 2. Establish a consistent typography hierarchy
P1 — High | All three pages

Replacing the Creepster page titles with Geist is the correct decision. The wordmark will become more distinctive because it is the only element using that typeface.

- Page title · Geist 32px / 40px · 600 — "Tonight's ritual"
- Featured problem · Geist 28px / 36px · 600 — "The Calm Gaps"
- Section heading · Geist 18px / 26px · 600 — "Candle ledger"
- Body text · Geist 15px / 24px · 400 — "Your last three misses were all edge cases."
- Supporting text · Geist 13px / 20px · 400 — "2 reviews due tomorrow"
- Code · JetBrains Mono 14px / 22px — "def calm_gaps(marks):"

Avoid uppercase headings except the logo and small section labels. Increase the workspace problem statement line height to 24px for comfortable extended reading.

### 3. Implement a restrained, accessible animation system
P0 — Critical | All three pages

Keep every approved character and atmospheric effect. The problem is not the presence of animation; it is the possibility of too many animations competing for attention simultaneously.

Element | Recommended motion
Fog | 12-second gentle horizontal drift
Floating ghosts | 8-second loop, 6–10px movement
Bats | One crossing approximately every 11 seconds
Candles | Subtle 4-second glow variation
Lantern | 6-second sway, maximum ±2°
Familiar | 5-second idle bob, maximum 4px
Familiar reaction | One 800–1,200ms reaction per completed run
Heatmap | Static intensity colours; gentle glow on hover
Solved flame | Subtle flicker on hover, static otherwise
Run indicator | Pulse only while execution is active

Do not automatically switch the Familiar between pleased and angry expressions on a timer. Its emotional state must correspond to actual execution results.

Support prefers-reduced-motion and provide a persistent Atmospheric animations setting that pauses continuous decorative motion. This also addresses the WCAG requirement to provide control over qualifying automatically moving content lasting more than five seconds.

Reduced motion should preserve all the artwork, character expressions and status information as static visuals.

### 4. Improve the dashboard hero's spacing and hierarchy
P1 — High | Dashboard

The approved hero is strong, but the action buttons sit too close to the bottom edge and the illustrated scene starts competing with the recommendation text.

(Spacing schematic — retain the approved artwork in the right-hand zone.)

At 1440×900:
- Hero width: 1200px.
- Hero height: 260–280px.
- Internal padding: 32px.
- Text zone: approximately 55%.
- Artwork zone: approximately 45%.
- Button height: 40–44px.
- Minimum spacing below buttons: 24px.

Keep the Familiar's speech bubble anchored inside the artwork zone. Do not allow it to overlap navigation, buttons or recommendation text.

### 5. Refine the Candle ledger heatmap
P1 — High | Dashboard

The v3 heatmap is substantially better than the live version. Keep its visual prominence and ember-like activity cells.

(Schematic: Candle ledger · 6 months · Unlit → Blazing · Illustrative activity data)

Use responsive cell sizing: approximately 20–22px for six months and 10–12px for one year.

Add accessible date tooltips containing the date, distinct problems practised, accepted solutions and total attempts. Support keyboard navigation and touch selection, with an accessible daily activity list as an alternative.

Ensure month labels align with actual calendar dates rather than evenly dividing the available width. Today's ember ring should remain distinguishable from activity intensity and keyboard focus.

### 6. Clarify dashboard progress and secondary content
P1 — High | Dashboard

The single statistics strip is the right approach. Do not separate it into individual cards.

The difficulty progress bar, however, could be mistaken for overall completion.

(Schematic: Spells mastered 18 / 200 · Overall completion 9% · Easy 10 · Medium 7 · Hard 1 · Remaining 182)

Also make these adjustments:
- Use a consistent 28–32px size for primary statistics.
- Keep the lower dashboard split at approximately 62:38.
- Use 60px rows for recent submissions.
- Make recommended concepts clickable filters into the Grimoire.
- Turn the two additional challenges into separate clickable rows instead of one small underlined sentence.
- Keep the decorative lantern clear of the heatmap range controls.

### 7. Improve Grimoire filtering and navigation
P1 — High | Grimoire

The grouped problem catalogue is a significant improvement over the flat list. Retain the sidebar and collapsible schools.

The main remaining issue is that users may not immediately understand which combination of filters is active.

(Schematic: "Search spells or topics..." · Filters: Arrays, Unsolved, Medium · Clear all · "24 matching spells · Illustrative filter state")

Keep the desktop sidebar at 220–232px, with a 24px gutter between it and the catalogue.

Show active filters, matching result counts and a clear-all action. Make the complete topic list expandable rather than permanently showing only three topics.

When searching, automatically expand relevant groups so results are not hidden inside collapsed schools. Preserve filter state when returning from the workspace.

### 8. Refine problem rows and status indicators
P1 — High | Grimoire

The current flame and tombstone-like status icons are visually appropriate but ambiguous. A tombstone or padlock-like shape could imply a problem is locked rather than unsolved.

Status | Spell | Difficulty
(row) The Calm Gaps — Counting · Greedy · Attempted — Easy
(row) The Candle Compact — Two pointers · Solved — Easy
(row) The Brew Pace — Binary search · Not attempted — Medium

The production interface should retain its custom themed icons; the example above illustrates their intended semantic distinction.

Use 58–64px row heights, 14–15px problem titles and 13px descriptions. Keep difficulty right-aligned and the whole row clickable.

Provide accessible names and tooltips for each themed status icon. Correct tags and problem metadata must come from the real catalogue, not hard-coded mockup values.

### 9. Improve workspace space allocation
P1 — High | Workspace

The three-panel design is correct. The primary refinement is allowing developers to control how much space each panel occupies.

(Schematic: recommended default allocation at 1440px. Dashed lines represent draggable panel dividers.)

Make the left and right panels independently collapsible, and persist panel dimensions locally.

The Familiar rail should remain visible by default, but users must be able to expand the editor for long coding sessions. When collapsed, retain a small themed Familiar indicator in the toolbar.

The artwork beneath the problem statement should never reduce the space needed to read examples and constraints.

### 10. Complete execution feedback and exceptional states
P0 — Critical | All pages, especially Workspace

The proposed execution pipeline is excellent. It directly addresses the previous problem of unexplained compiling delays. However, it must represent genuine backend execution states, not simulated progress.

(Schematic: Queued → Preparing → Running → Judging · "Running tests (2 of 3)" · 1.4s · Sample 1 Passed · Sample 2 Running · Sample 3 Queued)

Design the following additional states using the approved artwork:

State | Interface treatment
Dashboard without activity | Unlit candle, invitation to practise the first spell
No matching problems | Empty grimoire, clear filters action
Loading catalogue | Skeleton rows matching the final layout
No submissions | Sleeping Familiar, invitation to run code
Wrong answer | Familiar glowers once; expected and actual output remain visible
Runtime error | Clear error message and relevant stack trace
Network failure | Retry action, preserve editor contents
Execution timeout | Explicit timeout message, retry option
Ghost Engine searching | Floating wraith, clear search status
Ghost Engine finds counterexample | One reaction, reveal the counterexample

Announce meaningful execution changes to screen readers using live regions without announcing every animation frame. Never display invented test counts, execution phases or complexity results.

### 11. Make the mobile layouts intentional
P0 — Critical | All three pages

Do not simply shrink the desktop design. Preserve its costume while adapting the interaction model.

(Mobile layout schematics for Dashboard, Grimoire, Workspace. Replace illustrative art zones with the approved animated assets.)

Viewport | Behaviour
1280px and above | Full approved desktop layouts
1024–1279px | Narrower margins, compact workspace Familiar rail
768–1023px | Stacked dashboard sections, collapsible catalogue sidebar
Below 768px | Single-column dashboard, filter drawer, tabbed workspace

On mobile, default the heatmap to three months, use 16px page padding, provide 44px touch targets and keep Run samples and Submit within a bottom action bar that respects the device safe area and virtual keyboard.

The mobile workspace should use Spell, Code, Results and Hints tabs without losing editor contents when switching between them.

The Familiar remains visible as a compact animated character that expands into its full panel when selected.

### 12. Standardise the shared component system
P2 — Polish | All three pages

The mockups are already consistent in spirit. The implementation needs to make that consistency systematic.

(Schematic: primary/secondary actions "Start practice", "Random unsolved"; difficulty indicators Easy/Medium/Hard; spacing scale 4 8 12 16 24 32 48)

Component | Specification
Main navigation | 60px high
Desktop content | Maximum 1200px
Standard section gap | 24px
Panel padding | 24px
Compact row padding | 12px 16px
Hero corner radius | 16px
Panel corner radius | 12px
Button corner radius | 6px
Standard button height | 40px
Mobile touch target | 44px
Functional icon size | 16–20px

Use the same button, filter, difficulty, verdict, tooltip and focus-state components throughout the application. Avoid independently styling each page.

## Implementation priority
Phase | Changes | Objective
1 | 1, 3, 10, 11 | Accessibility, functional reliability and responsiveness
2 | 2, 4, 5, 6 | Typography and dashboard polish
3 | 7, 8, 9 | Catalogue and workspace usability
4 | 12 | Shared design system consistency

## Final assessment
Screen | Retain approved design? | Remaining weakness
Dashboard | Yes | Spacing, progress clarity and heatmap accessibility
Grimoire | Yes | Filter discoverability and status semantics
Workspace | Yes | Resizable panels and reliable execution feedback
Halloween costume | Yes | Motion coordination and accessibility

I would not commission a v4 redesign. The approved v3 mockups should become the visual implementation reference, with these 12 refinements applied during development.

The product has found its visual identity. The objective now is to make it feel as polished in actual use as it looks in the mockups.

Review limitations: I read the supplied design brief and the relevant Counterspell design notes and agent instructions from the Obsidian vault. I reviewed the supplied static mockups, not the animated videos or running implementation. The motion timings, responsive breakpoints and pixel measurements above are proposed implementation specifications. WCAG AA compliance still requires testing the implemented interface, including keyboard navigation, actual rendered contrast, screen-reader behaviour and reduced-motion support.
