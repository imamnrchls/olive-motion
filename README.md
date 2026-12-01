# Olive Motion

An Indonesian online wedding invitation with motion. It opens on a cover with an arch portrait. An opening scene then pulls back over a garden landscape while palms and flowers grow in, with the couple's names and a countdown at the top. Scroll-revealed sections follow for the couple, schedule, love story, gallery, live stream, gift accounts and guest wishes. The palette is ivory and olive.

## Run locally

Use Node.js 20 or newer.

```sh
node build.mjs
python3 -m http.server 8000 --directory dist
```

Visit http://localhost:8000/ or add `?to=Ibu%20Dewi` for a personalized greeting. The recipient parameter personalizes the page and does not authenticate guests.

## Structure

- `templates/olive-motion/`: page markup (`index.html`), styles, script and scene artwork.
- `events/<event-slug>/`: one wedding's content (`wedding.js`) and its photos and music.
- `build.mjs`: combines the site with one event into `dist/`.

## New wedding

1. Copy `events/ayu-raka/` to a new event slug. Edit `wedding.js` and replace the files in its `assets/` folder. The sample couple, photos, and wedding details are fictional.
2. Run `node build.mjs <event-slug>`. Deploy the contents of `dist/` to a static web host. Build and deploy each wedding separately.
3. Set `demo: false` for a real wedding. This disables browser-local demo RSVP. Set `contactEmail` to offer direct email confirmation. A shared RSVP endpoint must be connected before the form can collect guest responses.

Set each event’s optional `startsAt` and `endsAt` to ISO 8601 timestamps with explicit offsets for the countdown and calendar links. The countdown targets the earliest scheduled start.

Use `attendanceNote` to explain which events guests are invited to. For a real event, set `mapPin` to the verified entrance coordinates in `latitude,longitude` format. Without a pin, the link searches Maps by name and address.

Optional fields: `shortDate`, `quote`, `inviteLine`, `couple[].instagram`, `streamUrl`, `giftAccounts`, `giftAddress` and `closing`.

The scene layers can be regenerated with `python templates/olive-motion/tools/draw.py` (requires Pillow). It reads `assets/backdrop.webp` and `tools/source/botanical.webp`.

## Lembar Kabar guestbook (optional)

With a `guestbook` block in the event's `wedding.js` (and `demo: false`), wishes and RSVP are stored in the shared Lembar Kabar guestbook (Supabase). Every guest sees the same list, the couple can moderate and export it, and arriving guests can check in at the kiosk with a QR code. Without the block the page behaves as before (demo wishes stay on the device; otherwise an email link).

```js
guestbook: { url: 'https://PROJECT.supabase.co', anonKey: 'ANON_KEY', slug: 'ayu-raka', appUrl: 'https://bukutamu.lembarkabar.web.id' },
```

Copy the values from the guestbook admin: **Pengaturan > Integrasi undangan**. The event needs the `embed` feature (and `rsvp` for attendance). `anonKey` is Supabase's public key and is meant to be visible in the page. `slug` defaults to the event `id`; `appUrl` makes the QR encode `/<slug>/u/<code>` instead of the bare code.

- **Personal links**: when `?to=` looks like a guest code (6 or 8 characters; see the *QR undangan* tab), the cover greets the guest by name, the name field is filled in, the party size is limited to the guest's quota, the wish is linked to the code, and a **Kode check-in** card with the QR appears (only when the package includes QR). Unknown codes and plain names (`?to=Ibu+Dewi`) are greeted as before.
- With the guestbook, a wish is required, attendance is yes/no, and the list refreshes every 30 seconds while the section is visible. When the event has not started, has ended, or the feature is off, the form is replaced by a short message.
- Serve the page over `http(s)`, not `file://`. `vendor/` holds unmodified copies of the guestbook client and the QR generator; `build.mjs` copies them into `dist/`.

## Deploy to Vercel

`vercel.json` runs `node build.mjs` and serves `dist/`. It builds the default event (`ayu-raka`). For another wedding, set the build command to `node build.mjs <event-slug>` in `vercel.json` or the project settings.

The GitHub repository is public. Keep guest lists, RSVP records, and other private event data outside it.

## Live wish screen (`C:/Program Files/Git/layar/`)

A projector screen for the wedding day, themed Taman Gading (olive and ivory, jasmine, misty pavilion garden). The engine is shared from the Lembar Kabar guestbook (`vendor/guestbook-layar.js`); the look lives in `layar/`.

- Address: `C:/Program Files/Git/layar/`. It reads the same `guestbook` block as the invitation (the event's `wedding.js`). The event needs the **Layar ucapan** (`layar`) feature on.
- Two views: `spotlight` (one large wish, default) and `wall` (a 3x3 wall of the latest wishes). Use `?mode=wall` or `?wall`. Keys: `F` full screen, `M` switch view, `Space` next wish.
- Preview without a server: `C:/Program Files/Git/layar/?demo` plays a sample feed. Without a `guestbook` block the screen also runs in demo mode. `?poll=` and `?dwell=` take milliseconds.
- Hook it up in the guestbook admin: **Pengaturan > Alamat layar ucapan bertema**, enter `https://YOUR-INVITATION-DOMAINC:/Program Files/Git/layar/`. The "Layar ucapan" button on the Ringkasan tab then opens this screen.
- `vendor/guestbook-layar.js` (and `.d.ts`) is a byte-for-byte copy of `public/embed/` in the `lembar-digital-guestbook` repository (commit `f42b24a`); do not edit it, overwrite it when the engine is updated.
