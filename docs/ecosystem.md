<p align="center">
  <img src="banner.png" alt="Coaching Sathi banner: attendance management, fees and accounts, student management, hub links and resources, invoices and reports" width="100%">
</p>

# The Sathi ecosystem

Two small, local-first apps for people who run a class or a collection on one phone. They are separate
projects with separate licenses and separate data — they simply come from the same idea: **the phone in
your pocket is the database, and nothing uploads itself.**

[![Coaching Sathi](https://img.shields.io/badge/Coaching%20Sathi-live-00a884?style=flat-square)](https://vinaysoni-in.github.io/Coaching-Sathi/)
[![Collection Sathi](https://img.shields.io/badge/Collection%20Sathi-live-B87517?style=flat-square)](https://vinaysoni-in.github.io/Collection-Sathi/)

| <img src="coaching-sathi-icon.png" width="64" alt="Coaching Sathi app icon"> | <img src="collection-sathi-icon.png" width="64" alt="Collection Sathi app icon"> |
| --- | --- |
| **Coaching Sathi** — [app](https://vinaysoni-in.github.io/Coaching-Sathi/) · [Student Hub](https://vinaysoni-in.github.io/Coaching-Sathi/student-hub/) · [source](https://github.com/VinaySoni-IN/Coaching-Sathi) | **Collection Sathi** — [app](https://vinaysoni-in.github.io/Collection-Sathi/) · [APK](https://github.com/VinaySoni-IN/Collection-Sathi/releases/latest) · [source](https://github.com/VinaySoni-IN/Collection-Sathi) |

## Where each app stops

| | <img src="coaching-sathi-icon.png" width="24" alt="Coaching Sathi app icon"> **Coaching Sathi** | <img src="collection-sathi-icon.png" width="24" alt="Collection Sathi app icon"> **Collection Sathi** |
| --- | --- | --- |
| Built for | A coaching class: one teacher, batches of students, monthly fees | A group fund: chanda, festival or class collections, many payers, several rounds |
| Records | Attendance, per-student monthly fees, part payments, adjustments, charges | Cash + UPI entries per person, verification state, proof images, multiple rounds |
| Money view | Who paid this month, who is due, receipts and invoices per student | Round totals, Cash/UPI split, average, max, all-time summary |
| Leaves the phone | Only what the teacher publishes: the read-only Student Hub (optional Supabase), plus WhatsApp messages the teacher sends | Nothing. Proof images and records stay in the browser |
| Paper out | Excel export, per-student invoice | Printable invoice, stamped PDF report, CSV |
| Install | PWA (`vinaysoni-in.github.io/Coaching-Sathi/`) | PWA + Android APK (`releases/latest`) |

If the question is *"was Aarav in class, and has he paid November?"* use **Coaching Sathi**.
If the question is *"how much has this round collected, and who is still unverified?"* use **Collection Sathi**.

## How they fit together

```mermaid
flowchart LR
    T(["Teacher's phone"])

    T --> CS["<b>Coaching Sathi</b><br/>attendance · fees · hub links · reports"]
    T --> CO["<b>Collection Sathi</b><br/>collections · rounds · invoice · PDF"]

    CS -->|"one magic link per student"| HUB(["Student Hub PWA<br/>live class · notes"])
    CS -->|"invoice image"| WA(["WhatsApp to parent"])
    CO -->|"invoice or PDF report"| WA

    CS -.->|"attendance, fees, receipts<br/>stay on the device"| DEV[("localStorage")]
    CO -.->|"records in localStorage<br/>proof images in IndexedDB"| DEV
    HUB -.->|"read-only, filtered by batch"| DB[("Supabase<br/>optional")]
```

Read it as three lanes:

1. **The teacher's phone** is the only place data is edited. Both apps open offline and write to that device.
2. **The class lane** publishes outward on purpose: a per-student magic link opens the Student Hub, and an
   invoice or reminder is turned into a WhatsApp message the teacher chooses to send.
3. **The collection lane** never publishes anything. It prints — invoice, PDF report with proofs — and the
   teacher shares that paper or image by hand.

## Shared rules (and where they differ)

- **Local-first.** Neither app needs an account to work. Coaching Sathi's teacher account exists only to
  publish the Student Hub and to keep a manual cloud backup; Collection Sathi has no account at all.
- **No silent uploads.** Coaching Sathi uploads only when the teacher taps *Backup* or publishes a note.
  Collection Sathi never opens a connection for data.
- **Backups are a file you can hold.** Both export a JSON document (Coaching Sathi also backs up to the
  teacher's own Supabase row on request; Collection Sathi never does).
- **Installable, both of them.** Both are PWAs with their own icons and install screenshots; Collection
  Sathi additionally ships an Android APK.

## Links

| App | Source | Live | Notes |
| --- | --- | --- | --- |
| **Coaching Sathi** | [VinaySoni-IN/Coaching-Sathi](https://github.com/VinaySoni-IN/Coaching-Sathi) | [Teacher app](https://vinaysoni-in.github.io/Coaching-Sathi/) · [Student Hub](https://vinaysoni-in.github.io/Coaching-Sathi/student-hub/) | React + TypeScript + Supabase, MIT |
| **Collection Sathi** | [VinaySoni-IN/Collection-Sathi](https://github.com/VinaySoni-IN/Collection-Sathi) | [Web app](https://vinaysoni-in.github.io/Collection-Sathi/) · [APK](https://github.com/VinaySoni-IN/Collection-Sathi/releases/latest) | Single-file HTML/CSS/JS, no build step, MIT |

Both are MIT licensed and maintained by [Vinay Soni](https://github.com/VinaySoni-IN).

## Artwork in this folder

| File | What it is |
| --- | --- |
| `banner.png` | The Coaching Sathi banner used at the top of this page and of the README: 1600 × 640, supplied artwork showing the five things the app actually does — attendance, fees and accounts, students, Hub links and resources, invoices and reports. Quantised to 270 KB so the README still loads fast on 3G. |
| `coaching-sathi-icon.png` | This repo's own `public/apple-touch-icon-v15.png`, copied unchanged. |
| `collection-sathi-icon.png` | Collection Sathi's `icon-192.png`, copied unchanged from that repository. |

Neither icon is redrawn or recoloured, and the banner is the project's own artwork rather than a mock-up of
screens that do not exist.
