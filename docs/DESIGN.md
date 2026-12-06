# Luftburn TMS: design spec

Extracted from Figma file `593BAMXq6Te5OJCq2AnHJ0` (user-owned copy) with the Figma MCP tools `get_design_context`, `get_variable_defs`, `get_metadata` and `get_screenshot`. Target stack: Angular 21, Angular Material, SCSS. This file holds values and rules only; it contains no component code.

Conventions: px unless stated. Colors are hex or rgba. Font family is Inter. The CSS custom property names (`--tms-*`) are proposed here because the file defines none; the Figma variable name is listed beside each one. Figma node IDs are in parentheses.

## 0. Sources and scope

| Figma node | Content | Screenshot |
|---|---|---|
| 1:617 | Full desktop overview, frame 1920 x 1491.53 | `docs/design/overview.png` (existing) |
| 1:555 | Component set 1: icon button, sidebar button, filter chips, Priority dropdown, primary button. Variants 1 to 6, each default and hover | `docs/design/component-set-1-buttons.png` (474 x 582) |
| 1:572 | Component set 2: nav items (variants 1 to 5, default and hover), active nav (variant 10), stat-card headers (variants 6 to 9) | `docs/design/component-set-2-nav-stat-headers.png` (766 x 780) |
| 1:593 | Component set 3: task card, variants 1 to 9, default and hover (18 symbols) | `docs/design/component-set-3-task-cards.png` (1152 x 2899) |

Limits of the source:
- One desktop frame (1920 px wide). No tablet or mobile frames, so responsive behavior is not specified.
- No image or SVG assets. Every icon is an emoji or symbol character in a text node (section 5).
- No motion data. Transitions and durations are not specified.
- Absent from the file: focus, pressed, disabled, error, empty and loading states; hover or focus for the search input, avatars, column headers and count badges; any menu opened by the kebab or the Priority dropdown.
- Some values are non-integers. They are recorded as exported (section 6).

## 1. Design tokens

### 1.1 Color

| CSS custom property | Value | Figma variable (name) | Used for |
|---|---|---|---|
| `--tms-color-primary` | `#1976D2` | `color/azure/46` (Denim) | primary buttons, active nav fill, logo tile, avatars, logo title, card hover border V2 to V4 |
| `--tms-color-primary-hover` | `#1565C0` | `color/azure/42` (no style name) | hover fill of the sidebar and filter-bar primary buttons |
| `--tms-color-text` | `#212121` | `color/grey/13` (Mine Shaft) | titles, body text, nav and stat values, names |
| `--tms-color-text-muted` | `#757575` | `color/grey/46` (Boulder) | descriptions, meta rows, tags, kebab, stat-card headers, search placeholder |
| `--tms-color-border` | `#E0E0E0` | `color/grey/88` (Alto) | borders, dividers, column header underline, count badge fill |
| `--tms-color-surface` | `#FFFFFF` | `color/white/solid` (White) | header, aside, panels, cards, search input |
| `--tms-color-black` | `#000000` | `color/black/solid` (Black) | inactive chip text, Priority dropdown text, bell glyph |
| `--tms-color-page-bg` | `#F5F7FA` | `color/grey/97` | page background |
| `--tms-color-success` | `#388E3C` | `color/green/39` (Apple) | "+12 this week", "+8 today", Low priority text, V8 and V9 hover border |
| `--tms-color-danger` | `#D32F2F` | `color/red/51` (Persian Red) | High priority text, overdue border, "+3 today", V1 and V5 hover shadow |
| `--tms-color-danger-bg` | `#FFEBEE` | `color/grey/96` (Lavender blush) | High badge fill, overdue card fill |
| `--tms-color-warning` | `#F57C00` | `color/orange/48` (Gold Drop) | Medium priority text |
| `--tms-color-warning-bg` | `#FFF3E0` | `color/grey/94` (Sazerac, Panache) | Medium badge fill, Low badge fill |
| `--tms-color-orange-strong` | `#FF6F00` | `color/orange/50` (Blaze Orange) | V6 and V7 hover border only |
| `--tms-color-hover-overlay` | `rgba(0, 0, 0, 0.05)` | `color/black/-5%` (Black 5%) | hover fill of icon button, inactive chips, nav items |

`#1976D2` also appears as the literal `#1976d2` on some nodes (sidebar button, active nav, chips). Same value.

### 1.2 Typography

| CSS custom property | Value | Figma variable |
|---|---|---|
| `--tms-font-family` | `Inter` (no fallback stack in file) | `font family/Font 1` |
| `--tms-font-weight-regular` | 400 | `font weight/400` |
| `--tms-font-weight-medium` | 500 | `font weight/500` |
| `--tms-font-weight-bold` | 700 | `font weight/700` |
| `--tms-font-size-10` | 10px | `font size/10` |
| `--tms-font-size-11` | 11px | `font size/11` |
| `--tms-font-size-12` | 12px | `font size/12` |
| `--tms-font-size-14` | 14px | `font size/14` |
| `--tms-font-size-18` | 18px | `font size/18` |
| `--tms-font-size-24` | 24px | `font size/24` |
| `--tms-line-height-16` | 16px | `line height/16` |
| `--tms-line-height-17-6` | 17.6px | `line height/17_6` |
| `--tms-line-height-19-2` | 19.2px | `line height/19_2` |
| `--tms-line-height-19-5` | 19.5px | `line height/19_5` |
| `--tms-line-height-19-6` | 19.6px | `line height/19_6` |
| `--tms-line-height-22-4` | 22.4px | `line height/22_4` |
| `--tms-line-height-25-6` | 25.6px | `line height/25_6` |
| `--tms-line-height-28-8` | 28.8px | `line height/28_8` |
| `--tms-line-height-32` | 32px | `line height/32` |
| `--tms-line-height-38-4` | 38.4px | `line height/38_4` |
| `--tms-line-height-51-2` | 51.2px | `line height/51_2` |
| `--tms-letter-spacing-wide` | 0.5px | `letter spacing/0_5` (column titles only) |

Line height `normal` applies to buttons, chips, the search input and the Priority dropdown.

Weights: Bold 700 for logo title, card titles, priority and count badges, column titles, avatar initials, stat values. Medium 500 only for the two "+ New Task" labels. Regular 400 for everything else.

Every text size in the file, in px: 9, 9.4, 10, 10.1, 10.3, 10.5, 10.7, 10.8, 10.9, 11, 11.1, 11.3, 11.4, 11.6, 11.8, 12, 12.1, 12.2, 12.4, 12.9, 13, 13.1, 13.2, 13.3, 13.5, 13.6, 13.9, 14, 15, 15.9, 16, 18, 19.1, 20, 21, 24, 27, 27.3, 28, 29.8. Each component in section 3 gives the size it uses.

### 1.3 Spacing

| CSS custom property | Value | Figma variable |
|---|---|---|
| `--tms-space-3` | 3px | `item spacing/3` |
| `--tms-space-4` | 4px | `stroke weight/4` (used as gap) |
| `--tms-space-8` | 8px | `item spacing/8` |
| `--tms-space-16` | 16px | `line height/16` (used as gap) |
| `--tms-space-24` | 24px | `font size/24` (used as gap) |
| `--tms-space-32` | 32px | `line height/32` (used as gap) |
| `--tms-space-52` | 52px | `item spacing/52` |

One-off values used without a token: 9px and 17px (search and dropdown padding), 22.63px and 22.64px (primary button padding), 10px (column header bottom padding). Figma also holds computed one-off gaps (`item spacing/574`, `item spacing/1071_47`, `item spacing/405_66`, and others). They are not tokens; their effect is recorded in sections 2 and 3.

### 1.4 Radius

| CSS custom property | Value | Used for |
|---|---|---|
| `--tms-radius-sm` | 4px | chips, buttons, nav items, search input, Priority dropdown, priority badges |
| `--tms-radius-md` | 8px | task cards, columns, filter bar, stat cards, logo tile |
| `--tms-radius-pill` | 12px | count badges; 24px assignee avatars (render as circles) |
| `--tms-radius-circle` | 20px | 40px icon button and 40px header avatar (render as circles) |

### 1.5 Border width

| CSS custom property | Value | Used for |
|---|---|---|
| `--tms-border-width` | 1px | card borders, search input, Priority dropdown, dividers |
| `--tms-border-width-header` | 2px | column header underline |
| `--tms-border-width-accent` | 4px | left border of overdue cards |

### 1.6 Shadow

Figma stores these as drop shadows; the generated code applies them as `drop-shadow()` filters. The box-shadow strings below use the same x, y, blur and color, with spread 0.

| CSS custom property | box-shadow | Applied to |
|---|---|---|
| `--tms-shadow-panel` | `0 2px 2px rgba(0, 0, 0, 0.08)` | header, aside, filter bar, columns |
| `--tms-shadow-stat` | `0 4px 4px rgba(0, 0, 0, 0.12)` | stat cards |
| `--tms-shadow-hover-primary` | `0 8px 10px rgba(25, 118, 210, 0.25)` | task card hover, V2, V3, V4 |
| `--tms-shadow-hover-orange` | `0 8px 10px rgba(255, 111, 0, 0.25)` | task card hover, V6, V7 |
| `--tms-shadow-hover-success` | `0 8px 10px rgba(56, 142, 60, 0.25)` | task card hover, V8, V9 |
| `--tms-shadow-hover-danger` | `0 8px 10px rgba(211, 47, 47, 0.3)` | task card hover, V1, V5 |

No shadow on default cards, buttons, chips, nav items or badges.

## 2. Layout

Frame 1:617 is 1920 wide: header 64 + body 1427.53.

| Region (node) | Position and size | Rules |
|---|---|---|
| Header (1:625) | y 0, h 64, w 1920 | padding 0 24px; surface; `--tms-shadow-panel`; sticky top; z-index 2; items centered |
| Logo group (1:627) | x 24, y 16, w 172, h 32 | tile 32 + gap 8 + title |
| Search (1:635) | x 770, y 15.5, w 400, h 33 | |
| Header actions (1:639) | x 1744, y 12, w 96, h 40 | bell 40 + gap 16 + avatar 40; right edge at x 1840 (section 6) |
| Body (1:648) | y 64, h 1427.53 | min-height 1136; z-index 1 |
| Aside (1:650) | x 0, w 240, h 1427.53 | padding 24; column flex; gap 52; surface; `--tms-shadow-panel` |
| Nav (1:652) | aside x 24, y 24; w 192, h 290 | six items, pitch 49 (item h 45, gap 4) |
| Sidebar button (1:683) | aside x 24, y 366; w 192, h 32 | |
| Main (1:685) | x 240, w 1680 | padding 32; column flex; gap 32; overflow auto |
| Stat row (1:686) | main x 32, y 32; w 1616, h 176.77 | four cards 386 wide, gap 24 |
| Filter bar (1:733) | main x 32, y 240.77; w 1616, h 57 | padding 16 16 8; radius 8; surface; `--tms-shadow-panel` |
| Board (1:750) | main x 32, y 329.77; w 1616, h 1065.76 | three columns, gap 24; columns equal height |
| Column (1:751, 1:844, 1:913) | board x 0, 546.66, 1093.33; w 522.67 (To Do 522.66) | padding 16; gap 16; radius 8; surface; `--tms-shadow-panel` |
| Column header (1:753, 1:845, 1:914) | h 33.19 including border | section 3.11 |
| Card list (1:763, 1:852, 1:921) | top 65.18 inside column; gap 16; min-height 400 | |
| Task card (1:764 to 1:942) | w 490.67; h 229.27 (248.77 for V2) | section 3.12 |

Stat cards sit at x 0, 410, 820 and 1230 inside the stat row.

## 3. Components

### 3.1 Header (1:625)
- Height 64; padding 0 24px; background `--tms-color-surface`; `--tms-shadow-panel`; sticky top; z-index 2; items centered.
- Logo tile (1:628): 32 x 32; radius 8px; background `--tms-color-primary`; glyph 📋 at 9px, Bold, `--tms-color-surface`, line-height 28.8px; padding-top 1.09px, padding-bottom 1.91px.
- Title (1:632): "Task Manager"; Bold 19.1px; line-height 32px; color `--tms-color-primary`; no wrap; 8px right of the tile.

### 3.2 Search input (1:635; text 1:637)
- 400 x 33; background `--tms-color-surface`; border 1px solid `--tms-color-border`; radius 4px; padding 9px 17px; overflow hidden.
- Text "🔍 Search tasks...": Regular 12.4px; line-height normal; color `--tms-color-text-muted`.
- No hover, focus or filled states in the file.

### 3.3 Icon button (set 1 variant 1: default 1:12, hover 1:3; header bell instance 1:640)
- 40 x 40; radius 20px; padding-top 8.5px, padding-bottom 9.5px; content centered.
- Glyph 🔔: Regular, color `--tms-color-black`, line-height normal. Size 20px in the header (instance override; the symbol default is 10px).
- Default: no fill, no border.
- Hover (1:3): background `--tms-color-hover-overlay`. Nothing else changes.

### 3.4 Avatar
- Header avatar (1:644): 40 x 40; radius 20px; background `--tms-color-primary`; initials "JD" Bold 15.9px, `--tms-color-surface`, line-height 25.6px; padding-top 6.7px, padding-bottom 7.3px; centered.
- Assignee avatar (task card): 24 x 24; radius 12px; background `--tms-color-primary`; initials Bold 10px, `--tms-color-surface`, line-height 16px; padding-top 3.5px, padding-bottom 4.5px; centered. "MJ" uses 9.4px.
- No hover states.

### 3.5 Nav item (set 2; overview 1:653, 1:658, 1:663, 1:668, 1:673, 1:678)
- Row; centered; gap 8px; padding 8px 16px; radius 4px; width 192 (fills the nav). Height about 44.8px (8 + 28.8 + 8); metadata gives 45.
- Icon: emoji, line-height 28.8px. Label: Regular, line-height 22.4px.

| State (symbol) | Label | Icon | Icon size | Label size | Label color | Fill |
|---|---|---|---|---|---|---|
| Active, variant 10 (1:136) | Dashboard | 📊 | 9px | 13.3px | `--tms-color-surface` | `--tms-color-primary` |
| Inactive, variant 1 (1:57) | Tasks | ✅ | 16px | 13.2px | `--tms-color-text` | none |
| Inactive, variant 2 (1:69) | Calendar | 📅 | 9px | 13.3px | `--tms-color-text` | none |
| Inactive, variant 3 (1:80) | Analytics | 📈 | 9px | 13px | `--tms-color-text` | none |
| Inactive, variant 4 (1:90) | Team | 👥 | 9px | 13.3px | `--tms-color-text` | none |
| Inactive, variant 5 (1:101) | Settings | ⚙️ | 15px | 13px | `--tms-color-text` | none |
| Hover, variants 1 to 5 (1:45, 1:62, 1:74, 1:85, 1:95) | as inactive | as inactive | as inactive | as inactive | as inactive | `--tms-color-hover-overlay` |

- Gap 4px between items. The active item has no hover symbol.

### 3.6 Sidebar "+ New Task" (set 1 variant 2: default 1:22, hover 1:14; overview 1:683)
- Size 192 x 32 in the overview (symbol 192 x 29). Radius 4px; padding 8px 16px; background `--tms-color-primary`; content centered.
- Label "+ New Task": Medium 12.9px, `--tms-color-surface`, line-height normal.
- Hover (1:14): background `--tms-color-primary-hover`. Label unchanged.
- Sits 52px below the nav.

### 3.7 Stat card (overview 1:687, 1:700, 1:711, 1:722; headers from set 2 variants 6 to 9: 1:106, 1:116, 1:123, 1:129, default only)
- Card: 386 x 176.77; radius 8px; background `--tms-color-surface`; `--tms-shadow-stat`; no border.
- Header (absolute; left 24, right 24, top 23): row, gap 8px, centered. Label line-height 22.4px, color `--tms-color-text-muted`, Regular. Icon line-height 38.4px, color `--tms-color-text-muted`.
- Value (absolute; left 24, right 24, top 77.39): Bold, line-height 51.2px, color `--tms-color-text`.
- Delta (absolute; left 24, right 24, top 132.58): Regular, line-height 19.2px.

| Card (variant) | Icon | Icon size | Label | Label size | Value | Value size | Delta | Delta size | Delta color |
|---|---|---|---|---|---|---|---|---|---|
| Total Tasks (6) | 📊 | 12px | Total Tasks | 12.9px | 156 | 29.8px | +12 this week | 11.3px | `--tms-color-success` |
| Completed (7) | ✅ | 21px | Completed | 13.1px | 89 | 27px | +8 today | 10.9px | `--tms-color-success` |
| In Progress (8) | 🔄 | 12px | In Progress | 13.5px | 42 | 27.3px | Same as yesterday | 11.4px | `--tms-color-text-muted` |
| Overdue (9) | ⚠️ | 24px | Overdue | 13.3px | 25 | 28px | +3 today | 10.9px | `--tms-color-danger` |

### 3.8 Status filter chips (set 1 variant 3 active: 1:26; variant 4 inactive: 1:32 default, 1:29 hover; overview group 1:735)
- Chip: padding 8px 16px; radius 4px; height 32 in the overview (symbol 29); content centered; line-height normal. Group gap 8px; group at x 16, y 16.5 inside the filter bar.

| Chip (overview node) | Width | Fill | Label | Size | Color |
|---|---|---|---|---|---|
| All, active (1:736) | 48 | `--tms-color-primary` | All | 13.6px Regular | `--tms-color-surface` |
| To Do (1:738) | 69 | none | To Do | 13.3px Regular | `--tms-color-black` |
| In Progress (1:740) | 103 | none | In Progress | 13.3px Regular | `--tms-color-black` |
| Done (1:742) | 66 | none | Done | 13.3px Regular | `--tms-color-black` |

- Hover on inactive chips (1:29): fill `--tms-color-hover-overlay`; label unchanged. The file has no hover symbol for the active chip and no other selected style.

### 3.9 Priority dropdown (set 1 variant 5: 1:34; overview 1:745)
- 88 x 33 in the overview (symbol 48 x 62 with default glyph 🔔). Fill `--tms-color-surface`; border 1px solid `--tms-color-border`; radius 4px; padding 8px 17px; centered.
- Label "Priority ▾" (▾ is U+25BE): Regular 14px; color `--tms-color-black`; line-height normal.
- No hover symbol. The menu it opens is not in the file.

### 3.10 Primary button "+ New Task" (filter bar; set 1 variant 6: default 1:43, hover 1:41; overview 1:748)
- 118.27 x 32 in the overview (symbol 58.27 x 29). Radius 4px; padding 8px 22.64px 8px 22.63px; background `--tms-color-primary`; centered.
- Label Medium 12.9px, `--tms-color-surface`, line-height normal.
- Hover (1:41): background `--tms-color-primary-hover`.
- Sits 8px right of the Priority dropdown.

### 3.11 Column header with count badge (1:753, 1:845, 1:914)
- Row; space-between; centered; padding-bottom 10px; border-bottom 2px solid `--tms-color-border`; width 490.67; height 33.19 including border (content 23.19).
- Title: "To Do", "In Progress", "Done" in source text, shown uppercase by CSS. Bold 14px; letter-spacing 0.5px; line-height 22.4px; color `--tms-color-text`.
- Count badge: fill `--tms-color-border`; radius 12px; padding 1px 8px 2.19px; width 30px; Bold; color `--tms-color-text`; line-height 19.2px. Sizes: "42" 10.3px (To Do), "25" 10.5px (In Progress), "89" 10.1px (Done).
- No hover. Counts are static text.

### 3.12 Task card (set 3, 18 symbols; overview instances in the columns)

Container:
- Width 490.67. Height 229.27; 248.77 when the description has two lines (V2 only).
- Radius 8px; position relative.
- Default: fill `--tms-color-surface`; border 1px solid `--tms-color-border`; no shadow. Applies to V2, V3, V4, V6, V7, V8, V9.
- Overdue (V1, V5): fill `--tms-color-danger-bg`; border 1px solid `--tms-color-border` on top, right and bottom, and a 4px `--tms-color-danger` stripe on the inline-start edge (`border-inline-start`). This is what Figma renders. Figma's generated code says 1px red on every side, but the rendered pixels show grey on three sides (measured on the V1 and V5 symbols, 2026-12-06).
- Priority never draws a stripe. The stripe means overdue: V2, V6 and V8 are High and have the plain grey border.
- Hover: border color and box-shadow change (section 4). Size, fill, text and positions do not change.

Vertical positions from card top (measured):
- Top row: top 16px, height 28.8px. Priority badge at left, kebab at right.
- Title: top 51.8px.
- Description: top 76.39px (76.4px in V3 and V7).
- Meta block: top 110.89px (130.39px in V2); gap 3px (2.99px in V3 and V7).
- Divider: top 170.27px (170.26px in V6 and V9; 189.76px in V2). 1px top border `--tms-color-border`.
- Divider padding-top 17px; assignee row (24px avatar) starts at 188.27px and ends at 212.27px.
- Card bottom: 17px below the avatar, at 229.27px.

Horizontal: all rows and the divider are inset 16px from both card edges.

### 3.13 Priority badge (top-left of each card)
- Padding 4px 8px; radius 4px; Bold; uppercase; line-height 17.6px; height 25.6px.

| Priority | Text color | Text size | Fill | Cards |
|---|---|---|---|---|
| High | `--tms-color-danger` | 10.8px | `--tms-color-danger-bg` | V1, V2, V5, V6, V8 |
| Medium | `--tms-color-warning` | 10.7px | `--tms-color-warning-bg` | V3, V7, V9 |
| Low | `--tms-color-success` | 11px | `--tms-color-warning-bg` | V4 |

- Low uses the Medium fill (#FFF3E0), not a green fill.
- The High fill equals the overdue card fill, so the badge has no contrast on V1 and V5.

### 3.14 Meta row 1: overdue, due and completed
- Regular; line-height 19.2px; color `--tms-color-text-muted` for all kinds. Overdue text is not red.

| Kind | Text (variant) | Size |
|---|---|---|
| Overdue | ⚠️ Overdue by 2 days (V1) | 11.4px |
| Overdue | ⚠️ Overdue by 1 day (V5) | 11.6px |
| Due | 📅 Due in 2 days (V2) | 10.5px |
| Due | 📅 Due in 5 days (V3) | 10.5px |
| Due | 📅 Due in 1 week (V4) | 10.7px |
| Due | 📅 Due in 3 days (V6) | 10.5px |
| Due | 📅 Due in 4 days (V7) | 10.5px |
| Completed | ✅ Completed today (V8) | 10.9px |
| Completed | ✅ Completed yesterday (V9) | 11.1px |

Dates and day counts are static strings.

### 3.15 Tag (meta row 2)
- Regular 12px; line-height 19.2px; color `--tms-color-text-muted`; left aligned.
- Values: V1 Finance, V2 Design, V3 Documentation, V4 Admin, V5 Backend, V6 Backend, V7 Performance, V8 Bug Fix, V9 DevOps.
- Each string begins with U+FE0F and a space. The base character is not in the export (section 5).

### 3.16 Assignee row (below the divider)
- Avatar (3.4), gap 4px, name. Name: Regular; color `--tms-color-text`; line-height 19.2px. Names include "@".

| Card | Initials (size) | Name (size) |
|---|---|---|
| V1 | SS (10px) | @Sarah (12px) |
| V2 | JD (10px) | @John (11.8px) |
| V3 | SS (10px) | @Sarah (12px) |
| V4 | MJ (9.4px) | @Mike (11.8px) |
| V5 | JD (10px) | @John (11.8px) |
| V6 | JD (10px) | @John (11.8px) |
| V7 | SS (10px) | @Sarah (12px) |
| V8 | MJ (9.4px) | @Mike (11.8px) |
| V9 | JD (10px) | @John (11.8px) |

### 3.17 Kebab menu
- Glyph ⋮ (U+22EE): Regular 18px; color `--tms-color-text-muted`; line-height 28.8px.
- Right end of the top row, inset 16px, on all nine cards. Color is unchanged on hover.
- Hover symbols position the glyph absolutely (left 449.16px to 452.17px inside the top row, box 6.22 x 29px). This differs from the default by about 3px (section 6).
- The menu it opens is not in the file.

## 4. Task card variants and hover rules

The file names the symbols only "variant=N, :hover=B". The "Inferred status" column is derived from card content.

| V | Inferred status | Priority | Title | Description | Meta row 1 | Tag | Hover border | Hover shadow |
|---|---|---|---|---|---|---|---|---|
| 1 | Overdue, open | High | Prepare Q4 budget report (13.5px) | Compile and analyze financial data for quarterly budget presentation (12.1px, 1 line) | ⚠️ Overdue by 2 days (11.4px) | Finance | stays `#D32F2F` | `0 8px 10px rgba(211, 47, 47, 0.3)` |
| 2 | Open | High | Design new homepage layout (13.6px) | Create wireframes and mockups for the new homepage redesign with modern / UI elements (12.1px, 2 paragraphs; card 248.77px) | 📅 Due in 2 days (10.5px) | Design | `#1976D2` | `0 8px 10px rgba(25, 118, 210, 0.25)` |
| 3 | Open | Medium | Update documentation (13.5px) | Review and update API documentation for v2.0 release (12.2px, 1 line) | 📅 Due in 5 days (10.5px) | Documentation | `#1976D2` | `0 8px 10px rgba(25, 118, 210, 0.25)` |
| 4 | Open | Low | Organize team meeting (13.5px) | Schedule and prepare agenda for quarterly planning session (12.2px, 1 line) | 📅 Due in 1 week (10.7px) | Admin | `#1976D2` | `0 8px 10px rgba(25, 118, 210, 0.25)` |
| 5 | Overdue, open | High | Update payment gateway integration (13.3px) | Migrate to new payment provider API and update billing logic (12.1px, 1 line) | ⚠️ Overdue by 1 day (11.6px) | Backend | stays `#D32F2F` | `0 8px 10px rgba(211, 47, 47, 0.3)` |
| 6 | Open | High | Implement user authentication (13.5px) | Add JWT-based authentication system with refresh tokens (12px, 1 line) | 📅 Due in 3 days (10.5px) | Backend | `#FF6F00` | `0 8px 10px rgba(255, 111, 0, 0.25)` |
| 7 | Open | Medium | Optimize database queries (13.5px) | Review and optimize slow queries identified in performance audit (12.1px, 1 line) | 📅 Due in 4 days (10.5px) | Performance | `#FF6F00` | `0 8px 10px rgba(255, 111, 0, 0.25)` |
| 8 | Completed | High | Fix critical login bug (13.9px) | Resolved issue preventing users from logging in on mobile devices (12.2px, 1 line) | ✅ Completed today (10.9px) | Bug Fix | `#388E3C` | `0 8px 10px rgba(56, 142, 60, 0.25)` |
| 9 | Completed | Medium | Setup CI/CD pipeline (13.5px) | Configured GitHub Actions for automated testing and deployment (12px, 1 line) | ✅ Completed yesterday (11.1px) | DevOps | `#388E3C` | `0 8px 10px rgba(56, 142, 60, 0.25)` |

Default fill and border: V1 and V5 are overdue (fill `#FFEBEE`, 1px `#E0E0E0` on top, right and bottom, 4px `#D32F2F` on the left). All other variants are white with a 1px `#E0E0E0` border on every side.

Hover rules for task cards:
1. Hover changes only the border color and adds the shadow in the table. Fill, size, text and positions stay the same.
2. Overdue cards (V1, V5) turn the whole border red (`#D32F2F`) on hover, as the hover symbols show, and add the danger shadow.
3. Non-overdue cards have one accent per variant: blue `#1976D2` for V2 to V4, orange `#FF6F00` for V6 and V7, green `#388E3C` for V8 and V9. The file gives no reason for the blue and orange split.
4. Completed cards (V8, V9) have no green fill or border in the default state. Green appears only in the hover border and shadow, and in the ✅ glyph.

Hover rules for other components:
- Transparent elements (icon button, inactive chips, inactive nav items): fill `--tms-color-hover-overlay`.
- Filled primary buttons (sidebar, filter bar): fill `--tms-color-primary-hover`.
- No hover symbol exists for: active nav item, active "All" chip, Priority dropdown, stat cards and their headers, column headers and count badges, search input, avatars, kebab.

## 5. Icons and emoji inventory

No image or SVG assets. Each icon is a text glyph in a text node, rendered by the platform emoji font (the file names no emoji font).

| Glyph | Where | Node | Size | Color |
|---|---|---|---|---|
| 📋 | Logo tile | 1:629 | 9px Bold | `--tms-color-surface` on `--tms-color-primary` |
| 🔍 | Search placeholder prefix | 1:637 | 12.4px Regular | `--tms-color-text-muted` |
| 🔔 | Header bell button | I1:640;1:13 | 20px | `--tms-color-black` |
| 📊 | Nav Dashboard (active) | I1:653;1:138 | 9px | `--tms-color-surface` |
| 📊 | Stat card Total Tasks | header of 1:687 | 12px | `--tms-color-text-muted` |
| ✅ | Nav Tasks | 1:658 | 16px | `--tms-color-text` |
| ✅ | Stat card Completed | header of 1:700 | 21px | `--tms-color-text-muted` |
| ✅ | Meta, V8 "Completed today" | I1:922;1:505 | 10.9px | `--tms-color-text-muted` |
| ✅ | Meta, V9 "Completed yesterday" | I1:942;1:546 | 11.1px | `--tms-color-text-muted` |
| 📅 | Nav Calendar | 1:663 | 9px | `--tms-color-text` |
| 📅 | Meta, V2 "Due in 2 days" | I1:784;1:239 | 10.5px | `--tms-color-text-muted` |
| 📅 | Meta, V3 "Due in 5 days" | I1:804;1:287 | 10.5px | `--tms-color-text-muted` |
| 📅 | Meta, V4 "Due in 1 week" | I1:824;1:335 | 10.7px | `--tms-color-text-muted` |
| 📅 | Meta, V6 "Due in 3 days" | I1:873;1:422 | 10.5px | `--tms-color-text-muted` |
| 📅 | Meta, V7 "Due in 4 days" | I1:893;1:463 | 10.5px | `--tms-color-text-muted` |
| 📈 | Nav Analytics | 1:668 | 9px | `--tms-color-text` |
| 👥 | Nav Team | 1:673 | 9px | `--tms-color-text` |
| ⚙️ | Nav Settings | 1:678 | 15px | `--tms-color-text` |
| 🔄 | Stat card In Progress | header of 1:711 | 12px | `--tms-color-text-muted` |
| ⚠️ | Stat card Overdue | header of 1:722 | 24px | `--tms-color-text-muted` |
| ⚠️ | Meta, V1 "Overdue by 2 days" | I1:764;1:195 | 11.4px | `--tms-color-text-muted` |
| ⚠️ | Meta, V5 "Overdue by 1 day" | I1:853;1:378 | 11.6px | `--tms-color-text-muted` |
| ⋮ | Kebab, all nine cards (V1: I1:764;1:188) | per card | 18px | `--tms-color-text-muted` |
| ▾ | Priority label (U+25BE, not emoji) | I1:745;1:38 | 14px | `--tms-color-black` |

Plain characters, not glyphs: "+" in "+ New Task" and "@" in assignee names.

Tag prefix: each tag string starts with U+FE0F and a space. The export contains no visible base character, and the screenshot shows no icon before the tags.

## 6. Source discrepancies and artifacts

1. The brief lists set 2 variant 10 as a button. In the file, variant 10 is the active nav item "Dashboard" (1:136). The "+ New Task" buttons are set 1 variant 2 (sidebar) and variant 6 (filter bar).
2. Low priority badge fill is `#FFF3E0` (the Medium fill) with green text.
3. Card title size varies: 13.3px (V5), 13.5px (V1, V3, V4, V6, V7, V9), 13.6px (V2), 13.9px (V8).
4. Card description size varies: 12px (V6, V9), 12.1px (V1, V2, V5, V7), 12.2px (V3, V4, V8). Meta row 1 sizes vary from 10.5px to 11.6px; names are 11.8px or 12px.
5. Hover accent differs by variant (section 4).
6. The header action group ends at x 1840, 80px short of the frame edge, because of a fixed 574px gap. The search input sits at x 770, not centered at 960.
7. The filter bar's right group ends at x 1611.74 of 1616 (4.26px inset), because of a fixed 1071.47px gap.
8. Task card hover symbols place the kebab absolutely (left 449.16px to 452.17px) instead of right-aligned, a shift of about 3px. The priority badge is also absolute in hover symbols.
9. Component symbols carry a default glyph of 🔔 (`text = "🔔"` in set 1); instances override it. Symbol sizes differ from overview instance sizes: chips and the sidebar button are 29px tall as symbols and 32px in the overview; the Priority symbol is 48 x 62 against an overview instance of 88 x 33. This spec uses overview instance sizes.
10. Many values are non-integers (for example 12.4, 13.3, 19.1, 22.63, 29.8). Recorded as exported.
11. Counts (42, 25, 89) and stat values (156, 89, 42, 25) are static text. "To Do" shows four cards against a count of 42.
12. Card 1:784 (V2) description is two paragraphs with an explicit break after "modern". This makes the card 248.77px tall.
13. Tag strings start with an invisible U+FE0F (section 5).

## 7. Not in the file

- Focus ring, pressed, disabled, error, empty, loading and skeleton states.
- Hover or focus for the search input, avatars, column headers, count badges, Priority dropdown, active chip, active nav item, stat cards and kebab.
- Menus opened by the kebab or the Priority dropdown.
- Tablet and mobile layouts, breakpoints.
- Motion, transitions, durations.
- Font fallback stack.
- Semantic variant property names. Symbols are named by index and hover flag only; the section 4 descriptions are inferred from content.
- Base character of the tag prefix.
- Code Connect mappings: none appeared in `get_design_context` output; not queried separately.
- Angular Material mapping: the file contains none.

---

## 8. UI rulings (UI/UX Pro Max audit, 2026-12-04)

Figma is the source of truth for the look. These rulings only fill gaps or fix accessibility failures. Each one is listed in the README under "Design deviations".

The generic UI/UX Pro Max design system (teal palette, Plus Jakarta Sans, GSAP, landing-page pattern) was **rejected** because it contradicts the Figma design. Only its UX rules are used.

### 8.1 Contrast (WCAG 2.1 AA, 4.5:1 for normal text)
Backgrounds stay as in Figma. Only text colours move to a darker shade of the same hue.

| Use | Figma | Ratio | Shipped | Ratio |
|---|---|---|---|---|
| Medium badge text on #FFF3E0 | #F57C00 | 2.47 | **#B35A00** | ≥ 4.5 |
| Low badge | #388E3C on #FFF3E0 | 3.75 | **#2E7D32 on #E8F5E9** (also fixes Low looking like Medium) | ≥ 4.5 |
| High badge / overdue text on #FFEBEE | #D32F2F | 4.36 | **#C62828** | ≥ 4.5 |
| Muted meta text on overdue card #FFEBEE | #757575 | 4.03 | **#616161** | ≥ 4.5 |
| Success delta on white | #388E3C | 4.12 | **#2E7D32** | ≥ 4.5 |
| Primary button text | white on #1976D2 | 4.60 | kept | pass |

Verify each "Shipped" ratio in a unit test of the token file (`contrast(fg,bg) >= 4.5`).

### 8.2 Icons
**Superseded by §9.** Originally: emoji are replaced with **Material Symbols Outlined** (self-hosted), matching each emoji's meaning: dashboard, task_alt, calendar_month, analytics, group, settings, search, notifications, warning, event, check_circle, more_vert, add, drag_indicator. Decorative icons get `aria-hidden="true"`. Icon-only buttons get an `aria-label` (translated).

### 8.3 Typography
- Font: **Inter**, self-hosted (`@fontsource-variable/inter`). Roboto and the Google Fonts links are removed.
- Scale: 11 (uppercase bold badges only), 12 (meta, tags, counts), 13 (chips, nav, buttons), 14 (body, card description), 15 (card title), 18, 24 (logo), 32 (stat value). Nothing below 11px; nothing below 12px unless bold uppercase.
- Unitless line heights; no fixed-height text boxes.

### 8.4 Hit targets and spacing
- Visual sizes follow Figma (32–40px). Every interactive element has a hit area of at least **24×24px** (WCAG 2.2 AA). Under `@media (pointer: coarse)` controls grow to at least **44px**, with ≥ 8px between them.
- Task cards have no fixed height (Figma's 229px is a minimum, not a fixed value).

### 8.5 States the design leaves out
- **Focus:** a 2px `outline` in primary with a 2px offset on every control (`:focus-visible`). It is never removed. Sticky header uses `scroll-padding-top: 64px`.
- **Hover:** follows Figma exactly (card: border + tinted shadow only; buttons: fill #1565C0). No translateY.
- **Pressed / disabled:** pressed is a 0.97 scale; disabled is 0.38 opacity with `cursor: not-allowed` and `aria-disabled`.
- **Loading:** skeletons with the same layout as stat cards, columns and cards; the container has `aria-busy="true"`. Shown only if loading takes more than 300ms, to avoid a flash.
- **Empty:** each column shows "No tasks" plus a "+ Add task" action. With no search results: "No tasks match '<q>'" plus "Clear filters".
- **Error:** an inline `role="alert"` banner with the message and a **Try again** button, which re-runs the httpResource.
- **Feedback:** snackbar messages for create/update/delete (4s, `aria-live="polite"`). Delete keeps the confirmation dialog the brief requires.

### 8.6 Drag-and-drop alternative (WCAG 2.5.7)
CDK drag has keyboard support, and each card's ⋮ menu also offers **Move to → To Do / In Progress / Done**, so status can change without dragging.

### 8.7 Responsive (no mobile/tablet frames in Figma; derived from desktop)
Breakpoints follow Material: `<600` phone, `600–959` tablet, `960–1279` small desktop, `≥1280` desktop (Figma).

| Area | Phone | Tablet | Small desktop | Desktop |
|---|---|---|---|---|
| Sidebar | drawer behind a hamburger (6 items is too many for bottom nav) | drawer | fixed 240px | fixed 240px |
| Header search | icon that expands to full width | 280px | 320px | 400px centred |
| Stat cards | 2×2, compact | 2×2 | 4 across | 4 across |
| Filter bar | status chips scroll sideways; Priority/Assignee move into a "Filters" bottom sheet; New Task becomes a floating action button | wraps onto 2 rows | one row | one row |
| Board | **one column at a time**, chosen by the status chips (no sideways scrolling of the page) | columns scroll sideways with scroll-snap, 85% width each | 3 columns | 3 columns |
| Main padding | 16 | 24 | 32 | 32, max width 1680 |

Body text is never below 14px on phones. Use `100dvh`, not `100vh`. There must be no horizontal page scroll at 320px.

### 8.8 Motion
- No GSAP. CSS transitions plus Angular 21 `animate.enter` / `animate.leave`.
- Durations: hover 150ms, enter 200ms ease-out (deceleration), leave 140ms ease-in, card list stagger 30ms (first 10 cards only).
- Only `transform` and `opacity` are animated. Dialogs scale from 0.96 and fade in.
- `@media (prefers-reduced-motion: reduce)` drops every duration to 0.01ms.

### 8.9 RTL (Arabic)
- Logical CSS only (`margin-inline`, `padding-inline`, `inset-inline-start`, `border-inline-start` for the overdue stripe).
- `<html lang dir>` changes with the active language. Directional icons are mirrored.
- Inter does not cover Arabic, so **Noto Sans Arabic** is self-hosted and used first under `:lang(ar)`.
- Dates and numbers use `Intl` with the active locale.

### 8.10 Charts
- Status uses a doughnut (3 slices) and priority uses a bar chart. Every slice and bar has a direct label with its value and %.
- Colours always come with text labels. Each chart has a visually hidden data table as a fallback for screen readers.

---

## 9. Decision 2026-12-06: pixel-exact Figma (supersedes the visual parts of §8)

The project owner chose **pixel-exact fidelity with no visual deviations**. Where §8 and Figma disagree on anything visible, **Figma wins**:

| §8 ruling | Now |
|---|---|
| 8.1 darker text colours | **Reverted.** Figma colours exactly (#F57C00 on #FFF3E0, #388E3C on #FFF3E0, #D32F2F on #FFEBEE, #757575 on #FFEBEE, #388E3C on white). Recorded in the README under "Known limitations": 5 colour pairs are below WCAG AA 4.5:1, a design decision kept on purpose. |
| 8.2 Material Symbols instead of emoji | **Reverted.** The emoji glyphs from Figma (📋 🔍 📊 ✅ 📅 📈 👥 ⚙️ 🔔 ⚠️ 🔄 ⋮). Decorative emoji get `aria-hidden="true"`, and icon-only buttons keep an `aria-label`. The Material Symbols font (4 MB) is removed. Controls Figma doesn't show (hamburger, close, drag handle, phone search) use small inline SVGs drawn in the same visual weight. |
| 8.3 rounded type scale, 24px logo | **Reverted.** Exact Figma sizes, weights and line heights per element (DESIGN §1/§3), including fractional px values (13.3px, 10.7px, 19.1px logo). |
| Low badge #E8F5E9 | **Reverted.** #FFF3E0 as in Figma. |
| 8.4 hit areas | Visual size stays exactly as Figma. Larger hit areas only through invisible padding or pseudo-elements, so nothing visible changes. |
| Search height 36px, field borders #757575 | **Reverted.** 33px and #E0E0E0 as in Figma. |
| Card heights | Figma heights as `min-height`, so text is never clipped; with the seed data the result matches Figma. |

**Kept, because Figma doesn't show it** (it isn't a visual deviation): focus-visible rings, keyboard support, ARIA, the loading, empty and error states, the drag-and-drop keyboard alternative, hover states from the component sets, reduced motion, RTL mirroring, and the responsive layouts below 1280px (Figma has desktop only).

**Acceptance test:** a 1920×1080 screenshot of `/dashboard` in English, with the seed data, overlaid on `docs/design/overview.png`. Layout boxes must line up within ±2px, and colours, font sizes and radii must equal the spec. The only allowed difference is data: the numbers on the stat cards and column badges are computed (see PLAN decision 4).

### 9.1 Corrections from the 2026-12-06 fidelity pass

Each one is measured in `docs/design/fidelity-report.md`.

| Topic | Correction |
|---|---|
| Icons | One typed registry, `src/app/shared/ui/icon/icons.ts` (`ICONS`, `IconName`). It holds Figma's text-node characters as escaped code points, including U+FE0F on ⚙️ and ⚠️. `<app-icon name>` renders the glyph in a `span`-like host with `aria-hidden="true"`, using `--tms-font-family-emoji` (`"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`). No emoji is typed anywhere else in `src/app`. ⋮ and ▾ are plain text glyphs read from the same registry. Controls that Figma doesn't show use inline SVGs (`app-svg-icon`). |
| Emoji rendering | Figma renders the Apple set, and draws the ⚠️ in the Overdue stat header as a grey monochrome glyph. The app sends the same characters, so each OS draws its own emoji font: identical on macOS, the Segoe or Noto set elsewhere. |
| Priority colours | Tokens `--tms-priority-{high,medium,low}-{fg,bg}`: High #D32F2F on #FFEBEE, Medium #F57C00 on #FFF3E0, Low #388E3C on #FFF3E0. No colour from §8.1. |
| Overdue card | Grey 1px on three sides with a 4px red inline-start stripe (§3.12). The whole border turns red on hover (§4). |
| Overdue first | Within each column, overdue cards come first, as in the frame. |
| Stroke model | Figma draws strokes inside the frame, so CSS padding = Figma inset − border width (for example a card's 16px inset is 15px padding plus the 1px border, and 12px on the overdue stripe side). |
| Priority dropdown | Fixed width 88px, height 33px, as in 1:745. |
| Material Symbols | The font and the `material-symbols` package are removed. |


### 9.2 Owner rulings, 2026-12-06 (after the fidelity pass)

- **Overdue card edges:** the 4px red stripe on the inline-start edge only. **No border on the top, inline-end or bottom edges.** This differs from Figma's rendered 1px #E0E0E0 on those sides, at the owner's request. Paddings subtract the border widths (`--border-start` and `--border-side` in task-card.scss), so the content keeps Figma's offsets.
- **The red stripe means overdue, not High priority** (as in Figma). High shows red only in its HIGH badge.
