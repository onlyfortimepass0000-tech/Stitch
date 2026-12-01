# Stitch by Pooja — Studio Ledger (demo)

A digital replacement for the paper ledger at Stitch by Pooja. Every bill, measurement slip and garment is tracked
through six stages — **Fabric → Design → Stitching → Approval → Delivery → Feedback** — with a live progress "thread"
the founder can open from anywhere.

- **Overview** — founder dashboard: pipeline counts, overdue/at-risk garments, balance to collect, customer reviews.
- **Orders / Order detail** — per-garment progress, stage updates with history, payments, and the digitised two-part slip
  (studio copy + customer copy with the measurement grid, printable).
- **New order** — replaces the paper bill, including measurements per garment.
- **Customer view** — `#/track/<bill no>` shows a customer their own order progress and collects feedback.

Static site (no build step). Demo data is pre-seeded and stored in the browser's `localStorage`; use *Reset demo data* in the footer to restore it.
Open `index.html`, or serve the folder with any static host.
