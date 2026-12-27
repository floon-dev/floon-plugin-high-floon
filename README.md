# Gone Ballooning

A small game to play in [floon](https://floon.dev) while your agents work. You
fly a hot air balloon, ride the wind, and collect stars. **It pauses by itself
as soon as an agent needs you**, and says which one and what it asks.

## Play

Right-click a project or a terminal in floon and choose **Play Gone
Ballooning**, or press Alt+X and type "play". Best is a key of your own, in
floon's `config.toml` (`floon config path` says where):

```toml
[keys.plugins]
"gone-ballooning.play" = "alt+g"
```

The same key leads back: to the agent that needs you, or to where you were.

## Fly

| | |
|---|---|
| **W** or a held left mouse button | The burner: up. Let go to sink |
| **S** | Let hot air out: down faster |
| **D** or a right click | Fire a flare ahead |
| **A** | Throw a sandbag: it blows up what is below ahead, and lifts you |
| **E** or a middle click | Drink an espresso: fast for a moment, and nothing harms you |
| **P** or Esc | Pause |
| **Q** | Leave, from the title, a pause or the results |

- **Twelve levels,** from Localhost to Prod on Friday, each a little harder
  than the last, and so is its boss. Each has its own land, weather, birds,
  bugs and aircraft. Arrive in one, and the next opens; after the last, or
  whenever you like, there is a flight without an end. **S** on the title shows
  them all, and where you are.
- **Medals:** bronze for arriving, silver for beating the boss, gold for doing
  so without a hit.
- **Each level brings an upgrade** for all levels: choose one of three. The
  flight without an end starts without them, and its bosses leave new ones.
- **What you reached stays,** also when you close floon. A boss you reached can
  be tried again from there.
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

## Your agents

- **One needs you:** the game stops. When you are back, it counts down from
  three before you fly on.
- **One is done:** it sends you a gift. With the setting **Pause when an agent
  is done**, the game stops then too.
- **You are away:** the balloon waits for you, instead of crashing.

## What it may do

Opening a tab for the game counts as full access in floon. It sees which
agents work and what they ask, to pause in time. It reads no conversations
and no files of yours, and sends nothing anywhere.

## Change it

`game/` is the game, and runs without floon too: `bun game/main.ts`. A level is
an entry in `game/levels.ts`: its land, its dangers, its boss, its jokes and how
hard it is. Who flies there is in `game/creatures.ts`. The
tests are `bun test`: simulated players fly there to see that it stays fair.
