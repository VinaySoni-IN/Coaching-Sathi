<p align="center">
  <img src="apps/banner.png" alt="Coaching Sathi banner: attendance management, fees and accounts, student management, hub links and resources, invoices and reports" width="100%">
</p>

# Two apps, one class

This repository installs **two separate Home Screen apps**, and people mix them up constantly:

| <img src="apps/teacher-app-icon.png" width="72" alt="Coaching Sathi teacher app icon"> | <img src="apps/student-hub-icon.png" width="72" alt="Coaching Sathi Student Hub icon"> |
| --- | --- |
| **Coaching Sathi** — the teacher's private app | **Student Hub** — the student's read-only portal |
| Attendance, fees, receipts, invoices, WhatsApp, the Student Hub manager and every note upload | Today's class and the notes shared for that one batch — nothing else |
| Installed from [the app](https://vinaysoni-in.github.io/Coaching-Sathi/) · teacher only | Installed from a personal magic link · [see the portal](https://vinaysoni-in.github.io/Coaching-Sathi/student-hub/) |

Different icon, different install, different device. The workspace behind them is one: what the teacher
publishes is what the student sees, and the teacher's copy always stays the source of truth.

## What each app is for

| | **Coaching Sathi** (teacher) | **Student Hub** (student) |
| --- | --- | --- |
| Who installs it | The teacher, on their own phone | Each student, on their own phone, from a link the teacher sends |
| Shows | Batches, swipe attendance, fees and part payments, receipts, invoices, reports, Hub links, note uploads | The live class with a countdown, the upcoming class, and notes filtered to that student's batch |
| Writes | Everything. The workspace lives in `localStorage` on that phone | Nothing. It only reports "note opened" / "class joined" activity |
| Leaves the phone | Only what the teacher publishes, plus the WhatsApp messages the teacher sends | A read-only query for its own batch, authorised by the student's device token |
| Without a network | Fully usable | Shows the last data it loaded, and says the class status is stale |

## How they fit together

```mermaid
flowchart LR
    T(["Teacher's phone<br/>Coaching Sathi"])
    H(["Student's phone<br/>Student Hub"])

    T -->|"attendance · fees · invoices<br/>live in localStorage"| L[("This device")]
    T -->|"publishes class + notes"| DB[("Supabase<br/>optional")]
    T -->|"one magic link per student"| H
    DB -->|"read-only, that batch only"| H
    T -->|"invoice or reminder"| WA(["WhatsApp to parent"])
```

1. The teacher marks the class and publishes the live topic, or a note, from **Student Hub Manager**.
2. Nothing is public: a student only ever sees the batch their own single-use link was issued for, and the
   teacher can revoke that link or that device at any time.
3. Every fee number, invoice and report is produced on the teacher's phone from the local workspace — the
   cloud copy exists only because the teacher asked for it.

## Installing them

| | Steps |
| --- | --- |
| **Teacher App** | Open [the app](https://vinaysoni-in.github.io/Coaching-Sathi/) in Chrome → install prompt (with the six screenshots) or ⋮ → *Add to Home screen* |
| **Student Hub** | The teacher copies the student's personal link → the student opens it once → *Add to Home screen*. On iPhone this is required before class alerts can work |

Both are separate installs with their own icon, name, manifest and service worker. Installing one never
installs the other.

## Artwork in `docs/apps/`

| File | What it is |
| --- | --- |
| `banner.png` | The project banner used at the top of this page and of the README: 1600 × 640, quantised to 270 KB so the README still opens on 3G |
| `teacher-app-icon.png` | `public/icon-192-v15.png`, copied unchanged — the icon the Teacher App installs with |
| `student-hub-icon.png` | `public/student-icon-192-v15.png`, copied unchanged — the icon the Student Hub installs with |
| `open-app.png` | The green **Open Coaching Sathi** button in the README (white label on the app's own emerald, drawn chevron, not a typed glyph). Rendered at 2× and displayed at 56 px high. |

Neither icon is redrawn or recoloured: they are the same files the two apps use for their Home Screen icons.
