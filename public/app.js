import { artifacts, story } from './content.js'
import { showInvite } from './invite.js'

const $ = s => document.querySelector(s)
const stage = $('main')
const boot = stage.innerHTML
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const sound = $('#audio')
const skip = $('#skip')
let audio
let scene
let frame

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

// One cancellable clock for all story beats. Ignore time spent in the background.
function timeline(ticks) {
  cancelAnimationFrame(frame)
  let elapsed = 0, previous = performance.now()
  function update(now) {
    elapsed += Math.max(0, Math.min(100, now - previous))
    previous = now
    if (elapsed >= ticks[0][0]) {
      const [, action] = ticks.shift()
      if (ticks.length) frame = requestAnimationFrame(update)
      action()
    } else frame = requestAnimationFrame(update)
  }
  frame = requestAnimationFrame(update)
}

function enter(id, html) {
  cancelAnimationFrame(frame)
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
      <div class="bar"><span>1707 // Messenger</span><i class="bars"></i></div>
      <div class="body">
        <div class="sender"><div class="avatar">?</div>
          <div><h2>YOU // 2027</h2><small>Online (temporally impossible)</small></div>
        </div>
        <div id="thread" aria-live="polite"></div>
        <div class="choices">${story.replies.map(([label]) => `<button class="secondary">${label}</button>`).join('')}</div>
      </div>
    </section>`)
  const thread = $('#thread')
  const add = (line, fromMe = false) => {
    const message = document.createElement('p')
    if (fromMe) message.className = 'me'
    message.textContent = line
    thread.append(message)
  }
  function messages(lines) {
    thread.innerHTML = ''
    lines.forEach((line, index) => {
      add(line)
      thread.lastChild.style.animationDelay = index * 0.48 + 's'
    })
  }
  messages(story.greeting)
  thread.onclick = () => thread.classList.add('instant')
  document.querySelectorAll('.choices button').forEach((button, i) => {
    button.onclick = () => {
      const [reply, response] = story.replies[i]
      messages([response, ...story.warning])
      add(reply, true)
      thread.prepend(thread.lastChild)
      $('.choices').innerHTML = '<button class="primary">Continue <i class="next"></i></button>'
      $('.choices button').onclick = incident
      $('.choices button').focus({preventScroll:true})
      chime(860)
      timeline([[4800, incident]])
    }
  })
}

function incident() {
  chime(169)
  enter('incident', `
    <section class="window danger" role="alertdialog" aria-labelledby="issue" aria-describedby="cause">
      <div class="bar"><span>Incident #2026-1231</span><b>Critical</b></div>
      <div class="body">
        <div class="warning" aria-hidden="true">!</div>
        <h2 id="issue">Year integrity<br>check failed</h2>
        <p id="cause">The Great Meme Reset did not reset anything.</p>
        <button class="primary">Acknowledge incident</button>
      </div>
    </section>`)
  $('.danger button').onclick = purge
  $('.danger button').focus({preventScroll:true})
  timeline([[3300, purge]])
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
      <div class="bar">1707.BEER // Simulation <i class="bars"></i></div>
      <div class="body">
        <h2>Deleting 2026</h2>
        <p class="path">/YEAR_2026/CULTURAL_CACHE</p>
        <div id="logs"></div>
        <div class="meter"><div><b></b></div><output></output></div>
        <p id="reason" role="status"></p>
      </div>
    </section>`)
  function progress(percent, count, reason = '') {
    $('.meter b').style.width = percent + '%'
    $('output').textContent = percent + '%'
    $('#reason').textContent = reason
    $('#logs').innerHTML = queue.slice(0, count).map(([file, joke]) =>
      `<div><b>&gt; ${file}</b><p>${joke}</p></div>`).join('')
    chime(250 + percent * 4)
  }
  progress(6, 1)
  timeline([
    [1100, () => progress(34, 2)],
    [2200, () => progress(67, 3, 'WHY IS IT ALWAYS 67')],
    [4200, () => progress(84, 4)],
    [5300, () => progress(99, 5, 'FAILED // An invitation is blocking shutdown.')],
    [7400, notification],
  ])
}

function notification() {
  chime(990)
  enter('toast', `
    <section class="window retro">
      <div class="bar">1707 Mail // 1 unread</div>
      <div class="body">
        <img src="/mail.svg" width="100" alt="">
        <h2>You've got a party!</h2>
        <p>A New Year invitation was recovered.</p>
        <p>Sender &nbsp; 2027<br>Recipient &nbsp; You (unfortunately)</p>
        <button id="open">Open invitation</button>
        <button id="remind">Remind me in 2028</button>
        <p id="denied" role="status"></p>
      </div>
    </section>`)
  $('#remind').onclick = () => {
    cancelAnimationFrame(frame)
    $('#denied').textContent = 'Request denied. 2028 is not currently supported.'
  }
  $('#open').onclick = authorize
  timeline([[6300, authorize]])
}

function authorize() {
  enter('escape', `
    <section class="window">
      <div class="bar">YOU // 2027 <i class="bars"></i></div>
      <div class="body">
        <p class="error">ERROR // Content located on the other side of midnight.</p>
        <h2>Escape 2026</h2>
        ${story.escape.map(line => `<p>${line}</p>`).join('')}
        <div id="swipe" aria-hidden="true"><i></i><i></i><i></i></div>
        <button class="primary">Tap to escape</button>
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
    <div class="tunnel" aria-hidden="true">
      ${Array.from({length:20}, (_, i) => `<i style="animation-delay:-${i * .078}s"></i>`).join('')}
    </div>
    <section class="exit" aria-live="polite">
      <p>Authorization granted // 1707.BEER</p>
      <h1 class="fracture" aria-label="2026"><span>2</span><span>0</span><span>2</span><span>6</span></h1>
      <p>Exiting 2026...</p>
    </section>`)
  const arrival = () => {
    $('.exit').innerHTML = '<p class="arrived">Destination</p><h1>2027</h1><p>Cultural baggage not transferred</p>'
    chime(820)
  }
  timeline(reduced.matches ? [[350, arrival], [1000, invite]] : [
    [1450, arrival],
    [2600, () => $('.exit p:last-child').textContent = 'Connection established'],
    [3200, invite],
  ])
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
    cancelAnimationFrame(frame)
    skip.onclick = null
    skip.textContent = 'View invite'
    skip.hidden = false
  }
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && scene !== 'invite') invite()
})
$('#files').innerHTML = artifacts.map(([name, note]) => `<article><b>${name}</b><p>${note}</p></article>`).join('')
for (let n = 0; n < 90; n++) {
  const star = document.createElement('b')
  star.style.cssText = `left:${Math.random()*100}%;top:${Math.random()*88}%;animation-delay:-${Math.random()*4}s;color:${['#9e91fc','#78ddff','#fff','#ec61dd'][n%4]}`
  $('.stars').append(star)
}
let seen
try { seen = sessionStorage.getItem('seenReveal') } catch {}
if (seen) invite()
else { scene = 'boot'; $('#accept').onclick = chat }
