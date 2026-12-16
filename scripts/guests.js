import { command, bucket } from '../lib/redis.js'

const guests = (await command('HVALS', bucket)).map(value => JSON.parse(value))
const yes = guests.filter(guest => guest.attending).length
console.log(JSON.stringify({yes, no:guests.length-yes, guests}, null, 2))
