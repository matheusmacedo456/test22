# VIP Platform Design Guidelines

## Design Approach

**Selected System:** Material Design 3 (adapted for enterprise SaaS)

**Rationale:** This platform is utility-focused with data-heavy interfaces requiring clear information hierarchy, professional aesthetics, and proven CRUD patterns. Material Design provides the robust component system needed for admin dashboards while maintaining modern, trustworthy visuals suitable for a VIP platform.

**Key Principles:**
1. Clarity over decoration - every element serves a purpose
2. Consistent, predictable interactions across admin and client portals
3. Professional, trustworthy visual language
4. Efficient data density without overwhelming users

---

## Typography

**Font Families:**
- Primary: Inter (400, 500, 600, 700) via Google Fonts
- Monospace: JetBrains Mono (400, 500) for license keys and technical data

**Type Scale:**
- Hero/Page Titles: text-4xl (36px) font-bold
- Section Headings: text-2xl (24px) font-semibold
- Card/Component Titles: text-lg (18px) font-semibold
- Body Text: text-base (16px) font-normal
- Metadata/Labels: text-sm (14px) font-medium
- Captions/Helper Text: text-xs (12px) font-normal

---

## Layout System

**Spacing Units:** Consistently use Tailwind units of **2, 4, 6, 8, 12, 16** for all spacing decisions.

**Container Widths:**
- Dashboard layouts: max-w-7xl (1280px) with px-6
- Form containers: max-w-2xl (672px) centered
- Data tables: Full width within max-w-7xl
- Modal dialogs: max-w-lg to max-w-3xl based on content

**Grid Systems:**
- Admin dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
- User/Product lists: Single column tables with responsive horizontal scroll
- Stats overview: grid-cols-2 lg:grid-cols-4 gap-4

---

## Component Library

### Navigation
**Admin Sidebar:**
- Fixed left sidebar (w-64) with navigation links
- Active state: filled background with subtle accent
- Icon + label pattern for all menu items
- Collapse to icon-only on mobile (w-16)

**Client Top Bar:**
- Horizontal navigation with logo left, user menu right
- Sticky positioning (sticky top-0)
- Clean separation with border-b

### Dashboard Cards
- Rounded corners (rounded-lg)
- Subtle elevation (shadow-sm hover:shadow-md transition)
- Padding: p-6
- Header: flex justify-between items-center mb-4
- Content area with appropriate spacing

### Data Tables
- Sticky header row (sticky top-0)
- Alternating row backgrounds for readability
- Action buttons (edit, delete) right-aligned
- Hover state on rows (hover:bg-gray-50 transition)
- Loading states with skeleton rows
- Empty states with helpful messaging

### Forms
**Input Fields:**
- Height: h-12
- Padding: px-4
- Border: border rounded-md
- Focus: ring-2 ring-offset-1
- Label above input: text-sm font-medium mb-2
- Error state: border-red-500 with text-sm text-red-600 message below

**Buttons:**
- Primary: h-12 px-6 rounded-md font-medium
- Secondary: h-10 px-4 rounded-md font-medium
- Icon buttons: size-10 rounded-md
- Disabled state: opacity-50 cursor-not-allowed

### Status Indicators
**User Status:**
- Active: Green dot + "Active" badge
- Inactive: Gray dot + "Inactive" badge
- Implementation: inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm

**License Status:**
- Valid: Green with checkmark icon
- Expired: Red with warning icon
- Inactive: Gray with X icon

### Modals/Dialogs
- Overlay: bg-black/50 backdrop-blur-sm
- Modal container: max-w-lg bg-white rounded-lg shadow-xl
- Header: p-6 border-b
- Content: p-6
- Footer: p-6 border-t with action buttons right-aligned

---

## Page-Specific Layouts

### Login Page
- Centered card (max-w-md) on neutral background
- Logo at top, centered
- Form fields with generous spacing (space-y-4)
- Full-width submit button
- No distractions - focus on authentication

### Admin Dashboard (Main)
**Layout:**
- Stats overview grid at top (4 cards showing total users, active licenses, products, revenue placeholder)
- Two-column grid below: Recent users (left) + Recent activity (right)
- Each section as distinct card with clear heading

### Admin CRUD Pages
**Users/Products/Licenses:**
- Page title with "Add New" button right-aligned
- Search/filter bar (h-12 with search icon)
- Data table below
- Pagination controls at bottom-right
- Edit/Delete actions via icon buttons in table rows

### Client Dashboard
- Welcome header with user name
- Products grid (3 columns on desktop)
- Each product card shows: thumbnail area, title, description, license status badge
- Empty state: "No active products" with helpful message

---

## Images

**Hero Section:** No hero image for this platform - dashboards prioritize immediate functionality over marketing visuals.

**Product Thumbnails:**
- Placeholder: 16:9 aspect ratio, bg-gray-200 with centered icon
- Size: Full width of card, rounded-t-lg
- Description: Generic product icons or abstract geometric patterns

**User Avatars:**
- Circular, size-10 for table rows, size-16 for headers
- Fallback: Initials on colored background

---

## Animations

**Minimal, purposeful only:**
- Transitions: transition-all duration-200 for hover states
- Modal enter/exit: fade + scale slightly
- Loading: Subtle spinner, not elaborate animations
- No scroll-triggered effects or decorative animations