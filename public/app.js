import { artifacts, files, story } from './content.js'
import { showInvite } from './invite.js'
import { createField } from './field.js'
import { caption } from './sky.js'

const $ = s => document.querySelector(s)
const stage = $('main')
const boot = stage.innerHTML
const sound = $('#audio')
const skip = $('#skip')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const field = createField($('canvas'), reduced)
const clock = new Intl.DateTimeFormat('en-GB', {timeZone:'Asia/Kolkata', timeStyle:'medium'})
function tick() { $('time').textContent = clock.format(Date.now()) + ' IST' }
tick()
setInterval(tick, 1000)

// Each confirmed guest is a star. Keep the last chart if a refresh fails.
async function chart() {
  if (!field || scene === 'invite' || document.hidden) return
  try {
    const response = await fetch('/api/guests', {cache:'no-store', signal:AbortSignal.timeout(10000)})
    if (!response.ok) return
    const {names} = await response.json()
    field.setGuests(names)
    $('#figure').textContent = caption(names.length)
  } catch {}
}
setInterval(chart, 30000)
document.addEventListener('visibilitychange', chart)

let audio
let sweep
let scene

function chime(frequency = 680, duration = .18, end = frequency) {
  if (!audio || sound.ariaPressed !== 'true' || document.hidden) return
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  oscillator.frequency.exponentialRampToValueAtTime(end, audio.currentTime + duration)
  gain.gain.setValueAtTime(.001, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(.09, audio.currentTime + duration*.18)
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + duration)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + duration)
  return oscillator
}

sound.onclick = () => {
  audio ??= new AudioContext()
  sound.ariaPressed = String(sound.ariaPressed !== 'true')
  if (sound.ariaPressed === 'true') { audio.resume(); chime() }
  else audio.suspend()
}
if (!window.AudioContext) sound.hidden = true

function enter(id, status, html) {
  scene = id
  document.body.dataset.scene = id
  skip.hidden = id === 'invite'
  $('#state').textContent = status
  stage.innerHTML = html
  window.scrollTo(0, 0)
  stage.focus({preventScroll:true})
}

function start() {
  enter('boot', 'Receiver online', boot)
  $('#accept').onclick = chat
  chart()
}

// Printing is cosmetic. The log stays readable and every command works immediately.
function printLines(lines) {
  const thread = $('#thread')
  thread.replaceChildren()
  lines.forEach(([sender, line], i) => {
    const message = document.createElement('p')
    message.style.setProperty('--line', i)
    const prefix = document.createElement('b')
    prefix.textContent = sender
    message.append(prefix, line)
    thread.append(message)
  })
}

function chat() {
  chime(340, .22, 660)
  enter('chat', 'Channel open', `
    <section>
      <div class="bar"><span>Private channel</span><b>Online</b></div>
      <h2>You <em>// 2027</em></h2>
      <div id="thread" aria-live="polite"></div>
      <div class="choices">${story.replies.map(([label], i) =>
        `<button class="secondary"><kbd>${i+1}</kbd>${label}</button>`).join('')}</div>
    </section>`)
  printLines(story.greeting.map(line => ['RX', line]))
  document.querySelectorAll('.choices button').forEach((button, i) => {
    button.onclick = () => {
      const [reply, response] = story.replies[i]
      printLines([['TX', reply], ['RX', response], ...story.warning.map(line => ['RX', line])])
      $('#state').textContent = 'Fault detected'
      $('.choices').outerHTML = `
        <div class="danger">
          <div class="bar"><span>Auto diagnostic / 1231</span><b>Critical</b></div>
          <h2>Year integrity check failed</h2>
          <p>${story.grout}</p>
          <button class="primary">Review the damage</button>
        </div>`
      $('.danger button').onclick = purge
      stage.focus({preventScroll:true})
      chime(260, .45, 92)
    }
  })
}

// Shuffle the five files once so backtracking always returns to the same joke.
const queue = files.slice()
for (let i = queue.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i+1))
  const swap = queue[i]
  queue[i] = queue[j]
  queue[j] = swap
}

function purge() {
  enter('purge', 'Awaiting input', `
    <section>
      <div class="bar">Quarantine <span id="folio"></span></div>
      <h2>Deleting 2026</h2>
      <div class="meter"><div><b></b></div><output></output></div>
      <div id="logs" aria-live="polite" aria-atomic="true">
        <b></b><p></p><div id="reason"></div>
      </div>
      <div class="mail" hidden>
        <div class="bar">Recovered mail <b>1 unread</b></div>
        <p>${story.gta}</p>
      </div>
      <div class="file-actions">
        <button id="previous" aria-label="Previous file">←</button>
        <button class="primary" id="resolve"><span></span></button>
      </div>
      <button id="remind" hidden>Remind me in 2028</button>
      <p id="denied" role="status"></p>
    </section>`)
  $('#remind').onclick = () => {
    $('#denied').textContent = 'Request denied. 2028 is not currently supported.'
  }
  const percentages = [6, 34, 67, 84, 99]
  let index = 0
  function renderFile() {
    const [file, joke, decision] = queue[index]
    const percent = percentages[index]
    const last = index === queue.length - 1
    $('#folio').textContent = 'File 0' + (index + 1) + ' / 05'
    $('.meter b').style.width = percent + '%'
    $('output').textContent = percent + '%'
    $('#logs b').textContent = file
    $('#logs p').textContent = joke
    $('#reason').textContent = last ? 'Shutdown blocked by an invitation.' :
      percent === 67 ? story.sixSeven : ''
    $('#previous').disabled = index === 0
    $('.mail').hidden = $('#remind').hidden = !last
    $('#denied').textContent = ''
    $('#state').textContent = last ? 'Mail recovered' : 'Awaiting input'
    $('#resolve span').textContent = last ? 'Open invitation' : decision
    if (index === 0 && document.activeElement === $('#previous')) $('#resolve').focus()
    chime(250 + percent * 4)
  }
  $('#previous').onclick = () => { index--; renderFile() }
  $('#resolve').onclick = () => {
    if (index === queue.length - 1) return authorize()
    index++
    renderFile()
  }
  renderFile()
}

function authorize() {
  chime(530, .32, 990)
  enter('escape', 'Transfer armed', `
    <section>
      <div class="bar">Transfer / 2026 → 2027</div>
      <p class="error">File located on the other side of midnight.</p>
      <h2>Escape 2026</h2>
      <p>${story.jensen}</p>
      <button id="swipe" class="primary"><span>Swipe up or tap to launch</span></button>
    </section>`)
  const area = $('#swipe')
  let origin
  area.onpointerdown = e => {
    if (!e.isPrimary) return
    origin = e
    area.setPointerCapture(e.pointerId)
  }
  area.onpointermove = e => {
    if (!origin || origin.pointerId !== e.pointerId) return
    const up = origin.clientY - e.clientY
    if (up > 70 && up > Math.abs(e.clientX - origin.clientX) * 1.3) portal()
  }
  area.onpointerup = area.onpointercancel = () => { origin = null }
  area.onclick = portal
}

function portal() {
  if (scene !== 'escape') return
  if (reduced.matches || !field) return invite()
  enter('portal', 'In transit', `
    <section class="flight" role="status">
      <span>2026 → 2027</span>
      <button id="fast">Fast forward »</button>
    </section>`)
  $('#fast').onclick = invite
  sweep = chime(62, 3, 1120)
  field.fly(invite)
}

function invite() {
  if (scene === 'invite') return
  if (scene === 'portal') {
    sweep?.stop()
    chime(960, .4, 640)
  }
  enter('invite', 'Link stable', '')
  field?.reset()
  try { sessionStorage.setItem('seenReveal', '1') } catch {}
  showInvite(stage, start, () => $('dialog').showModal())
}

skip.onclick = e => {
  e.preventDefault()
  invite()
}
window.addEventListener('error', e => {
  if (e instanceof ErrorEvent && scene !== 'invite') {
    skip.onclick = null
    skip.textContent = 'View invite'
    skip.hidden = false
  }
})
document.addEventListener('keydown', e => {
  if (scene === 'invite' || e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === 'Escape') return invite()
  if (e.key === 'ArrowLeft') $('#previous')?.click()
  if (/^[123]$/.test(e.key)) $('.choices .secondary:nth-child(' + e.key + ')')?.click()
  if (e.key === 'Enter' && (e.target === stage || e.target === document.body)) {
    e.preventDefault()
    $('main .primary, #fast')?.click()
  }
})
$('#files').innerHTML = artifacts.map(([name, note]) => `<article><b>${name}</b><p>${note}</p></article>`).join('')
let seen
try { seen = sessionStorage.getItem('seenReveal') } catch {}
if (seen || location.hash === '#invite') invite()
else start()
