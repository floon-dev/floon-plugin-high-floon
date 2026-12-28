# High Floon

The game of [floon](https://floon.dev), to play while your agents work. You
fly a hot air balloon, ride the wind, and collect stars. **It pauses by itself
as soon as an agent needs you**, and says which one and what it asks.

It needs floon 0.5.1 or newer. To install it, open **Plugins** in floon and
choose it in **Discover**, or run:

```sh
floon plugin add high-floon
```

## Play

Press Alt+X in floon, type "play" and choose **Play High Floon**. The button
**Play High Floon** on its page in **Plugins** starts it too. Best is a key of
your own, in floon's `config.toml` (`floon config path` says where):

```toml
[keys.plugins]
"high-floon.play" = "alt+g"
```

The same key leads back: to the agent that needs you, or to where you were.

The game has all the room: floon folds both sidebars while its tab shows, and
they are as before in any other tab and once you leave.

## Fly

| | |
|---|---|
| **W** or a held left mouse button | The burner: up. Let go to sink |
| **S** | Let hot air out: down faster |
| **D** or a right click | Fire a flare ahead |
| **A** | Throw a sandbag: it blows up what is below ahead, and lifts you |
| **E** or a middle click | Drink an espresso: fast for a moment, and nothing harms you |
| **Space** | Pause, and fly on |
| **Q** | Leave, from the title, a pause or the results |

In the menus, **Space** goes on, **W A S D** choose, and **Q** leads back.
**G** on the title changes the picture. The fine one needs a terminal that
draws small squares, such as Ghostty, Kitty, Ptyxis or a new GNOME Terminal:
there the game starts with it. Elsewhere it starts with the coarse one, which
works everywhere. If you see boxes or question marks, press **G**.

**E** on the title lists the keys; a pause does too. All of it can be
clicked too.

- **Twelve levels,** from Localhost to Prod on Friday, each a little harder
  than the last, and so is its boss. Each has its own land, weather, birds,
  bugs and aircraft. Arrive in one, and the next opens; after the last, or
  whenever you like, there is a flight without an end. **S** on the title shows
  them all: where you are, your medals, and what is new in each.
- **Every level has a rule of its own,** and its boss uses it too: the table
  below has them all.
- **Medals:** bronze for arriving, silver for beating the boss, gold for doing
  so without a hit.
- **Each level brings an upgrade** for all levels: choose one of three. The
  flight without an end starts without them, and its bosses leave new ones.
- **What you reached stays,** also when you close floon. A boss you reached can
  be tried again from there, or from the start with E.
- **A storm follows you.** You are faster than it in the wind, through a blue
  ring, or with an espresso. Every hit lets it come closer.
- **Stay in the wind.** The streams in the sky carry you faster, and points
  count up to five times. Fill the bar at the top, and the jet stream takes
  you along: for five seconds nothing can harm you.
- **Shoot** birds, planes and bugs. Turbines take a sandbag. Parcels, cups and
  a certain duck help.
- **Combos:** whatever you hit or pass closely counts more in a row, until
  four seconds go by without one, or something hits you.
- **Stars** open new balloons. Choose one with A and D on the title.

### The levels

| | What is new there |
|---|---|
| 1. **Localhost** | Low over a farm: through open barns, and hay is soft |
| 2. **San Francache** | Thick fog: only lamps show what is in it, and a flare burns a hole |
| 3. **Parse** | Gates of brackets: whatever you open, you have to close with its own kind |
| 4. **Gitza** | The dark of a pyramid: your burner is the light, stones fall, walls need blowing up |
| 5. **Port 8080** | Containers swing on their cranes, and big waves roll in below |
| 6. **Merge Canyon** | The way forks: "ours" is narrow and fast, "theirs" has room, and bugs |
| 7. **New Fork** | Up between skyscrapers on warm air, while a gorilla throws barrels |
| 8. **LANdon** | Power cut: remember what the lightning shows. And Tower Bridge moves |
| 9. **Tokio** | Bullet trains on a beat: leave the rails that light up. An `.await` stops time |
| 10. **Null Island** | Gravity turns around, and portals lead past where the world is missing |
| 11. **Frozen Backlog** | Ice makes you heavy until warm air melts it, and an avalanche follows you |
| 12. **Prod on Friday** | The fire below rises, and parts of earlier levels break in |

## Your agents

- **One needs you:** the game stops. When you are back, it counts down from
  three before you fly on.
- **One is done:** it sends you a gift. With the setting **Pause when an agent
  is done**, the game stops then too.
- **You are away:** the game stops as soon as you go to another tab or window,
  and counts down when you are back. Without a key for a few seconds near the
  ground the balloon waits for you too, and a heart lost meanwhile is given back.

## What it may do

Opening a tab for the game counts as full access in floon. It sees which
agents work and what they ask, to pause in time. It reads no conversations
and no files of yours, and sends nothing anywhere.

## Change it

`game/` is the game, and runs without floon too: `bun game/main.ts`. A level is
an entry in `game/levels.ts`: its land, its dangers, its boss, its jokes and how
hard it is. Who flies there is in `game/creatures.ts`. Its rule is a file in
`game/rules/`, with one line in `game/rules/index.ts`: what it puts in the way,
what it does to the balloon, and what the boss makes of it. How that looks is
in `game/looks/`, with the hat of its boss. Birds, bugs and aircraft are
drawn in `game/flyers.ts`, what stands on the ground in `game/props.ts`. Menus and results are in
`game/screens/`. How hard all of it is stands in `game/difficulty.ts`. The
tests are `bun test`: simulated players fly there to see that it stays fair.
