# Fidelity report: `/dashboard` against Figma 1:617

- **Figma:** file `593BAMXq6Te5OJCq2AnHJ0`, frame 1:617, component sets 1:555 (buttons), 1:572 (nav and stat headers) and 1:593 (task cards).
- **App:** `http://localhost:4201/dashboard`, English, seed data, viewport 1920×1080, measured 2026-12-06 at commit c3ec842 plus the docs in this commit.
- **Method.** A script runs in the page, calls `document.getAnimations().forEach(a => a.finish())` so no transition is mid-way, then reads `getBoundingClientRect()` and `getComputedStyle()`.
- **Tolerance.** Boxes pass within ±2px. Styles must be equal. Data values (the stat numbers, column counts and change lines) are computed and not compared.

**Result: 88 of 88 rows pass.** That is 72 element rows plus 16 consistency rows. There are also 6 priority-colour rows and 16 border-side rows, all passing.

Box columns are `x, y, width, height` in px. Rows inside a component give positions relative to the parent named in the row. A dash means not compared (content or data driven).

## 1. Full-frame audit

### Header (1:625)

| Element | Figma box | App box | Styles and content checked | Result |
|---|---|---|---|---|
| bar | 0, 0, 1920, 64 | 0, 0, 1920, 64 | bg #FFFFFF; shadow 0 2px 2px rgba(0,0,0,.08) | pass |
| logo group | 24, 16, 172, 32 | 24, 16, 171.83, 32 | — | pass |
| logo tile | 24, 16, 32, 32 | 24, 16, 32, 32 | radius 8; bg #1976D2; 9px/28.8 Bold white; glyph U+1F4CB 📋 | pass |
| title | 64, 16, 132, 32 | 64, 16, 131.83, 32 | 19.1px/32 Bold #1976D2; "Task Manager" | pass |
| search box | 770, 15.5, 400, 33 | 769.92, 15.5, 400, 33 | 12.4px; border 1px #E0E0E0; radius 4; padding 8/16, so the text starts 17px in (1 border + 16); bg white; placeholder U+1F50D + " Search tasks..." in #757575 at opacity 1 | pass |
| bell button | 1744, 12, 40, 40 | 1744, 12, 40, 40 | 20px; round; transparent; glyph U+1F514 🔔 | pass |
| avatar | 1800, 12, 40, 40 | 1800, 12, 40, 40 | 15.9px/25.6 Bold white on #1976D2; round; "JD" | pass |

### Aside and navigation (1:650, set 1:572 variants 1–5)

| Element | Figma box | App box | Styles and content checked | Result |
|---|---|---|---|---|
| aside | 0, 64, 240, – | 0, 64, 240, 1016 | bg white; panel shadow; no right border | pass |
| nav Dashboard (active) | 24, 88, 192, 45 | 24, 88, 192, 45 | bg #1976D2, text white; U+1F4CA 📊 at 9px/28.8; label 13.3px/22.4 Regular | pass |
| nav Tasks | 24, 137, 192, 45 | 24, 137, 192, 45 | text #212121; U+2705 ✅ at 16px/28.8; label 13.2px | pass |
| nav Calendar | 24, 186, 192, 45 | 24, 186, 192, 45 | U+1F4C5 📅 at 9px; label 13.3px | pass |
| nav Analytics | 24, 235, 192, 45 | 24, 235, 192, 45 | U+1F4C8 📈 at 9px; label 13px | pass |
| nav Team | 24, 284, 192, 45 | 24, 284, 192, 45 | U+1F465 👥 at 9px; label 13.3px | pass |
| nav Settings | 24, 333, 192, 45 | 24, 333, 192, 45 | U+2699 U+FE0F ⚙️ at 15px; label 13px | pass |
| sidebar "+ New Task" | 24, 430, 192, 32 | 24, 430, 192, 32 | 12.9px Medium white on #1976D2; radius 4; "+ New Task" | pass |

Every nav row was also checked for:
- padding 8 / 16 / 16 and radius 4;
- the glyph at item x + 16;
- an 8px gap between glyph and label;
- glyph and label centred vertically in the 45px row (within 0.6px).

All six rows pass.

### Stat cards (1:687, 1:700, 1:711, 1:722; headers from set 1:572 variants 6–9)

One presentational `StatCard` component (icon, label, value, change, tone) is used four times. Every card is 386 × 176.81 against Figma's 386 × 176.77. Each card has radius 8, shadow `0 4px 4px rgba(0,0,0,.12)`, a white fill and no border.

| Card | Card x | Header row (in card) | Glyph | Label | Value | Change | Result |
|---|---|---|---|---|---|---|---|
| Total Tasks | 272 | 24, 23, 338, 38.41 | U+1F4CA 📊 12px/38.4 | 12.9px/22.4 #757575 | 29.8px/51.2 Bold #212121 at y 77.41 | 11.3px/19.2 #388E3C at y 132.61 | pass |
| Completed | 682 | 24, 23, 338, 38.41 | U+2705 ✅ 21px/38.4 | 13.1px | 27px | 10.9px #388E3C | pass |
| In Progress | 1092 | 24, 23, 338, 38.41 | U+1F504 🔄 12px/38.4 | 13.5px | 27.3px | 11.4px #757575 | pass |
| Overdue | 1502 | 24, 23, 338, 38.41 | U+26A0 U+FE0F ⚠️ 24px/38.4 | 13.3px | 28px | 10.9px #D32F2F | pass |
| Row | 272, 96, 1616 wide | — | — | — | — | Gaps are all 24, and the outer edges line up with the board columns | pass |

Figma's values for the header row are 24, 23, 338, 38.4, the value sits at y 77.39 and the change line at y 132.58. All are within 0.03px. Figma defines no hover for stat cards, and the app adds none.

### Filter bar (1:733)

| Element | Figma box | App box | Styles checked | Result |
|---|---|---|---|---|
| bar (one row) | 272, 304.77, 1616, 57 | 272, 304.81, 1616, 57 | padding 16/16/8; radius 8; panel shadow; white | pass |
| chip All (active) | 16, 16.5, 48, 32 | 16, 16.5, 47.98, 32 | 13.6px; white on #1976D2; padding 8/16; radius 4 | pass |
| chip To Do | 72, 16.5, 69, 32 | 71.98, 16.5, 68.84, 32 | 13.3px; black on transparent | pass |
| chip In Progress | 149, 16.5, 103, 32 | 148.83, 16.5, 103.17, 32 | 13.3px | pass |
| chip Done | 260, 16.5, 66, 32 | 260, 16.5, 65.19, 32 | 13.3px | pass |
| Priority trigger | –, 16, 88, 33 | 1279.56, 16, 88, 33 | 14px; border 1px #E0E0E0; radius 4; "Priority ▾" (U+25BE) | pass |
| Assignee trigger (the app's twin of Priority) | –, 16, –, 33 | 1375.56, 16, 110.66, 33 | same as Priority; 8px after it | pass |
| "+ New Task" | 1493.47, 16.5, 118.27, 32 | 1494.22, 16.5, 117.53, 32 | 12.9px Medium white on #1976D2; 8px after the triggers; right inset 4.26 | pass |

### Board (1:751; columns 1:753, 1:845, 1:914)

| Element | Figma box | App box | Styles checked | Result |
|---|---|---|---|---|
| column To Do | 272, 393.77, 522.66, – | 272, 393.81, 522.66, 1556.27 | padding 16; radius 8; panel shadow; white | pass |
| column In Progress | 818.66, 393.77, 522.67, – | 818.66, 393.81, 522.67, 1556.27 | same | pass |
| column Done | 1365.33, 393.77, 522.67, – | 1365.33, 393.81, 522.67, 1556.27 | same | pass |
| headers (×3, in column) | 16, 16, 490.66, 33.19 | 16, 16, 490.66, 33.19 | bottom border 2px #E0E0E0; padding-bottom 8 | pass |
| titles (×3, in header) | 0, 0.1, 47 / 99 / 42, 23 | 0, 0.39, 46.41 / 99.02 / 42.08, 22.41 | 14px/22.4 Bold uppercase; letter-spacing 0.5px; #212121 | pass |
| count badges (×3, in header) | 460.66, 0, 30, 23.19 | 460.66, 0.39, 30, 22.39 | 10.3 / 10.5 / 10.1px Bold; line-height 19.2; bg #E0E0E0; radius 12 | pass |
| first card (in column) | 16, 65.18, 490.66, – | 16, 65.19, 490.66, 229.27 | cards are 16 apart in all three columns | pass |

### Task cards (set 1:593, 17 seed cards)

Each card was checked for:
- **Size:** width 490.66; height 229.27, or 248.75 against Figma's 248.77 for a two-line description.
- **Shape:** radius 8; no shadow at rest.
- **Badge:** at 16, 16, height 25.6.
- **Kebab:** ⋮ U+22EE, 18px, #757575, right inset 16, top 16, height 28.8.
- **Text rows:** title at y 51.8; description at y 76.39; meta at y 110.89 (130.39 with two description lines); divider at y 170.27 (189.77).
- **Avatar:** 24 × 24 at x 16.
- **Due glyph:** ⚠️ U+26A0 U+FE0F when overdue, otherwise 📅 U+1F4C5 or ✅ U+2705.

| Card (priority, state) | App position | Border and fill | Result |
|---|---|---|---|
| Prepare Q4 budget report (High, overdue) | 288, 459 | overdue: 1px #E0E0E0 on top, right and bottom; 4px #D32F2F on the left; fill #FFEBEE | pass |
| Review client feedback (Medium, overdue) | 288, 704.27 | overdue | pass |
| Design new homepage layout (High; two-line description) | 288, 949.53 | default: 1px #E0E0E0 on all sides; fill white | pass |
| Update documentation (Medium) | 288, 1214.28 | default | pass |
| Organize team meeting (Low) | 288, 1459.55 | default | pass |
| Fix responsive design issues (High) | 288, 1704.81 | default | pass |
| Update payment gateway integration (High, overdue) | 834.66, 459 | overdue | pass |
| Implement user authentication (High) | 834.66, 704.27 | default | pass |
| Optimize database queries (Medium) | 834.66, 949.53 | default | pass |
| Create API endpoints (High) | 834.66, 1194.8 | default | pass |
| Add dark mode support (Medium) | 834.66, 1440.06 | default | pass |
| Fix critical login bug (High) | 1381.33, 459 | default | pass |
| Setup CI/CD pipeline (Medium) | 1381.33, 704.27 | default | pass |
| Write unit tests (High) | 1381.33, 949.53 | default | pass |
| Refactor payment module (Medium) | 1381.33, 1194.8 | default | pass |
| Security audit (High) | 1381.33, 1440.06 | default | pass |
| Update dependencies (Low) | 1381.33, 1685.33 | default | pass |

## 2. Border sides

Each card's computed border on all four sides, against Figma's rendered symbols. V1 and V5 are the overdue cards; V2, V3 and V4 are the High, Medium and Low cards that are not overdue.

| Card | Side | Figma | App | Result |
|---|---|---|---|---|
| Overdue (Prepare Q4 budget report) | top | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Overdue (Prepare Q4 budget report) | right | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Overdue (Prepare Q4 budget report) | bottom | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Overdue (Prepare Q4 budget report) | left | 4px #D32F2F | 4px #D32F2F | pass |
| High, not overdue (Design new homepage layout) | top | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| High, not overdue (Design new homepage layout) | right | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| High, not overdue (Design new homepage layout) | bottom | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| High, not overdue (Design new homepage layout) | left | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Medium, not overdue (Update documentation) | top | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Medium, not overdue (Update documentation) | right | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Medium, not overdue (Update documentation) | bottom | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Medium, not overdue (Update documentation) | left | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Low, not overdue (Organize team meeting) | top | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Low, not overdue (Organize team meeting) | right | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Low, not overdue (Organize team meeting) | bottom | 1px #E0E0E0 | 1px #E0E0E0 | pass |
| Low, not overdue (Organize team meeting) | left | 1px #E0E0E0 | 1px #E0E0E0 | pass |

**Notes:**
- **Where the red comes from.** The red stripe belongs to the overdue state, not to High priority. In Figma, V2, V6 and V8 are High with the plain grey border. In the seed data "Review client feedback" is Medium and overdue, so it is the one Medium card with the red stripe.
- **Implementation.** `.card--overdue` sets `border-inline-start: 4px` in `--tms-color-danger` and keeps `--tms-color-border` on the other three sides. Because it uses the inline-start edge, the stripe moves to the right in Arabic.
- **Hover.** On hover the whole border takes the card's accent colour, which is red for overdue cards (the Figma hover symbols).

## 3. Priority colours

Tokens: `--tms-priority-{high,medium,low}-{fg,bg}` in `src/styles/_tokens.scss`.

| Priority | Element | Figma hex | Computed hex | Result |
|---|---|---|---|---|
| High | badge text | #D32F2F | #D32F2F | pass |
| High | badge fill | #FFEBEE | #FFEBEE | pass |
| Medium | badge text | #F57C00 | #F57C00 | pass |
| Medium | badge fill | #FFF3E0 | #FFF3E0 | pass |
| Low | badge text | #388E3C | #388E3C | pass |
| Low | badge fill | #FFF3E0 | #FFF3E0 | pass |

No priority uses red apart from High. Low uses the Medium fill, as in Figma. None of the darkened colours from DESIGN §8.1 remain on any element Figma shows.

## 4. Icon inventory

Every glyph comes from `ICONS` in `src/app/shared/ui/icon/icons.ts`, written as escaped code points. `icon.spec.ts` asserts the code-point table. A grep over `src/app` for emoji outside `icons.ts` returns nothing; the only other non-ASCII symbol is a "→" in a code comment.

| Location | Figma node | Figma char | Figma code points | Registry key | Registry code points | Match |
|---|---|---|---|---|---|---|
| Header logo tile | 1:629 | 📋 | U+1F4CB | `logo` | U+1F4CB | yes |
| Search placeholder | 1:637 | 🔍 | U+1F50D | `search` | U+1F50D | yes |
| Header bell | 1:640 | 🔔 | U+1F514 | `bell` | U+1F514 | yes |
| Nav Dashboard, Total Tasks stat, Team Open tasks stat, member card To Do count | 1:138, 1:108 | 📊 | U+1F4CA | `dashboard` | U+1F4CA | yes |
| Nav Tasks, Completed stat, completed due line, Team Completed stat, member card Done count | 1:59, 1:118 | ✅ | U+2705 | `done` | U+2705 | yes |
| Nav Calendar, due line | 1:71, 1:422 | 📅 | U+1F4C5 | `calendar` | U+1F4C5 | yes |
| Nav Analytics | 1:82 | 📈 | U+1F4C8 | `analytics` | U+1F4C8 | yes |
| Nav Team, Team members stat, Team panel header | 1:92 | 👥 | U+1F465 | `team` | U+1F465 | yes |
| Nav Settings | 1:103 | ⚙️ | U+2699 U+FE0F | `settings` | U+2699 U+FE0F | yes |
| In Progress stat, member card In Progress count | 1:125 | 🔄 | U+1F504 | `inProgress` | U+1F504 | yes |
| Overdue stat, overdue due line, Team Overdue stat, member card Overdue count | 1:131, 1:195 | ⚠️ | U+26A0 U+FE0F | `warning` | U+26A0 U+FE0F | yes |
| Card kebab | 1:188 | ⋮ | U+22EE | `kebab` | U+22EE | yes |
| Priority dropdown caret | 1:34 | ▾ | U+25BE | `caret` | U+25BE | yes |

- `<app-icon name>` renders the glyph with `aria-hidden="true"` and the stack `"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`. Sizes come from the `--tms-*` tokens of the place where the icon is used.
- Figma draws the stat ⚠️ as a grey monochrome glyph. The app sends the same characters, which most emoji fonts draw in colour.
- The Team page has no frame in Figma, so it adds no glyph. Its stat row, the header of its panel and the counts of its member cards use the glyphs above, in the places the table names. To Do has no stat card of its own, so its count wears the Total Tasks glyph, as the Open tasks card of the page does. The counts take the glyph size and the label size of the stat card of the same name (12, 12, 21 and 24px), and the row's line height of 22.4px instead of the stat header's 38.4px, so that four rows do not stand as tall as four headers.
- Controls that Figma doesn't show use inline SVGs: hamburger, close, back, filter, add (FAB) and the phone search.
- The Material Symbols font is removed.

## 5. Consistency

Elements that repeat must compute identical styles. Lengths are rounded to 0.1px, because the columns split 1568px as 522.66 / 522.67 / 522.67.

| Group | Count | Properties compared | Result |
|---|---|---|---|
| nav items | 6 | height (all 45), padding ×4, radius, gap | pass |
| nav labels | 6 | line-height, weight, family | pass |
| icons (`app-icon`) | 29 | family, style, vertical-align | pass |
| stat cards | 4 | width, height, padding, radius, shadow, fill | pass |
| status chips | 4 | height, padding, radius, line-height | pass |
| dropdown triggers | 2 | height, border width and colour, radius, font-size, padding | pass |
| primary buttons (aside, filter bar) | 2 | height, radius, font-size, weight, fill | pass |
| columns | 3 | padding, radius, shadow | pass |
| column headers | 3 | height, bottom border, padding | pass |
| count badges | 3 | width, height, radius, padding, line-height | pass |
| cards, default | 14 | borders, radius, padding, fill, width | pass |
| cards, overdue | 3 | borders, radius, padding, fill, width | pass |
| card content inset 16 | 17 | title x offset | pass |
| priority badges | 17 | height, padding, radius, weight, line-height, case | pass |
| kebab triggers | 17 | size, line-height, colour; glyph U+22EE | pass |
| card avatars | 17 | size, radius, fill | pass |

## 6. Hover

Each hover was compared with the hover symbols in sets 1:555, 1:572 and 1:593.

| Element | Figma hover | App hover | Result |
|---|---|---|---|
| Icon button (bell) | fill rgba(0,0,0,.05) | same | pass |
| Inactive nav item | fill rgba(0,0,0,.05) | same | pass |
| Inactive chip | fill rgba(0,0,0,.05) | same | pass |
| Primary buttons (aside, filter bar) | fill #1565C0 | same | pass |
| Card To Do (V2–V4) | border #1976D2; shadow 0 8px 10px rgba(25,118,210,.25) | same | pass |
| Card In Progress (V6, V7) | border #FF6F00; shadow rgba(255,111,0,.25) | same | pass |
| Card Done (V8, V9) | border #388E3C; shadow rgba(56,142,60,.25) | same | pass |
| Card overdue (V1, V5) | border #D32F2F on all sides; shadow rgba(211,47,47,.3) | same | pass |

Figma defines no hover for the active nav item, the active chip, the dropdowns, stat cards, column headers, the search field, avatars or the kebab. The app adds none.

## 7. Responsive (no Figma frames below 1280px)

Checked at 375 and 768px wide, in English and in Arabic (`dir="rtl"`):
- **Horizontal scroll:** `scrollWidth − clientWidth` is 0 on the page.
- **Out-of-viewport elements:** only CDK's 1px visually-hidden live regions.
- **Task table:** scrolls inside its own container.
- **Layout:** on the phone, the board shows one column chosen by the chips, the filters sit in a bottom sheet and New Task is a floating button. The tablet columns snap-scroll.
- **Arabic:** the overdue stripe moves to the right edge.

## 8. End to end

1. Create "Fidelity E2E task" through the form dialog. Every field renders and validates; the snackbar shows "Created …".
2. Drag it to Done. Its status is saved as `done`.
3. Delete it via ⋮ → Delete → confirm. The snackbar shows "Deleted …" and the card is gone.

## 9. Gaps: areas of 1:617 not built

None. The frame's metadata holds only the header, the aside (6 nav items and the button), 4 stat cards, the filter bar and the 3 board columns. The body is duplicated as 1:648 and 5020:221. There are no charts, activity feed, team panel or footer in the frame.

Extras the app adds where Figma is silent:
- the Assignee trigger;
- loading, empty and error states;
- focus rings;
- the responsive layouts;
- the Arabic locale.

## 10. Open points for the owner

1. **"High priority has a left red stripe."** Figma does not do this. The stripe marks overdue cards. V1 and V5 are overdue and happen to be High; V2, V6 and V8 are High with a grey border. The app follows Figma.
2. **"Overdue: red left border only, no border on the other sides."** Figma's rendered pixels show 1px #E0E0E0 on top, right and bottom. Its generated code even says red on every side. The app follows the pixels: grey on three sides plus the red stripe. Removing the other three sides is a one-line change (`border-block: none; border-inline-end: none` on `.card--overdue`). It would make overdue cards 1px narrower inside than the others, and it needs the owner's ruling.
3. **Monochrome ⚠️.** In the Overdue stat header Figma shows a grey monochrome glyph. The app sends the same characters, and most emoji fonts draw them in colour.
4. **Screenshots.** The side-by-side High, Medium and Low captures were checked in the browser pane against Figma's V2, V3 and V4 renders, but the pane can't save images to disk, so they are not committed. The computed tables in §2 and §3 are the evidence.
