# Claude Code Project Instructions

## Project

Build a coal product full-process dispatch management system. The business requirement document is `coal-dispatch-system-requirements.md`. The development guide is `claude-code-development-guide.md`.

## Primary Goal

Deliver a runnable MVP for coal dispatch management from mining to sales fulfillment. Focus on workflow visibility, order-resource matching, shipment execution, exception handling, dispatch commands, and dashboard reporting.

## Recommended Stack

Use React, TypeScript, Vite, Ant Design, and ECharts for the frontend. If a backend is added, prefer Spring Boot or NestJS with PostgreSQL. For the first MVP, Mock API data is acceptable and recommended.

## MVP Modules

1. Dashboard
2. Production dispatch
3. Washing processing
4. Inventory and coal quality
5. Sales orders
6. Resource matching
7. Shipment dispatch
8. Exception center
9. Dispatch command center
10. Reports
11. Master data

## Development Priorities

1. Create project structure, routing, layout, domain types, and mock data.
2. Implement list and detail pages for orders, inventory, shipments, exceptions, and commands.
3. Implement the order-to-shipment workflow:
   - order detail
   - resource recommendation
   - inventory locking
   - shipment plan creation
   - shipment status transitions
   - arrival confirmation
   - order fulfillment update
4. Implement the exception-to-command workflow:
   - create exception
   - assign exception
   - create dispatch command
   - issue command
   - submit feedback
   - close command and exception
5. Implement the dashboard and reports after the main workflows work.

## UX Guidelines

This is an operational dispatch system, not a marketing site. Use a dense, calm, work-focused interface. Prioritize tables, filters, status tags, timelines, progress indicators, and drill-down views. Avoid decorative hero sections or oversized promotional layouts.

## Domain Rules

Inventory must distinguish available, locked, frozen, questioned, and in-transit quantities. Order matching must consider product, quantity, quality metrics, delivery deadline, and location. Dispatch commands must always support feedback and closure.

## Quality Bar

Run type checks, builds, and relevant tests after changes. Keep components modular, avoid unrelated refactors, and keep mock data rich enough to cover normal, urgent, abnormal, insufficient inventory, and quality mismatch cases.

