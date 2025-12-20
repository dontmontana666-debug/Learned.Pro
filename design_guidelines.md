# Community Learning Platform - Design Guidelines

## Design Approach
**Reference-Based**: Drawing from Skool's clean community interface and Circle's group layouts, focusing on intuitive community engagement and learning-focused design. Prioritize clarity, ease of navigation, and social interaction patterns.

## Core Design Principles
- Community-first: Emphasize member interaction and content discovery
- Learning-focused: Clear content hierarchy supporting educational journeys
- Mobile-responsive: Bottom navigation on mobile, sidebar on desktop
- Card-based architecture: Organized, scannable content presentation

## Typography
**Font Families**: Inter (primary UI), Poppins (headings/emphasis)
- Hero/Page Titles: Poppins Bold, 32px (mobile) / 48px (desktop)
- Section Headings: Poppins SemiBold, 24px (mobile) / 32px (desktop)
- Card Titles: Inter SemiBold, 18px / 20px
- Body Text: Inter Regular, 15px / 16px
- Meta/Labels: Inter Medium, 13px / 14px
- Buttons: Inter SemiBold, 15px

## Color System
- **Primary**: #FF6B35 (vibrant orange - CTAs, active states, key actions)
- **Secondary**: #004E89 (deep blue - links, secondary buttons, trust elements)
- **Accent**: #F7B801 (golden yellow - achievements, highlights, premium features)
- **Background**: #FFFFFF (main canvas)
- **Surface**: #F8F9FA (cards, panels, sections)
- **Text**: #1A1A1A (primary text)
- **Success**: #1B998B (teal green - confirmations, progress)
- **Text Secondary**: #6C757D (labels, metadata)
- **Borders**: #DEE2E6

## Layout System
**Spacing Scale**: Use multiples of 4px (12px, 16px, 20px, 24px, 32px)
- Standard spacing: 20px between elements
- Card padding: 24px
- Section padding: 32px vertical, 20px horizontal
- Container max-width: 1200px (desktop), full-width mobile

**Border Radius**: 12px (cards, buttons, inputs)

## Component Library

### Navigation
**Desktop Sidebar** (fixed left, 280px width):
- Logo/brand top
- Primary navigation items with icons
- Community selector dropdown
- User profile bottom
- Surface background (#F8F9FA)

**Mobile Bottom Navigation**:
- 4-5 key actions with icons
- Active state: Primary color indicator
- Fixed position with backdrop blur

### Community Feed
**Feed Cards** (Surface background):
- Author avatar (40px) + name + timestamp
- Content preview (text/image)
- Engagement bar: likes, comments, share icons
- Topic tags (Accent color badges)
- 20px spacing between cards
- Hover: subtle shadow elevation

### Course/Content Cards
- Featured image (16:9 ratio, 12px radius top corners)
- Progress bar (if enrolled): Success color
- Title + short description
- Creator info + member count
- Pricing/enrollment button (Primary color)

### Discussion Forums
**Thread List**:
- Thread title + preview
- Author avatar (32px) + metadata
- Reply count + last activity timestamp
- Category tag (Secondary color)

**Thread View**:
- Original post prominently displayed
- Nested replies (indented 32px)
- Reply editor with formatting toolbar
- Reaction buttons (likes, helpful marks)

### Member Directory
**Profile Cards** (grid layout: 2 cols mobile, 3-4 cols desktop):
- Avatar (80px)
- Name + role/badge
- Bio snippet (2 lines)
- Connection button
- Activity indicators (courses, posts)

### Forms & Inputs
- Input fields: 48px height, 12px radius, #F8F9FA background
- Labels: above inputs, Text color
- Focus state: Primary color border
- Error state: red border + helper text
- Buttons: 48px height, full radius, bold text

## Engagement Indicators
- Like buttons: heart icon, Secondary color inactive, Primary when active
- Comment counts: speech bubble icon + number
- View counts: eye icon + number
- Achievement badges: Accent color background, small circular icons

## Images
**Hero Section**: Full-width banner (1200x400px) showing diverse Sri Lankan students collaborating/learning. Overlay gradient (dark to transparent) for text contrast. Include platform tagline and dual CTAs ("Create Community" Primary, "Browse Courses" outline Secondary).

**Category/Feature Icons**: Use solid icons from Heroicons for consistency (book, chat, users, chart, etc.)

**User Avatars**: Circular, default placeholder with initials on Primary color background

**Course Thumbnails**: 16:9 ratio, high-quality educational imagery relevant to Sri Lankan context

## Responsive Behavior
**Desktop (1024px+)**:
- Sidebar navigation visible
- 3-column grid for cards
- Expanded content previews

**Tablet (768px-1023px)**:
- Collapsed sidebar (icon-only or hidden)
- 2-column grid
- Maintained card structure

**Mobile (<768px)**:
- Bottom navigation (5 items max)
- Single column layout
- Stacked content
- Floating action button for quick post creation (Primary color, 56px)

## Interactive States
- Hover: Subtle scale (1.02), shadow elevation
- Active: Primary color indication
- Disabled: 50% opacity, no interaction
- Loading: skeleton screens with Surface color pulses