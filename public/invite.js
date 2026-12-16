import { event } from './content.js'
import { date, time, maps } from './details.js'

const key = '1707.guest.v1'
let guestId
try { guestId = localStorage.getItem(key) } catch {}

async function rsvp(action, data = {}) {
  if (!guestId) {
    guestId = crypto.randomUUID()
    try { localStorage.setItem(key, guestId) } catch {}
  }
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)
  try {
    const response = await fetch('/api/rsvp', {
      method:'POST', headers:{'content-type':'application/json'},
      body:JSON.stringify({action, guestId, ...data}), signal:controller.signal,
    })
    if (!response.ok) throw Error('RSVP unavailable')
    const {record} = await response.json()
    if (action === 'save' && record?.attending !== data.attending) throw Error('Unconfirmed')
    return record
  } finally {
    clearTimeout(timeout)
  }
}

async function share(status) {
  try {
    if (navigator.share) await navigator.share({title:event.name, url:event.url})
    else {
      await navigator.clipboard.writeText(event.url)
      status.textContent = 'Invite link copied.'
    }
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = 'Share this link — ' + event.url
  }
}

export function showInvite(stage, replay, archive) {
  stage.innerHTML = `
    <section class="ticket">
      <div class="bar"><span>Migration successful</span><span>NYE // 27</span></div>
      <div class="body">
        <p class="eyebrow">You made it to 2027</p>
        <h1>You've got<br><span>a party!</span></h1>
        <p class="party-name">${event.name}</p>
        <div class="details">
          <div><b>When</b><div>${date}<br>${time} onwards</div></div>
          <div><b>Where</b><div>${event.venue}<br>${event.address}</div></div>
        </div>
        <p class="tagline">Your presence is mandatory. <span>(Legally, no.)</span></p>
        <div id="reply"></div>
        <div class="actions">
          <a href="${maps}" target="_blank" rel="noopener noreferrer">Directions ↗</a>
          <a download="1707.ics" href="/party.ics">Add to calendar</a>
          <button id="share">Share invite</button>
        </div>
        <p id="share-status" role="status"></p>
        <p class="host">Host contact • ${event.contact}</p>
      </div>
      <div class="tools"><button id="archive">Quarantine archive</button><button id="replay">Replay system failure</button></div>
      <p class="signature">1707.BEER — Responsibly irresponsible since 2026</p>
    </section>`
  const $ = s => stage.querySelector(s)
  $('#share').onclick = () => share($('#share-status'))
  $('#replay').onclick = replay
  $('#archive').onclick = archive
  const reply = $('#reply')
  let record
  let busy = false

  function confirmed() {
    reply.innerHTML = `
      <div class="confirmed" role="status">
        <h2>${record.attending ? 'Clearance confirmed' : 'Exemption approved'}</h2>
        <p></p>
        ${record.attending ? '<button id="pass" class="secondary">Save pass</button>' : ''}
        <button id="edit" class="secondary">Edit RSVP</button>
        <small role="alert"></small>
      </div>`
    reply.querySelector('p').textContent = record.name + (record.attending
      ? ' // See you at the extraction point.' : ' // We will miss you.')
    $('#edit').onclick = () => choices(true)
    if (record.attending) {
      const save = $('#pass')
      save.onclick = async () => {
        save.disabled = true
        try {
          const {downloadPass} = await import('./pass.js')
          await downloadPass(record.name)
        } catch {
          reply.querySelector('small').textContent = 'Could not download pass. Your RSVP is saved.'
        } finally { save.disabled = false }
      }
    }
  }

  function choices(edit = false) {
    reply.innerHTML = `
      <div class="responses" role="group" aria-label="RSVP">
        <button class="primary" aria-pressed="false">I'm in</button>
        <button class="secondary" aria-pressed="false">Can't make it</button>
      </div>
      <form hidden id="rsvp">
        <label>Display name<input required name="name" autocomplete="given-name" maxlength="60" pattern=".*\\S.*"></label>
        <label>Note to host (optional)<textarea name="note" rows="2" maxlength="240"></textarea></label>
        <small>Only the host sees your reply. Edit it here on this browser.</small>
        <button class="primary" type="submit">Send RSVP</button>
        <p role="alert"></p>
      </form>`
    const form = $('#rsvp')
    const buttons = [...reply.querySelectorAll('.responses button')]
    const submit = form.querySelector('button')
    let attending
    function select(value) {
      attending = value
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(value === (i === 0))))
      form.hidden = false
      submit.textContent = value ? "Confirm I'm in" : "Confirm I can't make it"
      form.elements.namedItem('name').focus()
      form.scrollIntoView({block:'nearest'})
    }
    buttons.forEach((button, i) => { button.onclick = () => select(i === 0) })
    if (edit) {
      form.elements.namedItem('name').value = record.name
      form.elements.namedItem('note').value = record.note
      select(record.attending)
    }
    form.onsubmit = async e => {
      e.preventDefault()
      if (busy) return
      busy = true
      const values = Object.fromEntries(new FormData(form))
      for (const control of [...buttons,...form.elements]) control.disabled = true
      $('#replay').disabled = true
      submit.textContent = 'Sending...'
      form.querySelector('p').textContent = ''
      try {
        record = await rsvp('save', {...values, attending})
        confirmed()
        reply.scrollIntoView({block:'nearest'})
      } catch {
        for (const control of [...buttons,...form.elements]) control.disabled = false
        form.querySelector('p').textContent = 'Couldn’t confirm your RSVP. Try again or contact the host. ' + event.contact
        submit.textContent = 'Retry RSVP'
      } finally {
        busy = false
        $('#replay').disabled = false
      }
    }
  }

  if (guestId) {
    reply.textContent = 'Checking RSVP...'
    rsvp('read').then(saved => {
      if (!reply.isConnected) return
      record = saved
      if (record) confirmed()
      else choices()
    }).catch(() => {
      if (!reply.isConnected) return
      choices()
      reply.insertAdjacentHTML('afterbegin','<p role="alert">Couldn’t check your RSVP. Sending again updates your reply.</p>')
    })
  } else choices()
}
