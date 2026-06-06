# UI Screenshot Check

Use this checklist when browser validation captures screenshots.

## Required Viewports

- 375px mobile
- 768px tablet
- 1024px desktop
- 1440px wide

## Visual Checks

- No horizontal overflow unless intentionally scrollable.
- No clipped text, icons, dialogs, popovers, menus, sheets, or charts.
- No broken z-index between topbar, sidebar, overlays, tooltips, and command palette.
- Loading, empty, error, disabled, and success states are visually distinct.
- Focus states remain visible on keyboard navigation.
- Chart interactions still work after resize, drag, zoom, pan, and live updates.
- Reduced-motion behavior does not depend on animation to convey state.

## Evidence To Record

- Route or component tested
- Viewport width
- Screenshot path
- Console and network status
- Issues found and fixes made
- Remaining risk
