import { artifacts, story } from './content.js'
import { showInvite } from './invite.js'

const $ = s => document.querySelector(s)
const stage = $('main')
const boot = stage.innerHTML
const sound = $('#audio')
const skip = $('#skip')
let audio
let scene

function chime(frequency = 680) {
  if (!audio || sound.ariaPressed !== 'true' || document.hidden) return
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  oscillator.type = 'triangle'
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.1, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .22)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start()
  oscillator.stop(audio.currentTime + .23)
}

sound.onclick = () => {
  audio ??= new AudioContext()
  sound.ariaPressed = String(sound.ariaPressed !== 'true')
  if (sound.ariaPressed === 'true') { audio.resume(); chime() }
  else audio.suspend()
}
if (!window.AudioContext) sound.hidden = true

function enter(id, html) {
  scene = id
  document.body.dataset.scene = id
  skip.hidden = id === 'invite'
  stage.innerHTML = html
  window.scrollTo(0, 0)
  stage.focus({preventScroll:true})
}

function start() {
  enter('boot', boot)
  $('#accept').onclick = chat
}

function chat() {
  chime()
  enter('chat', `
    <section class="window">
      <div class="bar"><span>Private channel</span><i class="bars"></i></div>
      <div class="body">
        <div class="sender">
          <img src="/hourglass.svg" width="46" alt="">
          <div><h2>You <em> / 2027</em></h2><small>Online (temporally impossible)</small></div>
        </div>
        <div id="thread" aria-live="polite"></div>
        <div class="choices">${story.replies.map(([label]) => `<button class="secondary">${label}</button>`).join('')}</div>
      </div>
    </section>`)
  const thread = $('#thread')
  function add(line, fromMe = false) {
    const message = document.createElement('p')
    if (fromMe) message.className = 'me'
    message.textContent = line
    thread.append(message)
  }
  story.greeting.forEach(line => add(line))
  document.querySelectorAll('.choices button').forEach((button, i) => {
    button.onclick = () => {
      const [reply, response] = story.replies[i]
      thread.replaceChildren()
      add(reply, true)
      add(response)
      story.warning.forEach(line => add(line))
      $('.choices').innerHTML = '<button class="primary">Show me the report <i class="next"></i></button>'
      $('.choices button').onclick = incident
      $('.choices button').focus({preventScroll:true})
      chime(860)
    }
  })
}

function incident() {
  chime(169)
  enter('incident', `
    <section class="window danger" aria-labelledby="issue">
      <div class="bar"><span>Incident № 2026-1231</span><b>Critical</b></div>
      <div class="body">
        <div class="warning" aria-hidden="true">!</div>
        <h2 id="issue">Year integrity<br><em>check failed</em></h2>
        <p id="cause">The Great Meme Reset did not reset anything.</p>
        <button class="primary">Review the damage <i class="next"></i></button>
      </div>
    </section>`)
  $('.danger button').onclick = purge
}

// Shuffle once per page, keeping at least two local references in each run.
function sample(items, n) {
  const pool = items.slice()
  return Array.from({length:n}, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
}
const queue = [...sample(artifacts.slice(0,4), 2), ...sample(artifacts.slice(4), 3)]

function purge() {
  enter('purge', `
    <section class="window">
      <div class="bar">Quarantine register <span id="folio"></span></div>
      <div class="body">
        <h2>Deleting <em>2026</em></h2>
        <div class="meter"><div><b></b></div><output></output></div>
        <div id="logs" aria-live="polite" aria-atomic="true">
          <b></b><p></p><div id="reason"></div>
        </div>
        <div class="file-actions">
          <button id="previous" aria-label="Previous file"><i class="next"></i></button>
          <button class="primary" id="resolve"><span></span><i class="next"></i></button>
        </div>
      </div>
    </section>`)
  // Turn one page per action. Both the order and the file remain stable while reading.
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
      percent === 67 ? 'WHY IS IT ALWAYS 67' : ''
    $('#previous').disabled = index === 0
    $('#resolve span').textContent = last ? 'Inspect invitation' : decision
    if (index === 0 && document.activeElement === $('#previous')) $('#resolve').focus()
    chime(250 + percent * 4)
  }
  $('#previous').onclick = () => { index--; renderFile() }
  $('#resolve').onclick = () => {
    if (index === queue.length - 1) return notification()
    index++
    renderFile()
  }
  renderFile()
}

function notification() {
  chime(990)
  enter('toast', `
    <section class="window mail">
      <div class="bar">Temporal post <span>1 unread</span></div>
      <div class="body">
        <img src="/dispatch.webp" width="148" alt="">
        <h2>You’ve got <em>a party!</em></h2>
        <p>A New Year invitation was recovered.</p>
        <dl class="readout">
          <div><dt>Sender</dt><dd>2027</dd></div>
          <div><dt>Recipient</dt><dd>You (unfortunately)</dd></div>
        </dl>
        <button class="primary" id="open">Open invitation <i class="next"></i></button>
        <button id="remind">Remind me in 2028</button>
        <p id="denied" role="status"></p>
      </div>
    </section>`)
  $('#remind').onclick = () => {
    $('#denied').textContent = 'Request denied. 2028 is not currently supported.'
  }
  $('#open').onclick = authorize
}

function authorize() {
  enter('escape', `
    <section class="window">
      <div class="bar">You / 2027 <i class="bars"></i></div>
      <div class="body">
        <p class="error">Delivery error · Content located on the other side of midnight.</p>
        <h2>Escape <em>2026</em></h2>
        ${story.escape.map(line => `<p>${line}</p>`).join('')}
        <div id="swipe" aria-hidden="true"><i></i><i></i><i></i></div>
        <button class="primary">Release the lock <i class="next"></i></button>
      </div>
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
  $('.window button').onclick = portal
}

function portal() {
  if (scene !== 'escape') return
  chime(430)
  enter('portal', `
    <section class="exit">
      <div class="tunnel" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i>
      </div>
      <p class="eyebrow">Departure authorised</p>
      <h1>2026</h1>
      <p>Last call for this timeline.</p>
      <button class="primary" id="cross">Cross midnight <i class="next"></i></button>
    </section>`)
  $('#cross').onclick = () => {
    chime(820)
    const panel = $('.exit')
    panel.classList.add('arrived')
    panel.querySelector('.eyebrow').textContent = 'Connection established'
    panel.querySelector('h1').textContent = '2027'
    panel.querySelector('h1 + p').textContent = 'Cultural baggage not transferred.'
    $('#cross').outerHTML = '<button class="primary" id="collect">Collect invitation <i class="next"></i></button>'
    $('#collect').onclick = invite
    stage.focus({preventScroll:true})
  }
}

function invite() {
  enter('invite', '')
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
  if (e.key === 'Escape' && scene !== 'invite') invite()
})
$('#files').innerHTML = artifacts.map(([name, note]) => `<article><b>${name}</b><p>${note}</p></article>`).join('')
let seen
try { seen = sessionStorage.getItem('seenReveal') } catch {}
if (seen) invite()
else { scene = 'boot'; $('#accept').onclick = chat }
