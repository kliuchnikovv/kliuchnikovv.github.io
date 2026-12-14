---
title: Three chips, and the ideas I dropped first
description: The early architecture calls behind Keystone — a wireless mesh I abandoned, a Linux box I refused, and why the hub ended up as three ESP32 chips on a wire.
pubDate: 2026-11-26
tags: [esp32, smart-home, architecture]
project: keystone
---

*"How I chose the hardware — and the designs I threw away"*

The [first article](/posts/three-esp32s-smart-home-hub/) ended with a clean
picture: three ESP32 chips in one small box, about €20–25 of hardware, a brain
that thinks and two radios that only move data. It looks obvious in hindsight.

It wasn't. The first design on my whiteboard looked nothing like that box. This
is the story of the choices behind the hardware — and, more honestly, the ideas
I had to throw out to get there.

## The distributed home I didn't need

One thing was clear from the start: a single microcontroller is not enough for a
whole smart home. The logic, the radios, the stacks — it all has to be split
across several chips. That decision never changed, and it's the reason Keystone
is a brain plus radios rather than one lump.

But "several chips" quietly suggested something more ambitious: if there are
several of them anyway, why not spread them around the house? Each node sits near
the devices it serves, and they talk to each other over radio — ESP-NOW,
Espressif's connectionless 2.4 GHz link. On paper it was lovely, and for real
reasons:

- **Coverage.** A node in every room means the radio is always close to the
  devices it drives.
- **Resilience.** No single box to kill. If one node dies, the rest of the house
  keeps running.

So I started designing a distributed mesh. And a mesh over a lossy broadcast link
drags a whole protocol in behind it. ESP-NOW gives you 250 bytes per message —
enough to force a compact binary format, not JSON. Broadcast has no
acknowledgement, so a dropped message is simply gone; the fix is to have every
node periodically re-broadcast its full state, idempotent and self-healing. To
detect loss and reboots you need a sequence counter and a boot epoch per node.

I was building a small distributed-systems protocol. For my apartment.

<figure class="diagram" role="img" aria-label="On the left, three smart-home nodes scattered across a house talking over lossy ESP-NOW radio links; on the right, the same chips collapsed into a single box connected by a wire." style="margin:30px 0">
<svg viewBox="0 0 720 300" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs><filter id="ks-mesh-shadow" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.10"/></filter></defs>
  <rect x="6" y="6" width="708" height="288" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <text x="40" y="44" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.08em">DISTRIBUTED · ESP-NOW</text>
  <g fill="none" style="stroke:var(--destructive)" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.5 7" opacity="0.7">
    <path d="M96 108 L216 82"/>
    <path d="M216 82 L206 196"/>
    <path d="M206 196 L96 108"/>
  </g>
  <g filter="url(#ks-mesh-shadow)"><rect x="52" y="86" width="88" height="44" rx="22" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="96" y="113" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12px;font-weight:600">node</text>
  <g filter="url(#ks-mesh-shadow)"><rect x="172" y="60" width="88" height="44" rx="22" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="216" y="87" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12px;font-weight:600">node</text>
  <g filter="url(#ks-mesh-shadow)"><rect x="162" y="174" width="88" height="44" rx="22" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="206" y="201" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12px;font-weight:600">node</text>
  <text x="150" y="252" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">lossy · re-broadcast · seq · boot_id</text>
  <g style="stroke:var(--muted-foreground)" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M320 150 h56"/><path d="M366 141 l12 9 l-12 9"/>
  </g>
  <text x="430" y="44" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.08em">ONE BOX · UART</text>
  <g filter="url(#ks-mesh-shadow)"><rect x="430" y="78" width="250" height="150" rx="20" style="fill:var(--card);stroke:var(--primary)" stroke-width="2"/></g>
  <g style="stroke:var(--muted-foreground)" stroke-width="2" stroke-linecap="round"><path d="M520 153 h110"/></g>
  <g filter="url(#ks-mesh-shadow)"><rect x="452" y="131" width="68" height="44" rx="12" style="fill:var(--muted);stroke:var(--primary)" stroke-width="1.5"/></g>
  <text x="486" y="157" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12px;font-weight:600">brain</text>
  <g filter="url(#ks-mesh-shadow)"><rect x="592" y="100" width="66" height="40" rx="12" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="625" y="124" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-sans);font-size:11.5px;font-weight:600">radio</text>
  <g filter="url(#ks-mesh-shadow)"><rect x="592" y="166" width="66" height="40" rx="12" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="625" y="190" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-sans);font-size:11.5px;font-weight:600">radio</text>
</svg>
</figure>

On paper the distributed home still looked good. It just never quite added up
when I pushed on it — and always for the same three reasons:

- **Fighting for the radio.** ESP-NOW rides on the Wi-Fi radio. A node speaking
  ESP-NOW can't freely use Wi-Fi at the same time — and I wanted Wi-Fi for the
  app and for Matter.
- **A protocol I didn't have to write.** The whole lossy-link apparatus is pure
  overhead if the link isn't lossy.
- **No real need.** My home is an apartment, not a campus. Nothing here needs a
  node in a far shed talking back over radio.

Put together, that settled it. All the machinery I had been designing — the
re-broadcasts, the sequence numbers, the resync — existed only to survive a
*radio link between boards* that, in the end, had no reason to be apart. They
could live in one box, on my desk, a few centimetres from each other.

So I collapsed the mesh into a single box and connected the chips with a wire.
A wire is a point-to-point, loss-free, deterministic channel. It erases an entire
class of engineering problems — radio contention, dropped frames, resync — for
the price of a few centimetres of copper. The multi-chip split stayed; only the
*distribution* went away.

One thing survived the demolition: `boot_id`, the per-chip reboot counter. On the
mesh it told a node that a peer had restarted. On the wire it does the same job —
the brain sees a chip's `boot_id` change and rebuilds its picture of that chip's
world. The resync primitive outlived the protocol it was born in.

## Count the radios, not the chips

With the box decided, the real question wasn't "how many ESP32s" but **"how many
independent radios do I need?"** That's the number that sets the hardware.

A smart home can want up to three:

- **Wi-Fi** — for the app, and for Matter-over-Wi-Fi.
- **802.15.4 for Zigbee** — the mesh most cheap sensors and plugs speak.
- **802.15.4 for Thread** — the radio behind Matter's low-power devices.

And an HA-like hub wants all of them. The whole appeal of Home Assistant is that
it never makes you care which protocol a device speaks — you buy the thing and it
works. I don't want to squint at a bulb's spec sheet to learn it's Thread when my
hub only does Zigbee, and discover I bought the wrong one. So the goal was never
to pick a protocol; it was to cover as many as the hardware would let me.

Zigbee and Thread use the *same* 802.15.4 radio, but a single 802.15.4 radio does
one of them at a time — the mode is fixed when you flash it. Want both at once?
That's two separate 802.15.4 radios, full stop.

<figure class="diagram" role="img" aria-label="Three radio needs — Wi-Fi, Zigbee on 802.15.4, and Thread on 802.15.4 — mapping onto a brain chip plus two radio chips." style="margin:30px 0">
<svg viewBox="0 0 720 230" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs><filter id="ks-rad-shadow" x="-20%" y="-50%" width="140%" height="200%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.10"/></filter></defs>
  <rect x="6" y="6" width="708" height="218" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <text x="40" y="40" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.08em">RADIOS YOU NEED</text>
  <text x="400" y="40" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.08em">CHIPS YOU BUY</text>
  <g fill="none" style="stroke:var(--muted-foreground)" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.5 7" opacity="0.85">
    <path d="M222 76 H400"/>
    <path d="M222 124 H400"/>
    <path d="M222 172 H400"/>
  </g>
  <g filter="url(#ks-rad-shadow)"><rect x="34" y="56" width="188" height="40" rx="20" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="54" y="81" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Wi-Fi</text>
  <g filter="url(#ks-rad-shadow)"><rect x="34" y="104" width="188" height="40" rx="20" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="54" y="129" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Zigbee <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">802.15.4</tspan></text>
  <g filter="url(#ks-rad-shadow)"><rect x="34" y="152" width="188" height="40" rx="20" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="54" y="177" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Thread <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">802.15.4</tspan></text>
  <g filter="url(#ks-rad-shadow)"><rect x="400" y="56" width="284" height="40" rx="20" style="fill:var(--card);stroke:var(--primary)" stroke-width="2"/></g>
  <circle cx="426" cy="76" r="11" style="fill:var(--primary)"/>
  <text x="446" y="81" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Brain <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">ESP32-S3 · Wi-Fi</tspan></text>
  <g filter="url(#ks-rad-shadow)"><rect x="400" y="104" width="284" height="40" rx="20" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="420" y="129" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">C6 <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">· Zigbee coordinator</tspan></text>
  <g filter="url(#ks-rad-shadow)"><rect x="400" y="152" width="284" height="40" rx="20" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="420" y="177" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">C6 <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">· Thread node</tspan></text>
</svg>
</figure>

That framing picks the chips almost by itself. The ESP32-C6 has Wi-Fi 6, BLE *and*
an 802.15.4 radio, so it can be a Zigbee coordinator or a Thread node. The C3
can't — it has no 802.15.4 at all. The H2 has 802.15.4 but no Wi-Fi. And the
nRF24, which I had in a drawer, speaks a proprietary 2.4 GHz protocol that no
shop-bought smart device understands — useful only for your own DIY nodes, useless
for the real goal of controlling things people actually buy.

So: an ESP32-S3 brain with Wi-Fi, plus a C6 per 802.15.4 radio. The €20–25 from
the first article — but now you can see *why* each chip is there.

<figure class="diagram" role="img" aria-label="A grid of chips against the three radios a hub needs. Only the ESP32-C6 has Wi-Fi, BLE and an 802.15.4 radio at once; the ESP32-P4 and the nRF24 have none of them." style="margin:30px 0">
<svg viewBox="0 0 720 272" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="6" y="6" width="708" height="260" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <text x="34" y="40" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.06em">WHO HAS WHICH RADIO</text>
  <text x="380" y="40" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Wi-Fi</text>
  <text x="500" y="40" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">BLE</text>
  <text x="620" y="40" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">802.15.4</text>
  <path d="M30 50 H690" fill="none" style="stroke:var(--border)" stroke-width="1"/>
  <rect x="14" y="123" width="692" height="32" rx="8" style="fill:var(--primary)" opacity="0.07"/>
  <text x="34" y="81" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">ESP32-S3</text>
  <text x="120" y="81" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">the brain</text>
  <text x="380" y="82" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="500" y="82" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="620" y="82" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="34" y="113" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">ESP32-C3</text>
  <text x="380" y="114" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="500" y="114" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="620" y="114" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="34" y="145" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">ESP32-C6</text>
  <text x="120" y="145" style="fill:var(--primary);font-family:var(--font-mono);font-size:10px;font-weight:700">the pick</text>
  <text x="380" y="146" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="500" y="146" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="620" y="146" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="34" y="177" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">ESP32-H2</text>
  <text x="380" y="178" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="500" y="178" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="620" y="178" text-anchor="middle" style="fill:var(--status-active-fg);font-family:var(--font-sans);font-size:15px;font-weight:700">✓</text>
  <text x="34" y="209" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">ESP32-P4</text>
  <text x="120" y="209" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">no radio at all</text>
  <text x="380" y="210" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="500" y="210" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="620" y="210" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="34" y="241" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">nRF24</text>
  <text x="120" y="241" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">proprietary · DIY only</text>
  <text x="380" y="242" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="500" y="242" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
  <text x="620" y="242" text-anchor="middle" style="fill:var(--destructive);font-family:var(--font-sans);font-size:15px" opacity="0.5">✗</text>
</svg>
</figure>

### "Just put it all on one powerful chip"

The obvious objection: why not one beefier chip that does everything? It's worth
taking seriously, because two different forces push toward multiple chips, and
only one of them is about raw power.

**Memory** is the force people assume. And memory you really can solve with a
bigger microcontroller — no Linux required. An S3 with 8 MB of PSRAM, or the
ESP32-P4 with up to 32 MB, is a genuinely fat brain, still firmly in ESP32
territory.

**Radio** is the force that doesn't bend to power. No single ESP32 carries two
independent 802.15.4 radios, so Zigbee-and-Thread-at-once is physically two chips
no matter how fast the CPU is. And the P4 is the sharpest illustration: it's the
most powerful ESP of all, and it has **no radio whatsoever** — no Wi-Fi, no
Bluetooth, no 802.15.4. To get Wi-Fi and BLE you bolt on a companion ESP32-C6
over a four-wire SDIO link ([ESP-Hosted](https://developer.espressif.com/blog/wireless-connectivity-solutions-for-esp32-p4/)),
and people regularly trip over boards shipping with the companion's firmware
missing, so the P4 just can't talk to it.

Price it out honestly. A bare P4 board runs about
[€10–16](https://www.olimex.com/Products/IoT/ESP32-P4/ESP32-P4-DevKit/) (the
€50–65 "Function-EV" board is the one that already carries the Wi-Fi companion).
Then you still add the companion for Wi-Fi/BLE, *and* the two 802.15.4 radios for
Zigbee and Thread. The "one powerful chip" fantasy becomes **P4 + companion +
two radios**: more chips than I started with, more money, and a far nastier
bring-up — SDIO plus ESP-Hosted firmware instead of a handful of UART wires.

<figure class="diagram" role="img" aria-label="Two ways to build the box side by side: three ESP32 chips on six UART wires for about €20–25, versus an ESP32-P4 that needs a Wi-Fi companion plus two more radios over SDIO — four chips, a harder bring-up, and about €35–45." style="margin:30px 0">
<svg viewBox="0 0 720 292" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs><filter id="ks-cmp-shadow" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.10"/></filter></defs>
  <rect x="6" y="6" width="708" height="278" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <g filter="url(#ks-cmp-shadow)"><rect x="22" y="28" width="316" height="238" rx="14" style="fill:var(--card);stroke:var(--primary)" stroke-width="2"/></g>
  <text x="40" y="54" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.05em">KEYSTONE · 3 chips</text>
  <rect x="40" y="66" width="280" height="32" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="54" y="86" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Brain <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">ESP32-S3</tspan></text>
  <rect x="40" y="104" width="280" height="32" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="54" y="124" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Radio <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">C6 · Zigbee</tspan></text>
  <rect x="40" y="142" width="280" height="32" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="54" y="162" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Radio <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">C6 · Thread</tspan></text>
  <circle cx="54" cy="216" r="11" style="fill:var(--status-active-fg)"/>
  <g style="stroke:var(--card)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M48 216 l4 4 l8 -9"/></g>
  <text x="74" y="221" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">~€20–25</text>
  <text x="74" y="240" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">already in my drawer</text>
  <text x="74" y="258" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">6 wires · TX·RX·GND per C6</text>
  <g filter="url(#ks-cmp-shadow)"><rect x="382" y="28" width="316" height="238" rx="14" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="400" y="54" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.05em">ALL ON ONE · ESP32-P4</text>
  <rect x="400" y="66" width="280" height="30" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="414" y="86" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Brain <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">ESP32-P4</tspan></text>
  <rect x="400" y="102" width="280" height="30" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="414" y="122" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Companion <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">C6 · Wi-Fi + BLE</tspan></text>
  <rect x="400" y="138" width="280" height="30" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="414" y="158" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Radio <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">C6 · Zigbee</tspan></text>
  <rect x="400" y="174" width="280" height="30" rx="10" style="fill:var(--muted);stroke:var(--border)" stroke-width="1.5"/>
  <text x="414" y="194" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">Radio <tspan style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">C6 · Thread</tspan></text>
  <text x="404" y="224" style="fill:var(--destructive);font-family:var(--font-sans);font-size:17px;font-weight:700">✕</text>
  <text x="424" y="221" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">~€35–45</text>
  <text x="424" y="240" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">P4 + companion + 2 radios</text>
  <text x="424" y="258" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">SDIO · ESP-Hosted · harder bring-up</text>
</svg>
</figure>

Against all that: three ESP32s already in my drawer, two evenings of work, and a
real IKEA INSPELNING plug clicking on and off on the bench. Momentum and a
working prototype beat the ideal architecture — and the ideal wasn't even
cheaper.

## The hard role the whole thing is built around

There are three ways to speak Matter, and they're wildly different in difficulty:

1. **Be a device** — pretend to be a lamp so Apple Home can switch you. Easy,
   `esp-matter` does it.
2. **Be a bridge** — expose a batch of your own non-Matter devices to the outside
   world. Also easy, and it's how a Zigbee plug shows up in Apple Home.
3. **Be a controller** — take other people's Matter devices and run them
   yourself. This is the hard one on a microcontroller, and it's the whole point
   of the project: a real hub *replacement*.

Role 3's wall isn't CPU, and it isn't missing code. It's **RAM**. Commissioning a
device peaks memory during the secure handshake, and every live subscription
after that costs memory that scales with the number of devices. The reality
check is brutal: every commercial Matter controller — Apple TV, a Nest Hub,
SmartThings — runs on Linux with gigabytes. Not one runs on a microcontroller.
This is a frontier, not a solved problem.

<figure class="diagram" role="img" aria-label="Three Matter roles — Device and Bridge are easy, Controller is the hard goal, limited by RAM on a microcontroller." style="margin:30px 0">
<svg viewBox="0 0 720 196" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs><filter id="ks-role-shadow" x="-20%" y="-30%" width="140%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.10"/></filter></defs>
  <rect x="6" y="6" width="708" height="184" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <g filter="url(#ks-role-shadow)"><rect x="26" y="40" width="200" height="116" rx="14" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="46" y="72" style="fill:var(--foreground);font-family:var(--font-sans);font-size:15px;font-weight:600">Device</text>
  <text x="46" y="96" style="font-family:var(--font-sans);font-size:12.5px"><tspan style="fill:var(--status-active-fg);font-weight:700">✓ </tspan><tspan style="fill:var(--muted-foreground)">be a lamp</tspan></text>
  <text x="46" y="122" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">easy</text>
  <g filter="url(#ks-role-shadow)"><rect x="248" y="40" width="200" height="116" rx="14" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="268" y="72" style="fill:var(--foreground);font-family:var(--font-sans);font-size:15px;font-weight:600">Bridge</text>
  <text x="268" y="96" style="font-family:var(--font-sans);font-size:12.5px"><tspan style="fill:var(--status-active-fg);font-weight:700">✓ </tspan><tspan style="fill:var(--muted-foreground)">expose my devices</tspan></text>
  <text x="268" y="122" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">easy · gives free UI</text>
  <g filter="url(#ks-role-shadow)"><rect x="470" y="40" width="224" height="116" rx="14" style="fill:var(--card);stroke:var(--primary)" stroke-width="2"/></g>
  <circle cx="500" cy="68" r="10" style="fill:var(--primary)"/>
  <g style="stroke:var(--card)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M494 68 l4 4 l8 -9"/></g>
  <text x="520" y="73" style="fill:var(--foreground);font-family:var(--font-sans);font-size:15px;font-weight:600">Controller</text>
  <text x="490" y="99" style="font-family:var(--font-sans);font-size:12.5px"><tspan style="fill:var(--primary);font-weight:700">★ </tspan><tspan style="fill:var(--muted-foreground)">run others' devices</tspan></text>
  <text x="490" y="125" style="font-family:var(--font-mono);font-size:10.5px"><tspan style="fill:var(--destructive);font-weight:700">RAM wall </tspan><tspan style="fill:var(--muted-foreground)">· the goal</tspan></text>
</svg>
</figure>

Here's where the premise of the project draws a hard line. The "move to Linux with
gigabytes" escape is off the table on purpose — the entire point of Keystone is a
smart home **on a microcontroller**. A Linux box is the thing I'm walking away
from, not a fallback I'm saving for later.

So I don't abandon role 3. I make it *possible* on a microcontroller, by
architecture:

- The brain is a capable S3 with PSRAM, and the core is kept lean — static pools,
  no free-wheeling `std::string`, no heap fragmentation.
- The radios are offloaded to the C6s, so the brain isn't also paying for a Zigbee
  stack and a Thread stack in its own RAM.
- The controller lives on the *brain*, not on a radio chip. The C6 simply lends
  its 802.15.4 radio so the brain can reach a device over Thread.

<figure class="diagram" role="img" aria-label="The control path: Apple Home talks to the brain on the ESP32-S3, which is the controller; the brain uses a C6 as its 802.15.4 radio to reach the device, and state flows back the same way." style="margin:30px 0">
<svg viewBox="0 0 720 176" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs><filter id="ks-path-shadow" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.10"/></filter></defs>
  <rect x="6" y="6" width="708" height="164" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <text x="34" y="34" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:11px;letter-spacing:0.06em">CONTROL PATH</text>
  <g style="stroke:var(--muted-foreground)" fill="none" stroke-width="2" stroke-linecap="round"><path d="M178 86 H198"/><path d="M358 86 H378"/><path d="M518 86 H538"/></g>
  <polygon points="197,81 207,86 197,91" style="fill:var(--muted-foreground)"/>
  <polygon points="377,81 387,86 377,91" style="fill:var(--muted-foreground)"/>
  <polygon points="537,81 547,86 537,91" style="fill:var(--muted-foreground)"/>
  <g filter="url(#ks-path-shadow)"><rect x="24" y="60" width="152" height="54" rx="27" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="100" y="84" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Apple Home</text>
  <text x="100" y="101" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">the family's UI</text>
  <g filter="url(#ks-path-shadow)"><rect x="208" y="60" width="152" height="54" rx="27" style="fill:var(--card);stroke:var(--primary)" stroke-width="2"/></g>
  <text x="284" y="84" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Brain · S3</text>
  <text x="284" y="101" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">the controller</text>
  <g filter="url(#ks-path-shadow)"><rect x="388" y="60" width="130" height="54" rx="27" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="453" y="84" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">C6</text>
  <text x="453" y="101" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">lends 802.15.4</text>
  <g filter="url(#ks-path-shadow)"><rect x="548" y="60" width="150" height="54" rx="27" style="fill:var(--card);stroke:var(--border)" stroke-width="1.5"/></g>
  <text x="623" y="84" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:13px;font-weight:600">Device</text>
  <text x="623" y="101" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px">Zigbee / Thread</text>
  <text x="360" y="150" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">Apple Home asks → the brain decides → the C6 carries it on air → state flows back</text>
</svg>
</figure>

And the bet paid off: the hub really does commission a live Matter device —
secure handshake, attestation, the device joining the hub's own Thread network.
That's a whole article in the series on its own. The bridge role (2) hands Apple
Home a free UI today; the controller role (3) is the ambition the box has already
started to deliver.

So the RAM wall of role 3 isn't a reason to give up. It's the reason the early
hardware choices are what they are: the brain kept separate and a little
powerful, the radios kept apart, the core kept portable. Every component decision
in this article was, in the end, in service of the hardest role.

## Memory is the whole game

If one constraint runs underneath every decision here, it's this: the limit is
**RAM, not CPU**. The CPU is fine — crypto is hardware-accelerated, commissioning
is a one-off. What runs out is memory, and heap fragmentation is the quiet enemy,
which is why the core lives on static pools and fixed buffers rather than casual
allocation.

When the box needs more headroom, the answer stays inside the microcontroller
world: a bigger ESP — S3 with more PSRAM, or the P4 with its 32 MB — pushes the
ceiling without ever becoming a Linux server. That's a deliberate rule, not a
reluctant limit. And it's a feature, not a weakness: the box is cheap, it sips
power, and I can hold the whole thing in my head from one end to the other.

<figure class="diagram" role="img" aria-label="Three rising bars — ESP32-S3 with about 300 KB of heap, S3 with 8 MB of PSRAM, and ESP32-P4 with 32 MB — all staying under a dashed line marked Linux with gigabytes, the line the project will not cross." style="margin:30px 0">
<svg viewBox="0 0 720 268" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="6" y="6" width="708" height="256" rx="18" style="fill:var(--muted);stroke:var(--border)" stroke-width="1"/>
  <path d="M30 44 H690" fill="none" style="stroke:var(--destructive)" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 7" opacity="0.8"/>
  <text x="30" y="32" style="fill:var(--destructive);font-family:var(--font-mono);font-size:10.5px;letter-spacing:0.03em">LINUX · gigabytes — the line I won't cross</text>
  <path d="M40 212 H690" fill="none" style="stroke:var(--border)" stroke-width="1.5"/>
  <rect x="110" y="142" width="120" height="70" rx="6" style="fill:var(--primary);stroke:var(--primary)" stroke-width="1.5" opacity="0.32"/>
  <rect x="300" y="92" width="120" height="120" rx="6" style="fill:var(--primary);stroke:var(--primary)" stroke-width="1.5" opacity="0.52"/>
  <rect x="490" y="52" width="120" height="160" rx="6" style="fill:var(--primary);stroke:var(--primary)" stroke-width="1.5" opacity="0.78"/>
  <text x="170" y="134" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">~300 KB heap</text>
  <text x="360" y="84" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">8 MB PSRAM</text>
  <text x="550" y="44" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10.5px">32 MB PSRAM</text>
  <text x="170" y="232" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">ESP32-S3</text>
  <text x="360" y="232" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">S3 + PSRAM</text>
  <text x="550" y="232" text-anchor="middle" style="fill:var(--foreground);font-family:var(--font-sans);font-size:12.5px;font-weight:600">ESP32-P4</text>
  <text x="360" y="252" text-anchor="middle" style="fill:var(--muted-foreground);font-family:var(--font-mono);font-size:10px;letter-spacing:0.03em">every step is still a microcontroller</text>
</svg>
</figure>

The brain is kept portable — it builds and runs its tests on a laptop, with no
board at all — so that moving to a beefier microcontroller later is cheap. Not as
an escape hatch to Linux. As insurance that the premise can keep its promise.

## What's next

The box I ended up with is the one that survived the ideas I threw out: the mesh
I didn't need, the single super-chip that was never cheaper, the Linux controller
I refused on principle. What's left is three small chips on a wire, doing exactly
what a home needs and nothing it doesn't.

Next in the series, I'll start taking the surviving box apart from the inside —
beginning with the thin binary protocol those chips speak to each other over that
wire.

The whole project is open source:
[github.com/kliuchnikovv/keystone](https://github.com/kliuchnikovv/keystone).
