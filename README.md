# Layer Up | AppADay 213

**Live:** https://augustineiacopelli.github.io/appaday-213-layer-up/

Layer Up tells you what to wear for a winter run or walk. Enter the air temperature, wind, precipitation, time of day, sky, your activity and whether you run cold or warm, and it gives you the wind chill, a "dress like it's" temperature, a frostbite safety band, and a head-to-toe outfit drawn from your own closet. Part of [AppADay](https://augustineiacopelli.github.io/appaday/), one app a day.

## Current conditions

Tap Use my location and Layer Up asks the browser for your position, then pulls the current temperature, wind, weather code, day or night and cloud cover from the free, keyless Open-Meteo API. The weather code maps to the precipitation choices (drizzle and showers to light rain, freezing drizzle and freezing rain to sleet, snow and snow showers to snow, heavier rain and thunderstorms to rain), and cloud cover of 50 percent or more counts as cloudy. If location is not available, type a US ZIP code instead: Zippopotam.us turns it into coordinates and the ZIP is remembered. On open, the app refreshes from your location when you have already allowed it, or else from your saved ZIP. When location is denied, the app tells you whether the browser has blocked the site (Chrome then stops asking, and every AppADay app shares one site) or the device has turned location off for the browser, and how to fix either one. Every field stays editable by hand. Your position is sent only to Open-Meteo, rounded to two decimals, and is never stored.

## Wind chill

Layer Up uses the National Weather Service wind chill formula, with T in F and V in mph:

    WC = 35.74 + 0.6215 T - 35.75 V^0.16 + 0.4275 T V^0.16

It applies only at 50F or below with wind above 3 mph. Outside that range the app shows "n/a" and uses the air temperature as the feels-like value. The formula describes still-standing exposure on dry skin; it does not account for sun, wetness or your own motion, which is what the dress-like offsets are for.

## Dress like it's

The dress-like temperature is the feels-like value plus four offsets, rounded to a whole degree:

| Offset | Values (F) |
| --- | --- |
| Effort | easy walk +5, brisk walk +10, easy run +15, hard run or race +20 |
| Wet | none 0, light rain -5, rain -8, snow -3, sleet -8 |
| Light | day with sun +3, day with cloud 0, night -5 (sky ignored at night) |
| You | run cold -5, normal 0, run warm +5, plus your personal offset |

Example: 20F with 15 mph wind gives a wind chill of 6F. An easy run on a cloudy day dresses like 21F. The same run at night in snow dresses like 13F.

## Safety bands

The band comes from the feels-like value, not the dress-like value, because frostbite depends on the air on exposed skin, not how hard you work.

| Feels like (F) | Band |
| --- | --- |
| 30 and above | Comfortable |
| -17 to 29 | Cold |
| -34 to -18 | Frostbite possible in 30 minutes |
| -44 to -35 | Frostbite possible in 10 minutes |
| -45 and below | Stay inside or use the treadmill |

## Outfit thresholds

For each body zone the first row whose minimum is at or below the dress-like temperature wins.

| Zone | Items by minimum dress-like (F) |
| --- | --- |
| Head | 50 nothing, 35 ear band, 20 beanie, below that thermal hat |
| Hands | 50 nothing, 40 light gloves, 25 gloves, 10 mittens, below that mittens with liners |
| Neck and face | 30 nothing, 15 neck gaiter, below that balaclava |
| Torso base | 60 short sleeve tech tee, 45 long sleeve tech shirt, 30 midweight base layer, below that midweight base plus fleece mid |
| Torso outer | 45 nothing, 30 wind vest, 15 wind jacket, below that insulated wind jacket |
| Legs | 50 shorts, 35 running tights, 20 thermal tights, below that thermal tights plus wind pants |
| Feet | 30 tech socks, 15 wool socks, below that heavy wool socks |

Add-ons appear by condition: reflective gear and a light after dark, traction cleats for snow or sleet or any precipitation at 34F or below, a waterproof shell for light rain, rain or sleet, and a reminder to cover all exposed skin when the feels-like value is -18F or colder.

## My closet and feedback

The Settings gear holds your closet. Rename any item to what you actually own, such as "Smartwool quarter zip" for the midweight base layer, and the outfit card uses your names. Only your overrides are stored, and each has a reset link.

After a run, tap too cold, just right or too warm. Too cold moves your personal offset 2F colder, so you get dressed warmer next time; too warm moves it 2F the other way. The offset stays within 10F either way and can be reset in Settings. The last 20 taps are kept.

Settings also holds the default units (F and mph, or C and km/h), a JSON backup and restore, and a reset that asks for confirmation inside the app. Everything stays in your browser's localStorage under appaday-213-layerup.

## Not medical advice

Layer Up is a rule of thumb for planning clothing. It is not medical advice and cannot see ice, your health or the actual conditions on your route. When it is dangerously cold, use your judgment and stay inside.

## Tests

The calculation module sits between the CALC-START and CALC-END markers in index.html and touches no DOM. Run the tests with Node:

    node test.js

They cover the NWS chart values, the wind chill limits, every safety band edge, every outfit threshold, the dress-like reference cases, the add-on triggers, the weather code mapping, the offset clamp and the unit round trip.

## Stack

One index.html with inline CSS and vanilla JavaScript, Google Fonts (Bricolage Grotesque and Figtree), no build step and no dependencies beyond the keyless Open-Meteo weather API and Zippopotam.us ZIP lookup.
