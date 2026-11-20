---
name: Jobhunt Agent
description: A calm, light workspace where an AI agent finds, scores, and tracks roles for one job seeker.
colors:
  canvas: "#F6F7FB"
  surface: "#FFFFFF"
  surface-subtle: "#FAFBFC"
  ink: "#172033"
  ink-secondary: "#596579"
  ink-muted: "#697185"
  hairline: "#E2E7F0"
  signal-blue: "#3157D5"
  signal-blue-deep: "#2647B5"
  signal-wash: "#EDF2FF"
  success: "#21704B"
  success-wash: "#EDF7F1"
  warning: "#8A5A13"
  warning-wash: "#FFF6E6"
  danger: "#B42335"
  danger-wash: "#FFF0F2"
typography:
  display:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 650
    lineHeight: "36px"
    letterSpacing: "-0.01em"
  metric:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: "36px"
    fontFeature: "\"tnum\" 1"
  headline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "26px"
  title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "22px"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "22px"
  label:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "18px"
  overline:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0.06em"
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
  wordmark:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 650
    lineHeight: "24px"
    letterSpacing: "-0.01em"
rounded:
  control: "8px"
  card: "12px"
  panel: "14px"
  pill: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.surface}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-subtle}"
  button-link:
    textColor: "{colors.signal-blue}"
    typography: "{typography.body}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "40px"
  nav-item:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
    height: "40px"
  nav-item-hover:
    backgroundColor: "{colors.surface-subtle}"
  nav-item-active:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.signal-blue}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "20px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "24px"
  badge-neutral:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-info:
    backgroundColor: "{colors.signal-wash}"
    textColor: "{colors.signal-blue-deep}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-success:
    backgroundColor: "{colors.success-wash}"
    textColor: "{colors.success}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-warning:
    backgroundColor: "{colors.warning-wash}"
    textColor: "{colors.warning}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  badge-danger:
    backgroundColor: "{colors.danger-wash}"
    textColor: "{colors.danger}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "2px 8px"
  chip-skill:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "6px"
    padding: "2px 8px"
  match-score:
    textColor: "{colors.signal-blue}"
    typography: "{typography.headline}"
---

# Design System: Jobhunt Agent

<!--
Source: the eight Superdesign drafts in .superdesign/screens/ (desktop 1440 px +
mobile 390 px for /dashboard, /jobs, /applications, /chat) and
.superdesign/design-system.md. This file is the normative version: where the
drafts disagree with each other, the rule here wins. Light mode only.
-->

## Overview

**Creative North Star: "The Quiet Recruiter"**

A capable recruiter has already done the legwork and laid it out on a clean
desk: the best roles first, each with a plain verdict, the next step obvious.
The interface never shouts. It is a cool-gray canvas holding white panels,
dark slate ink, and one confident blue that only shows up where the user's
attention earns it: the active page, the one key action, the match score.

Density is moderate. Lists are scannable at a glance (role, company,
arrangement, pay, score, verdict on one or two lines). Detail lives one
click away in a side panel, never crammed into the row. The AI is a
colleague in the margin, not the centerpiece: it suggests drafts and next
steps in plain language, and every suggestion is labeled as something for
the user to review.

Expression lives in precision, not decoration: tabular numerals, honest
labels ("Salary not provided", never a blank), tight hairlines, and
restraint with color.

**Key Characteristics:**
- Cool-gray canvas, white surfaces, 1px hairline borders, near-invisible ambient shadow.
- A single accent (Signal Blue) with semantic tints reserved for status.
- Geist throughout; 12px is the floor for any text.
- Sidebar + top bar shell on desktop; top bar + bottom tab bar on mobile.
- List → detail split for anything the agent analyzed (jobs, applications).
- Sentence case everywhere; uppercase only for the small overline label style.

## Colors

A cool, low-saturation slate family with one saturated blue and three quiet
semantic pairs (text color on its own pale wash).

### Primary
- **Signal Blue** (#3157D5): the active nav item, the one primary action per
  view, match scores, links, progress fills, focus rings. 6.1:1 on white.
- **Signal Blue Deep** (#2647B5): hover/pressed state of Signal Blue; text on
  Signal Wash (7.1:1).
- **Signal Wash** (#EDF2FF): selected nav background, info badges, the AI
  companion's suggestion card, the match-score tile.

### Neutral
- **Desk Canvas** (#F6F7FB): app background behind all panels.
- **Paper** (#FFFFFF): cards, panels, sidebar, top bar, inputs, popovers.
- **Paper Subtle** (#FAFBFC): hover rows, table headers, neutral badges and
  skill chips, chat history rail, user message bubble.
- **Slate Ink** (#172033): headings, primary text, values.
- **Slate Secondary** (#596579): body copy in lists, inactive nav, metadata
  that must stay readable on the canvas (5.5:1 on canvas).
- **Slate Muted** (#697185): captions, placeholders, breadcrumbs, timestamps.
  Use on Paper surfaces; on the canvas it only just passes AA (4.56:1) and
  should stay 14px+ there.
- **Hairline** (#E2E7F0): every border and divider, input strokes.

### Semantic (status only)
- **Success** (#21704B on #EDF7F1): Eligible, Interviewing, Offer, positive deltas.
- **Warning** (#8A5A13 on #FFF6E6): Potentially eligible, Needs review,
  Preparing, missing preferred skills.
- **Danger** (#B42335 on #FFF0F2): Not eligible, destructive actions, errors.

### Named Rules
**The One Blue Rule.** Signal Blue appears on at most one filled button per
view. Everything else blue is text, a thin fill (progress, score), or a
wash. If two filled blue buttons are visible at once, demote one to secondary.

**The Status-Only Semantics Rule.** Green, amber, and red never decorate.
They appear only on a status badge, a validation message, or a skill-gap
chip, always paired with a text label (and an icon where space allows).

**The Score Is Not a Verdict Rule.** Match score (blue number) and
eligibility (semantic badge) are always shown as two separate things. A high
score never implies eligibility.

## Typography

**Display / Body Font:** Geist (via `next/font`, falls back to system sans)
**Mono Font:** Geist Mono, for IDs, code, and tool output only

**Character:** One neutral grotesk carrying everything; hierarchy comes
from weight (400 / 500 / 600 / 650) and size, never from a second family.

### Hierarchy
- **Display** (650, 28px / 36px, -0.01em): page title, one per page
  ("Dashboard", "Find matches", "Applications"). 24px on mobile.
- **Metric** (650, 30px / 36px, tabular numerals): stat-card counts.
- **Headline** (600, 18px / 26px): panel and section titles ("Top matches",
  "Application progress"), detail-panel job title, match score numbers.
- **Title** (600, 15px / 22px): role name in a row or card, list item titles.
- **Body** (400, 14px / 22px): default text, buttons, inputs, nav. Reasoning
  paragraphs and chat messages cap at ~70ch.
- **Label** (500, 12px / 18px): metadata lines, badges, chips, captions,
  table cells' secondary line.
- **Overline** (600, 12px / 16px, 0.06em, uppercase): small group labels
  only: "Quick actions", "Recent", "Up next", "Timeline", table column
  headers, the "match" caption under a score.
- **Wordmark** (650, 19px, -0.01em): "Jobhunt Agent" in the sidebar/top bar.
  Typographic only; there is no logo asset.

### Named Rules
**The 12px Floor Rule.** No text below 12px, anywhere, including badges and
chart labels.

**The Sentence Case Rule.** Buttons, badges, statuses, tabs, and headings
use sentence case ("Interviewing", "Demo data", "Prepare application"). The
Overline style is the only uppercase in the system, and it is never used for
status.

**The Tabular Numbers Rule.** Counts, percentages, salaries, and dates use
tabular numerals so columns and stat cards don't jitter.

## Layout

**Desktop shell (≥1024px):** fixed 232px white sidebar with a right hairline
(72px wordmark header; primary nav Dashboard / Jobs / Applications / AI
assistant; Settings and Support pinned to the bottom above a hairline).
Main area offset by 232px with a sticky 72px white top bar (breadcrumb left;
search 256px, notifications, 32px avatar right). Content padding 32px, max
content width 1440px.

**Page header:** Display title + one-sentence Body description in Slate
Secondary, with the page's single primary action (and the "Demo data" tag
when applicable) right-aligned. 24px below the header to the first row.

**Grids:**
- Dashboard: four equal stat cards (gap 20px), then `1fr | 400px` (main
  list left, AI companion rail right), then a two-up row (Upcoming
  interviews, Application progress) under the main column.
- Jobs: search/filter bar full width, tabs, then list `1fr | 480px` detail
  panel. The detail panel is sticky and scrolls independently.
- Applications: table `1fr | 400px` detail panel.
- Chat: 260px conversation history rail (Paper Subtle, right hairline) +
  thread column; message content max 768px, centered composer max 768px.

**Spacing rhythm:** 4px base (4, 8, 12, 16, 20, 24, 32, 40, 48). Grid gaps
20px; card padding 20px; panel padding 24px; list rows 16px vertical;
icon-to-label 12px in nav, 8px inline.

**Tablet (768–1023px):** sidebar hidden behind a menu button; stats 2×2;
detail panels drop below their list or open as a sheet.

**Mobile (<768px, designed at 390px):** 56px top bar (wordmark, bell); 16px
gutters; single column; fixed 68px bottom tab bar (Dashboard, Jobs,
Applications, AI assistant: icon over 12px label) with safe-area padding;
page content gets 88px bottom padding so nothing hides behind it. Rows
become stacked cards; match detail and filters open as expandable sections
or bottom sheets; the chat composer is fixed directly above the tab bar.
No horizontal page scroll; wide tables scroll only inside a labeled region.

## Elevation & Depth

Depth comes from tone first (white Paper on Desk Canvas, separated by
Hairline borders) and from shadow barely at all. Shadows are ambient, not
structural: if you removed them, the layout would still read.

### Shadow Vocabulary
- **Card rest** (`box-shadow: 0 4px 16px rgba(36, 45, 76, 0.035)`): every
  card and panel on the canvas.
- **Popover** (`box-shadow: 0 8px 24px rgba(23, 32, 51, 0.10)`): dropdowns,
  menus, tooltips, sheets, dialogs.
- **Composer** (`box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02)`): the chat
  input only.

### Named Rules
**The Border Carries It Rule.** Every surface on the canvas has a 1px
Hairline border. Shadow never replaces the border, and no shadow is darker
than the Popover value.

## Shapes

Gently rounded, consistent corners; no sharp edges, no blobs.

- **Controls** (8px): buttons, inputs, nav items, tabs' container, segmented
  controls, icon tiles in rows (40px square), date tiles.
- **Cards** (12px): stat cards, job cards, list containers, inline match cards
  inside chat.
- **Panels** (14px): large containers (detail panels, AI companion, table
  wrapper).
- **Chips** (6px): skill chips.
- **Pills** (full): status badges and avatars only.
- **Borders:** 1px Hairline everywhere. Selected cards use a 2px Signal Blue
  border (desktop list adds a 4px Signal Blue left edge).
- **Icons:** Lucide outline, 1.5–2px stroke, 18–20px in nav and buttons,
  16px inline with metadata.

## Components

### Buttons
Confident but compact.
- **Shape:** 8px corners, 40px tall on desktop, 44px on touch.
- **Primary:** Signal Blue fill, white label, optional 16px leading icon
  ("Find matches", "Prepare application", "Add application"). One per view.
- **Hover / Focus:** hover Signal Blue Deep; focus-visible 2px Signal Blue
  outline with 2px offset; 150ms color transition.
- **Secondary:** Paper fill, Hairline border, Slate Ink label; hover Paper
  Subtle. Used for "Update status", "Filters", "View match" (mobile), quick
  actions.
- **Link:** Signal Blue text, no underline at rest, underline on hover
  ("View all", "View match", "Load more", "Join meeting").
- **Icon button:** 40px square (44px touch), ghost at rest, Paper Subtle on
  hover, always with an `aria-label` (bookmark, kebab, external link, send).
- **Disabled:** 50% opacity plus a reason (tooltip or helper text) when the
  reason isn't obvious.

### Badges (status)
Small, readable, sentence case, pill-shaped, Label type, 2px × 8px padding,
optional 12px leading icon.
- **Eligibility:** Eligible → success; Potentially eligible → warning; Not
  eligible → danger.
- **Confidence:** High confidence → info; Medium confidence → neutral; Low
  confidence → warning.
- **Pipeline stage:** Saved → neutral; Preparing → warning; Applied →
  info; Screening → info; Interviewing → success; Offer → success; Not
  selected / Withdrawn → neutral.
- **Review state:** Needs review → warning; Ready to apply → info. Never
  show "Applied" until the user actually applied.
- **Demo data tag:** neutral outline (Paper, Hairline border, Slate
  Secondary, 6px corners), shown whenever counts or roles are sample data.

### Skill chips
- **Matched:** Paper Subtle fill, Hairline border, Slate Ink text, 6px corners.
- **Missing:** Warning Wash fill, warning text, same shape. Grouped under
  Overline labels "Matched skills" / "Missing skills".

### Cards / Containers
- **Corner Style:** 12px cards, 14px panels.
- **Background:** Paper on Desk Canvas.
- **Shadow Strategy:** Card rest (see Elevation).
- **Border:** 1px Hairline; selected = 2px Signal Blue.
- **Internal Padding:** 20px cards, 24px panels; panel header row (Headline
  title left, Link action right) separated from body by a Hairline divider.

### Inputs / Fields
- **Style:** Paper fill, 1px Hairline stroke, 8px corners, 40px tall (44px
  touch), 12px horizontal padding, optional 16px leading icon in Slate Muted.
  Placeholder Slate Muted.
- **Focus:** border becomes Signal Blue plus the standard 2px focus ring.
- **Error:** Danger border and a Label-size danger message below; keep the
  user's text.
- **Labels:** visible label, or a visually-hidden one when the placeholder
  plus icon make purpose obvious (search). Never placeholder-only for forms.

### Navigation
- **Sidebar item:** 40px tall, 12px gap icon-to-label, Body text in Slate
  Secondary; hover Paper Subtle; active Signal Wash fill + Signal Blue text
  + `aria-current="page"`.
- **Top bar:** breadcrumb in Slate Muted with the current crumb in Slate Ink
  (500 weight); right side search, bell (count badge only when there's
  data), avatar (initials on Signal Wash).
- **Tabs:** text tabs with a count in Slate Muted ("All matches 24"); active
  tab Slate Ink with a 2px Signal Blue underline; tab row sits on a Hairline.
- **Mobile tab bar:** 68px, Paper with top Hairline, four items (20px icon
  over 12px label); active item Signal Blue.

### Stat card
Quiet label (Label, Slate Secondary) on top, Metric number below with a short
caption beside it ("+4 today" in success, "3 active" in Slate Muted,
"Next: Tomorrow" in Signal Blue). No sparklines without real data. No fake
growth arrows.

### Job match row / card (signature)
40px icon tile (Paper Subtle, Hairline, 8px corners, generic building icon
since there are no company logos) → Title role, Label "Company · Arrangement ·
Salary" in Slate Secondary (missing salary reads "Salary not provided") →
right side Match score (Headline, Signal Blue, tabular, with "match" overline
caption) above the eligibility badge → a "View match" link and bookmark icon
button. Selected state: 2px Signal Blue border and 4px left edge.

### Match detail panel (signature)
Header: job title (Headline), company as a Signal Blue link, metadata line
with icons, primary "Prepare application" + bookmark. Then a score tile
(Signal Wash, 12px corners, big score + "match" overline) beside the
eligibility and confidence badges and a one-sentence recommendation. Then the
reasoning paragraph (Body, Slate Secondary, ≤70ch). Then "Match criteria":
each criterion (Skills, Experience, Salary, Work arrangement, Career
alignment) as a label + percentage row over a 6px track (Signal Wash track,
Signal Blue fill, full-radius). A criterion with no data reads "Not enough
information" with no bar; it never shows 0%.

### Progress and timeline
- **Progress bar:** 6px, Signal Wash track, Signal Blue fill, stage label
  right-aligned in Slate Muted.
- **Date tile:** 44px wide, Paper Subtle, Hairline, 8px corners; month as
  Overline, day as Title.
- **Timeline:** 8px dots on a 1px Hairline rail; the current event's dot is
  Signal Blue, past events Hairline; title Label 500 Slate Ink, date Label
  Slate Muted.

### AI companion and chat (signature)
- **Assistant identity:** 32px Signal Blue rounded-square avatar with a white
  sparkle icon; no human-like avatar.
- **User message:** right-aligned, max 85% width, Paper Subtle bubble with
  Hairline border, 14px corners.
- **Assistant message:** no bubble; Body text beside the avatar, max ~70ch.
  Rich results (a job match) render as an inline card (12px corners) using
  the same score/badge/chip components as the Jobs page.
- **Tool activity:** a collapsed disclosure row in Slate Muted with a chevron
  ("Analyzed resume and job description (3 steps)"); expands on demand. Never
  expose backend/tool names in the collapsed label.
- **Suggested actions:** at most one primary button plus secondary buttons
  below the message ("Draft cover letter", "How to address GraphQL").
- **Composer:** Paper, Hairline, 14px corners, Composer shadow, attach icon
  left, 32px Signal Blue send button right; disclaimer under it in Label
  Slate Muted ("AI can make mistakes. Review drafts before submitting.").
- **Streaming states:** distinct "Thinking" / "Responding" / "Stopped" labels,
  a Stop button while streaming and Retry after failure. No endless fake
  progress.
- **Dashboard companion panel:** suggestion in a Signal Wash card (14px
  corners), "Quick actions" overline over secondary full-width rows with a
  trailing arrow, compact composer pinned to the panel bottom.

### States
- **Empty:** one sentence explaining why, plus one next step ("Add your
  resume", "Find matches").
- **Loading:** skeletons shaped like the final content (Paper Subtle blocks,
  8px corners) plus an accessible status message.
- **Error:** inline message with a recovery action next to the failed area;
  preserve drafts.
- **Motion:** 150–180ms ease-out on color/opacity/background only; no
  looping decorative animation; honor `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** keep Signal Blue (#3157D5) to one filled button per view, plus
  scores, links, and the active nav item (The One Blue Rule).
- **Do** give every card and panel a 1px Hairline (#E2E7F0) border plus the
  Card rest shadow; corners 12px (cards) or 14px (panels).
- **Do** show match score and eligibility as two separate elements, and
  render missing criterion data as "Not enough information".
- **Do** label sample content with the "Demo data" tag until it is wired to
  real data.
- **Do** use sentence case for every badge, button, tab, and status.
- **Do** keep text ≥12px and use tabular numerals for counts, scores, and dates.
- **Do** give icon-only buttons an `aria-label`, keep a visible 2px focus
  ring, and never encode status by color alone.
- **Do** use fictional companies and generic avatars (initials) in previews.

### Don't:
- **Don't** use purple or multi-stop gradients, glassmorphism, photography,
  or ornamental charts.
- **Don't** add a second accent color or a second typeface.
- **Don't** use uppercase status pills (the old "INTERVIEWING" style is
  retired); uppercase is only for the Overline group labels.
- **Don't** put a filled semantic color on anything that isn't a status.
- **Don't** add sparklines, growth arrows, or trend claims without real data.
- **Don't** let the AI claim it applied, submitted, or guaranteed anything.
  Suggestions are drafts for review.
- **Don't** ship dark mode yet; this system is light-only until a dark palette
  is designed.

## Implementation Prompt

Paste the block below (or point an agent at this file) when building UI in
this repo. Read the full sections above for component details.

```text
Build UI for Jobhunt Agent following DESIGN.md (repo root) exactly.
North star: "The Quiet Recruiter": calm cool-gray canvas, white hairline
panels, one confident blue used sparingly. Light mode only.

Stack: Next.js 16 App Router, React 19, Tailwind v4 (CSS-first @theme in
src/app/globals.css), shadcn (radix-nova) primitives in src/components/ui,
Lucide icons, Geist via next/font. Follow AGENTS.md (FSD layers, thin route
files, never touch src/mastra, Convex for data).

1. Theme (globals.css :root) — map shadcn tokens to DESIGN.md colors:
   --background #F6F7FB  --foreground #172033
   --card/--popover #FFFFFF  --card-foreground/--popover-foreground #172033
   --primary #3157D5  --primary-foreground #FFFFFF
   --secondary #FAFBFC  --secondary-foreground #172033
   --muted #FAFBFC  --muted-foreground #697185
   --accent #EDF2FF  --accent-foreground #2647B5
   --destructive #B42335  --border/--input #E2E7F0  --ring #3157D5
   --chart-1..5 #3157D5 #6484E7 #93ADF2 #C7D6FA #E7EEFD
   --sidebar #FFFFFF  --sidebar-foreground #596579
   --sidebar-primary #3157D5  --sidebar-primary-foreground #FFFFFF
   --sidebar-accent #EDF2FF  --sidebar-accent-foreground #3157D5
   --sidebar-border #E2E7F0  --sidebar-ring #3157D5
   --radius 0.5rem (shadcn rounded-lg = 8px controls); rounded-card 12px and
   rounded-panel 14px are explicit @theme tokens
   Add in @theme: --color-ink-secondary #596579, --color-surface-subtle
   #FAFBFC, --color-success #21704B, --color-success-wash #EDF7F1,
   --color-warning #8A5A13, --color-warning-wash #FFF6E6,
   --color-danger-wash #FFF0F2, --radius-card 12px, --radius-panel 14px,
   --shadow-card 0 4px 16px rgba(36,45,76,.035),
   --shadow-popover 0 8px 24px rgba(23,32,51,.10).
   Fix the font mapping: --font-sans must point at var(--font-geist-sans)
   (it currently references itself). Leave the .dark block unused.

2. Shared kit (src/shared/ui, domain-free): AppShell (sidebar 232px + top
   bar 72px desktop; top bar 56px + bottom tab bar 68px mobile), PageHeader,
   Panel (header row + body), StatCard, StatusBadge (tone: neutral | info |
   success | warning | danger, sentence-case label), DemoDataTag, ProgressBar,
   DateTile, Timeline, EmptyState, skeletons. Extend shadcn Badge/Button
   variants instead of forking them.

3. Entities: entities/job/ui → MatchScore, EligibilityBadge,
   ConfidenceBadge, SkillChip (matched | missing), JobMatchRow/Card,
   CriteriaBar. entities/application/ui → StageBadge (stage → tone map in
   DESIGN.md). Widgets assemble: TopMatches, MatchDetailPanel,
   AICompanionPanel, UpcomingInterviews, ApplicationProgress,
   ApplicationsTable, ApplicationDetailPanel, ConversationRail.

4. Rules to verify before done: one filled blue button per view; all text
   ≥12px; sentence-case statuses; score and eligibility shown separately;
   "Not enough information" for missing criteria; Hairline border on every
   surface; 2px #3157D5 focus ring; aria-labels on icon buttons;
   aria-current on active nav; no horizontal scroll at 390px; reduced
   motion respected.

Visual references: .superdesign/screens/{dashboard,jobs,applications,chat}-
{desktop,mobile}.png. Where a screen conflicts with DESIGN.md, DESIGN.md
wins (e.g. status pills are sentence case, not uppercase).
```
