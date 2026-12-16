export const event = {
  name: 'The 1707 New Year Incident',
  url: 'https://1707.beer/',
  timezone: 'Asia/Kolkata',
}

// Each reference has one home in the story. The archive reuses the same lines.
const late = 'Jaldi, the late! You said “bas 5 min” in 2026. It’s 2027 here.'
const grout = 'There’s a gap in the timeline.\nSuggested fix: Grout bhar denge.'
const sixSeven = 'WHY IS IT ALWAYS 67'
const gta = 'We got a New Year plan before GTA 6.\nWait. GTA 6 is out.\nWe got GTA 6 before you guys picked a plan.'
const jensen = 'Jensen Huang left NVIDIA and came back before you left the house.'

export const files = [
  ['VARUN_DHAWAN.PNG', 'Face ID 50% complete. Waiting for the other half to smile.', 'Accept half a smile'],
  ['SANTY_IPHONE.EMI', '₹3 lakh device detected. Balance insufficient for auto home.', 'Waive the EMI'],
  ['PUNCH.MONKEY', 'Emotional support plushie granted automatic clearance.', 'Clear the plushie'],
  ['SAIF_ALI_KHAN.GHEE', 'Asked Saif to bring something for the party. Two years’ supply of Gowardhan ghee is now en route.', 'Cancel the butter'],
  ['RAVI_KISHAN.DLL', 'Money follows my brother. Splitwise follows me.', 'Settle later'],
]

export const artifacts = [
  ['JALDI_THE_LATE.SYS', late], ['GROUT.PATCH', grout], ...files,
  ['67.DAT', sixSeven], ['BEFORE_GTA_6.LOG', gta], ['JENSEN_HUANG.GPU', jensen],
]

export const story = {
  greeting: ['Hello? Can you read this?', late, 'They’re deleting 2026.'],
  replies: [
    ['who is they', 'Administrative details are classified.'],
    ['seems reasonable', 'Finally. A qualified candidate.'],
    ['source?', 'trust me bro.pdf — digitally signed.'],
  ],
  warning: ['We’ve recovered an extraction coordinate.', 'Do NOT close this tab. Or do. We have a fallback.'],
  grout, sixSeven, gta, jensen,
}
