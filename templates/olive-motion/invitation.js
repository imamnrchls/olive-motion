import wedding from '../../wedding.js'

const $ = (id) => document.getElementById(id)
const asset = (file) => new URL('../../assets/' + encodeURIComponent(file), import.meta.url).href
const own = (file) => new URL('./assets/' + file, import.meta.url).href
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value
    else if (key === 'text') node.textContent = value
    else if (key.startsWith('data-') || key.startsWith('aria-') || key === 'style') node.setAttribute(key, value)
    else node[key] = value
  }
  node.append(...children.filter(Boolean))
  return node
}
const icon = (id, cls = 'ico') => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', cls)
  svg.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use')
  use.setAttribute('href', '#i-' + id)
  svg.append(use)
  return svg
}

/* ---------- content ---------- */
document.title = wedding.names + ' | Undangan Pernikahan'
document.querySelector('meta[name="description"]').content = 'Undangan pernikahan ' + wedding.names + '.'
document.querySelectorAll('[data-names]').forEach((node) => { node.textContent = wedding.names })
document.querySelectorAll('.cover-names').forEach((node) => {
  const parts = wedding.names.split(/\s*&\s*/)
  if (parts.length !== 2) return
  const amp = document.createElement('span')
  amp.className = 'amp'
  amp.textContent = '&'
  node.replaceChildren(parts[0] + ' ', amp, ' ' + parts[1])
})
document.querySelectorAll('[data-short-date]').forEach((node) => { node.textContent = wedding.shortDate || wedding.date })
const firstNames = wedding.couple.map(({ name }) => name.split(/\s+/)[0])
document.querySelectorAll('[data-name]').forEach((node) => { node.textContent = firstNames[node.dataset.name] || '' })

const photos = wedding.photos || []
const photoAt = (index) => photos[index % Math.max(photos.length, 1)]
const setPhoto = (selector, photo) => document.querySelectorAll(selector).forEach((img) => {
  if (!photo) return img.closest('figure')?.setAttribute('hidden', '')
  img.src = asset(photo.file)
  img.alt = photo.alt
})
setPhoto('[data-cover-photo]', wedding.coverPhoto ? { file: wedding.coverPhoto, alt: wedding.names } : photoAt(0))
setPhoto('[data-story-photo]', photoAt(1))
setPhoto('[data-closing-photo]', photoAt(0))

if (wedding.quote) {
  $('quote-text').textContent = wedding.quote.text
  $('quote-source').textContent = wedding.quote.source || ''
} else {
  $('quote-text').textContent = wedding.blessing || ''
}
$('invite-line').textContent = wedding.inviteLine || wedding.welcome
$('closing-text').textContent = wedding.closing || wedding.welcome

wedding.couple.forEach((partner, index) => {
  const bride = index === 0
  const figure = el('figure', { class: 'oval', 'data-reveal': bride ? 'right' : 'left' })
  if (partner.portrait) figure.append(el('img', { class: 'photo', src: asset(partner.portrait), alt: partner.name, loading: 'lazy' }))
  figure.append(
    el('img', { class: 'frame', src: own('frame.webp'), alt: '' }),
    el('img', { class: 'bouquet', src: own('bouquet.webp'), alt: '' }),
  )
  const text = el('div', { class: 'partner-text', 'data-reveal': 'up', style: '--d:.25s' },
    el('h3', { text: partner.name }),
    partner.family && el('p', { text: partner.family }),
  )
  const handle = partner.instagram?.replace(/^@/, '').trim()
  if (handle && /^[\w.]{1,30}$/.test(handle)) {
    const link = el('a', { class: 'social', href: 'https://www.instagram.com/' + handle + '/', target: '_blank', rel: 'noopener', 'aria-label': 'Instagram ' + partner.name })
    link.append(icon('camera', ''))
    text.append(link)
  }
  $('couple').append(el('article', { class: 'partner ' + (bride ? 'bride' : 'groom') }, figure, text))
  if (bride && wedding.couple.length > 1) $('couple').append(el('p', { class: 'amp-script', 'data-reveal': 'zoom', text: '&', 'aria-hidden': 'true' }))
})

/* ---------- events ---------- */
if (wedding.attendanceNote) {
  $('attendance-note').textContent = wedding.attendanceNote
  $('attendance-note').hidden = false
}
const mapLink = (event) => {
  const pin = event.mapPin && /^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/.test(event.mapPin)
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(pin ? event.mapPin : event.mapQuery || event.venue + ', ' + event.address)
}
const stamp = (time) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '')
for (const event of wedding.events) {
  const map = el('a', { class: 'pill small', href: mapLink(event), target: '_blank', rel: 'noopener', 'aria-label': 'Lokasi acara ' + event.title + ' di Google Maps' })
  map.append(icon('pin', ''), 'Lokasi Acara')
  const article = el('article', { class: 'event' },
    el('h3', { text: event.title }),
    el('hr'),
    el('p', { class: 'when', text: event.date }),
    el('p', { class: 'time', text: 'Pukul: ' + event.time }),
    el('address', {}, event.venue, el('br'), event.address),
    map,
  )
  const start = Date.parse(event.startsAt)
  const end = Date.parse(event.endsAt)
  if (Number.isFinite(start) && end > start) {
    article.append(el('a', {
      class: 'cal', target: '_blank', rel: 'noopener', text: 'Simpan ke Google Calendar',
      href: 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
        action: 'TEMPLATE', text: event.title + ' · ' + wedding.names, dates: stamp(start) + '/' + stamp(end), location: event.venue + ', ' + event.address,
      }),
    }))
  }
  $('events').append(article)
}

/* ---------- countdown ---------- */
const starts = wedding.events.map(({ startsAt }) => Date.parse(startsAt)).filter(Number.isFinite)
const target = Math.min(...starts)
if (Number.isFinite(target) && target > Date.now()) {
  const box = $('countdown')
  box.hidden = false
  const tick = () => {
    const left = Math.max(0, Math.floor((target - Date.now()) / 1000))
    const parts = { days: Math.floor(left / 86400), hours: Math.floor(left / 3600) % 24, minutes: Math.floor(left / 60) % 60, seconds: left % 60 }
    for (const [unit, value] of Object.entries(parts)) box.querySelector(`[data-unit="${unit}"]`).textContent = value
    if (!left) clearInterval(timer)
  }
  const timer = setInterval(tick, 1000)
  tick()
}

/* ---------- story & gallery ---------- */
for (const chapter of wedding.story || []) {
  $('chapters').append(el('article', { class: 'chapter', 'data-reveal': 'up' },
    el('h3', { text: chapter.title }),
    chapter.date && el('span', { text: chapter.date }),
    el('p', { text: chapter.text }),
  ))
}
$('cerita').hidden = !wedding.story?.length
$('galeri').hidden = !photos.length

const viewer = $('viewer')
let current = 0
let opener
function show(index) {
  current = (index + photos.length) % photos.length
  $('viewer-img').src = asset(photos[current].file)
  $('viewer-img').alt = photos[current].alt
  $('viewer-pos').textContent = current + 1 + ' / ' + photos.length
}
photos.forEach((photo, index) => {
  const link = el('a', { href: asset(photo.file), 'aria-label': 'Lihat foto: ' + photo.alt, 'data-reveal': index % 2 ? 'right' : 'left', style: `--d:${(index % 4) * 0.08}s` },
    el('img', { src: asset(photo.file), alt: photo.alt, loading: 'lazy' }))
  link.addEventListener('click', (event) => {
    if (typeof viewer.showModal !== 'function' || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    opener = link
    show(index)
    viewer.showModal()
  })
  $('photos').append(link)
})
$('viewer-close').addEventListener('click', () => viewer.close())
$('viewer-prev').addEventListener('click', () => show(current - 1))
$('viewer-next').addEventListener('click', () => show(current + 1))
viewer.addEventListener('click', (event) => { if (event.target === viewer) viewer.close() })
viewer.addEventListener('close', () => opener?.focus({ preventScroll: true }))
viewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') show(current - 1)
  if (event.key === 'ArrowRight') show(current + 1)
})

/* ---------- stream & gift ---------- */
if (wedding.stream || wedding.streamUrl) {
  $('stream').hidden = false
  $('stream-text').textContent = wedding.stream || 'Saksikan pernikahan kami secara langsung melalui tautan berikut.'
  const first = wedding.events[0]
  $('stream-meta').textContent = first ? first.date + ' · ' + first.time : ''
  if (/^https:\/\//.test(wedding.streamUrl || '')) {
    $('stream-link').href = wedding.streamUrl
    $('stream-link').hidden = false
  }
}

const accounts = wedding.giftAccounts || []
if (wedding.gift || accounts.length || wedding.giftAddress) {
  $('gift').hidden = false
  $('gift-text').textContent = wedding.gift || 'Bagi Bapak/Ibu/Saudara/i yang ingin mengirimkan hadiah, dapat melalui tautan di bawah ini.'
  const list = $('gift-list')
  accounts.forEach((account, index) => {
    const copy = el('button', { class: 'copy', type: 'button', text: 'Salin', 'aria-label': 'Salin nomor ' + account.bank })
    copy.addEventListener('click', async () => {
      const digits = account.number.replace(/\s+/g, '')
      try {
        await navigator.clipboard.writeText(digits)
        copy.textContent = 'Tersalin'
        copy.classList.add('done')
      } catch {
        copy.textContent = digits
      }
      setTimeout(() => { copy.textContent = 'Salin'; copy.classList.remove('done') }, 2200)
    })
    list.append(el('div', { class: 'bank-card', style: `--i:${index}` },
      el('span', { class: 'bank', text: account.bank }),
      el('span', { class: 'chip', 'aria-hidden': 'true' }),
      el('span', { class: 'number', text: account.number }),
      el('span', { class: 'holder', text: account.holder }),
      copy,
    ))
  })
  if (wedding.giftAddress) {
    const card = el('div', { class: 'address-card', style: `--i:${accounts.length}` })
    card.append(icon('gift', ''), el('strong', { text: 'Kirim Hadiah' }),
      el('p', { text: 'Nama penerima: ' + wedding.giftAddress.recipient }),
      el('p', { text: wedding.giftAddress.address }))
    list.append(card)
  }
  const toggle = $('gift-toggle')
  toggle.hidden = !list.children.length
  toggle.addEventListener('click', () => {
    const open = list.hidden
    list.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
  })
}

/* ---------- wishes (demo: stored on this device) ---------- */
const form = $('reply')
const status = $('reply-status')
const rawGuest = new URLSearchParams(location.search).get('to')?.trim().slice(0, 80)
const guestbook = !wedding.demo && wedding.guestbook?.url && wedding.guestbook.anonKey ? wedding.guestbook : null
// With a guestbook, a value shaped like an invite code is looked up first so the page never greets "K7M2QX9P".
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const inviteCode = new RegExp(`^(?:[${CODE_ALPHABET}]{6}|[${CODE_ALPHABET}]{8})$`, 'i').test(rawGuest || '') ? rawGuest.toUpperCase() : null
const greet = (name) => {
  $('guest').textContent = name
  form.elements.guest.value = name
}
if (rawGuest && !(guestbook && inviteCode)) greet(rawGuest)
const storeKey = 'invitation:wishes:' + wedding.id
const readWishes = () => {
  try { return JSON.parse(localStorage.getItem(storeKey)) || [] } catch { return [] }
}
const ago = (time) => {
  const minutes = Math.max(0, Math.round((Date.now() - time) / 60000))
  if (minutes < 1) return 'baru saja'
  if (minutes < 60) return minutes + ' menit lalu'
  if (minutes < 1440) return Math.round(minutes / 60) + ' jam lalu'
  return Math.round(minutes / 1440) + ' hari lalu'
}
// One wish row. `attendance` is 'yes', 'no' or empty (no badge).
function wishNode({ name, text, attendance, at }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase() || '?'
  return el('li', {},
    el('span', { class: 'avatar', 'aria-hidden': 'true', text: initials }),
    el('div', { class: 'wish-body' },
      el('div', { class: 'who' },
        el('strong', { text: name }),
        attendance && el('span', { class: 'badge ' + attendance, text: attendance === 'yes' ? 'Hadir' : 'Tidak Hadir' }),
      ),
      el('p', { text }),
      Number.isFinite(at) && el('time', { dateTime: new Date(at).toISOString(), text: ago(at) }),
    ))
}
function renderWishes() {
  const wishes = readWishes()
  $('wish-total').textContent = wishes.length
  $('count-yes').textContent = wishes.filter((w) => w.attendance === 'yes').length
  $('count-no').textContent = wishes.filter((w) => w.attendance === 'no').length
  const list = $('wishes')
  list.replaceChildren()
  if (!wishes.length) list.append(el('li', { class: 'empty', text: 'Belum ada ucapan. Jadilah yang pertama.' }))
  for (const wish of wishes) list.append(wishNode({ name: wish.name, text: wish.wish, attendance: wish.attendance === 'yes' ? 'yes' : 'no', at: wish.at }))
}

const GUESTBOOK_PAGE = 20
const GUESTBOOK_POLL = 30000
const CLOSED = {
  event_not_started: 'Buku tamu belum dibuka. Silakan kembali lagi nanti.',
  event_ended: 'Acara telah selesai dan ucapan tidak lagi diterima. Terima kasih atas doa Anda.',
  event_archived: 'Buku tamu telah ditutup. Terima kasih atas doa dan ucapan Anda.',
  feature_off: 'Formulir ucapan belum tersedia untuk undangan ini.',
  event_not_found: 'Buku tamu untuk undangan ini belum tersedia.',
}

// Shared wishes and RSVP through the Lembar Kabar guestbook API (see README).
async function startGuestbook({ url, anonKey, slug = wedding.id, appUrl }) {
  const note = $('gb-note')
  const retry = $('gb-retry')
  const more = $('wishes-more')
  const list = $('wishes')
  const send = form.querySelector('.send')
  const tally = document.querySelector('#rsvp .tally')
  const radios = form.elements.attendance
  const seen = new Set()
  let gb
  let cursor = null
  let code = null
  let rsvp = false
  let sending = false
  let watching = false

  const setText = (node, value) => { if (node.textContent !== String(value)) node.textContent = value }
  const say = (message) => { note.textContent = message; note.hidden = !message }
  const close = (message) => { form.hidden = true; say(message) }
  const syncEmpty = () => {
    list.querySelector('.empty')?.remove()
    if (!seen.size) list.append(el('li', { class: 'empty', text: 'Belum ada ucapan. Jadilah yang pertama.' }))
  }
  // Add messages we have not shown yet, newest first at the top or older ones at the end.
  const merge = (items, atEnd) => {
    const nodes = items.filter((item) => !seen.has(item.id)).map((item) => {
      seen.add(item.id)
      return wishNode({ name: item.name, text: item.body, attendance: { hadir: 'yes', tidak: 'no' }[item.attendance], at: Date.parse(item.createdAt) })
    })
    if (!nodes.length) return
    list.querySelector('.empty')?.remove()
    if (atEnd) list.append(...nodes)
    else list.prepend(...nodes)
  }
  async function refresh() {
    const [page, summary] = await Promise.allSettled([gb.listMessages({ limit: GUESTBOOK_PAGE }), gb.getSummary()])
    tally.hidden = summary.status !== 'fulfilled'
    if (summary.status === 'fulfilled') {
      setText($('wish-total'), summary.value.total)
      setText($('count-yes'), summary.value.hadir)
      setText($('count-no'), summary.value.tidak)
    }
    if (page.status !== 'fulfilled') return null
    merge(page.value.items)
    syncEmpty()
    list.hidden = false
    return page.value
  }

  async function showCheckin(guest) {
    try {
      const { default: qrcode } = await import('../../vendor/qrcode.mjs')
      // The kiosk scanner accepts the raw code or a /<slug>/u/<code> link; a link needs the guestbook site's address.
      const qr = qrcode(0, 'M')
      qr.addData(appUrl ? appUrl.replace(/\/+$/, '') + '/' + slug + '/u/' + code : code)
      qr.make()
      const size = qr.getModuleCount()
      const quiet = 4
      const ns = 'http://www.w3.org/2000/svg'
      const svg = document.createElementNS(ns, 'svg')
      svg.setAttribute('class', 'ci-qr')
      svg.setAttribute('viewBox', `0 0 ${size + quiet * 2} ${size + quiet * 2}`)
      svg.setAttribute('shape-rendering', 'crispEdges')
      svg.setAttribute('role', 'img')
      svg.setAttribute('aria-label', 'Kode QR check-in untuk ' + guest.name)
      const back = document.createElementNS(ns, 'rect')
      back.setAttribute('width', '100%')
      back.setAttribute('height', '100%')
      back.setAttribute('fill', '#fff')
      const dots = document.createElementNS(ns, 'path')
      let d = ''
      for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) if (qr.isDark(row, col)) d += `M${col + quiet} ${row + quiet}h1v1h-1z`
      dots.setAttribute('d', d)
      dots.setAttribute('fill', '#1d2a21')
      svg.append(back, dots)
      form.after(el('aside', { class: 'checkin', id: 'checkin', 'aria-labelledby': 'ci-title' }, svg,
        el('div', { class: 'ci-text' },
          el('strong', { id: 'ci-title', text: 'Kode check-in' }),
          el('span', { class: 'ci-code', text: code }),
          el('p', { text: 'Tunjukkan kode ini kepada penerima tamu di lokasi acara.' }))))
    } catch { /* the card is a convenience; the form still works */ }
  }

  function paxOptions(max, chosen) {
    const top = Math.min(max, 20)
    const select = form.elements.pax
    select.replaceChildren(...Array.from({ length: top }, (_, i) => el('option', { value: String(i + 1), text: i + 1 + ' orang' })))
    select.value = String(Math.min(Math.max(chosen || 1, 1), top))
  }
  const syncPax = () => { $('pax-field').hidden = !(rsvp && radios.value === 'yes') }

  // Refresh while the section is on screen, never while it is hidden.
  function watch() {
    if (watching) return
    watching = true
    let visible = typeof IntersectionObserver !== 'function'
    setInterval(() => { if (visible && !document.hidden) refresh() }, GUESTBOOK_POLL)
    if (!visible) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }).observe($('rsvp'))
  }

  async function boot() {
    retry.hidden = true
    say('')
    const [event, guest] = await Promise.allSettled([gb.getEvent(), inviteCode ? gb.getGuest(inviteCode) : null])
    if (event.status === 'rejected') {
      say(event.reason?.message || 'Terjadi kendala. Coba lagi sebentar.')
      retry.hidden = false
      return
    }
    const known = guest.status === 'fulfilled' ? guest.value : null
    if (known) {
      code = inviteCode
      greet(known.name)
    } else if (rawGuest) greet(rawGuest)
    const info = event.value
    if (!info) return close(CLOSED.event_not_found)
    rsvp = Boolean(info.features?.rsvp)
    form.querySelector('.attend').hidden = !rsvp
    radios.forEach((radio) => { radio.required = rsvp })
    tally.querySelectorAll('.yes, .no').forEach((node) => { node.hidden = !rsvp })
    if (info.state === 'active' && info.features?.embed !== false) {
      form.hidden = false
      paxOptions(known?.maxPax > 0 ? known.maxPax : 5, known?.rsvpPax)
      if (rsvp && known?.rsvpStatus) radios.value = known.rsvpStatus === 'hadir' ? 'yes' : 'no'
      syncPax()
    } else {
      close(CLOSED[info.state === 'active' ? 'feature_off' : 'event_' + info.state] || CLOSED.feature_off)
    }
    const page = await refresh()
    cursor = page?.next || null
    more.hidden = !cursor
    // Kartu QR hanya untuk paket yang menyertakan QR undangan (fitur `qr` di buku tamu).
    if (known && info.features?.qr !== false) showCheckin(known)
    watch()
  }

  more.addEventListener('click', async () => {
    if (!cursor) return
    more.disabled = true
    try {
      const page = await gb.listMessages({ limit: GUESTBOOK_PAGE, ...cursor })
      merge(page.items, true)
      cursor = page.next
      more.hidden = !cursor
    } catch (error) {
      status.textContent = error.message || 'Ucapan lainnya belum bisa dimuat. Coba lagi.'
    }
    more.disabled = false
  })
  radios.forEach((radio) => radio.addEventListener('change', syncPax))
  retry.addEventListener('click', boot)

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (sending) return
    const data = new FormData(form)
    const name = String(data.get('guest') || '').trim()
    const wish = String(data.get('wish') || '').trim()
    const attendance = data.get('attendance')
    if (!name || !wish || (rsvp && !attendance)) {
      status.textContent = rsvp ? 'Mohon isi nama, ucapan, dan konfirmasi kehadiran.' : 'Mohon isi nama dan ucapan.'
      form.querySelector(':invalid')?.focus()
      return
    }
    sending = true
    send.disabled = true
    const label = send.textContent
    send.textContent = 'Mengirim…'
    status.textContent = ''
    try {
      // Retrying the same content reuses the client's idempotency key, so a lost response never doubles a wish.
      const result = await gb.submit({
        name, wish, code,
        attendance: rsvp ? attendance : null,
        pax: rsvp && attendance === 'yes' ? Number(data.get('pax')) || 1 : null,
      })
      status.textContent = 'Terima kasih atas ucapan dan doanya.' + (result.awaitingModeration ? ' Ucapan Anda akan tampil setelah ditinjau oleh kedua mempelai.' : '')
      form.elements.wish.value = ''
      if (result.approved) {
        merge([{ id: result.id, name, body: wish, attendance: rsvp ? { yes: 'hadir', no: 'tidak' }[attendance] : null, createdAt: new Date().toISOString() }])
      }
      refresh()
    } catch (error) {
      if (error.reason !== 'event_not_found' && CLOSED[error.reason]) {
        close(CLOSED[error.reason])
        status.textContent = ''
      } else if (error.reason === 'invalid_code') {
        code = null
        $('checkin')?.remove()
        status.textContent = error.message + ' Silakan kirim sekali lagi.'
      } else {
        status.textContent = error.message || 'Terjadi kendala. Coba lagi sebentar.'
      }
    } finally {
      sending = false
      send.disabled = false
      send.textContent = label
    }
  })

  try {
    gb = (await import('../../vendor/guestbook-client.js')).createGuestbook({ url, anonKey, slug })
  } catch {
    return say('Formulir ucapan belum tersedia.')
  }
  boot()
}

if (wedding.demo) {
  $('demo-note').hidden = false
  renderWishes()
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const data = new FormData(form)
    const name = String(data.get('guest') || '').trim()
    const wish = String(data.get('wish') || '').trim()
    const attendance = data.get('attendance')
    if (!name || !wish || !attendance) {
      status.textContent = 'Mohon isi nama, ucapan, dan konfirmasi kehadiran.'
      form.querySelector(':invalid')?.focus()
      return
    }
    try {
      localStorage.setItem(storeKey, JSON.stringify([{ name, wish, attendance, at: Date.now() }, ...readWishes()].slice(0, 50)))
      status.textContent = 'Terima kasih atas ucapan dan doanya.'
      form.elements.wish.value = ''
      renderWishes()
    } catch {
      status.textContent = 'Ucapan tidak tersimpan. Penyimpanan perangkat tidak tersedia.'
    }
  })
} else {
  form.hidden = true
  document.querySelector('#rsvp .tally').hidden = true
  $('wishes').hidden = true
  if (guestbook) startGuestbook(guestbook)
  else {
    const email = wedding.contactEmail?.trim()
    if (email && /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(email)) {
      form.before(el('a', { class: 'pill small', href: 'mailto:' + email, text: 'Kirim ucapan lewat email' }))
    } else {
      form.before(el('p', { text: 'Formulir ucapan belum tersedia.' }))
    }
  }
}

/* ---------- music ---------- */
let player
const music = $('music')
{
  player = new Audio(wedding.music && wedding.music !== 'garden-theme.mp3'
    ? asset(wedding.music)
    : new URL('./assets/clear-air.mp3', import.meta.url).href)
  player.addEventListener('playing', () => window.showMusicCredit(music, player.src))
  player.volume = 0.48
  player.loop = true
  player.preload = 'none'
  music.hidden = false
  const sync = () => {
    music.setAttribute('aria-pressed', String(!player.paused))
    music.setAttribute('aria-label', player.paused ? 'Putar musik' : 'Jeda musik')
  }
  player.addEventListener('play', sync)
  player.addEventListener('pause', sync)
  music.addEventListener('click', () => (player.paused ? player.play().catch(() => {}) : player.pause()))
}

/* ---------- reveals & parallax ---------- */
let observer
function watchReveals() {
  const nodes = document.querySelectorAll('[data-reveal]')
  if (reducedMotion || typeof IntersectionObserver !== 'function') {
    nodes.forEach((node) => node.classList.add('in'))
    return
  }
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('in')
      observer.unobserve(entry.target)
    }
  }, { threshold: .18, rootMargin: '0px 0px -6% 0px' })
  nodes.forEach((node) => observer.observe(node))
}

const hero = $('pembuka')
const depthNodes = [...hero.querySelectorAll('[data-depth]')]
let ticking = false
function parallax() {
  ticking = false
  const y = Math.min(scrollY, hero.offsetHeight)
  for (const node of depthNodes) node.style.transform = `translate3d(0, ${(y * Number(node.dataset.depth)).toFixed(1)}px, 0)`
}
if (!reducedMotion) {
  addEventListener('scroll', () => {
    if (!ticking) requestAnimationFrame(parallax)
    ticking = true
  }, { passive: true })
}

/* ---------- cover ---------- */
const cover = $('sampul')
const main = $('isi')
function begin() {
  document.body.classList.remove('locked')
  document.body.classList.add('opened')
  main.inert = false
  watchReveals()
}
const shortcut = location.hash && document.getElementById(location.hash.slice(1))
if (shortcut && shortcut !== cover) {
  cover.hidden = true
  begin()
  requestAnimationFrame(() => shortcut.scrollIntoView())
} else {
  main.inert = true
  scrollTo(0, 0)
  $('open-invitation').addEventListener('click', () => {
    player?.play().catch(() => {})
    begin()
    hero.focus({ preventScroll: true })
    if (reducedMotion) {
      cover.hidden = true
      return
    }
    cover.classList.add('leaving')
    cover.addEventListener('animationend', (event) => { if (event.target === cover) cover.hidden = true })
  }, { once: true })
}
