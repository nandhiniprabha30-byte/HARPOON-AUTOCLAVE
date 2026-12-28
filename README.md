# Harpoon Autoclave

A 2D HTML5 Canvas **sky-whale steampunk adventure** where you pilot a brass autoclave skiff across floating cloud docks, harpoon rogue sky-whales, manage boiler steam pressure, and sterilize sealed bio-trays.

## Objectives

1. **Attach your Winch-Tether** (`E`) to the central Brass Autoclave.
2. **Collect Sealed Trays** from the floating sky-whale cloud docks while tethered.
3. **Deliver & Sterilize** each tray inside the central Autoclave chamber.
4. **Hold Safe Pressure (`30%–75%`)** for the full `4.0`-second sterilization cycle using the steam valves.
5. **Survive** sky-whales, clockwork mines, and (in Zones II & III) the 3-second delayed trailing shadow hazard.

## Level Differences

| Zone | Name | Score Multiplier | Hazards & Pacing |
| :--- | :--- | :--- | :--- |
| **I** | **Cloudbank Drift** *(Guided Starter)* | `1x` | Calm winds, 1 guided sealed tray, no shadow hazard, victory on first sterilization cycle. |
| **II** | **Aether Storm** | `1.5x` | Faster sky-whales (`1.25x`), more clockwork mines (`32%`), 3-second delayed trailing shadow active. |
| **III** | **Leviathan Spire** | `2x` | High-speed threats (`1.5x`), dense clockwork mines (`44%`), 3-second delayed trailing shadow active. |

## Controls

| Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move left / right |
| `W` or `↑` | Jump |
| `E` | Attach / Release Winch-Tether |
| `1` or Click Left Valve | Pressurize boiler (`+20% STEAM`) |
| `2` or Click Right Valve | Vent boiler (`-15% STEAM`, resets harpoon cooldown) |
| `Mouse` | Aim harpoon |
| `Click` or `Space` | Fire pressurized harpoon (`-8% STEAM`) |
| `P` | Pause / Resume |

## Gameplay Instructions

- **Pressure Regulation**: Keep steam within the **Safe Band (`30%–75%`)**—shown in green on the HUD bar and autoclave gauge. Dropping below `20%` or exceeding `80%` triggers a red warning pulse; reaching `99%` causes an overpressure blow-off.
- **Sterilization**: Entering the central chamber with a tray starts a `4.0`-second cycle. If steam leaves `30%–75%`, progress decays until you restore safe pressure.
- **Trailing Shadow (Zones II & III)**: Retraces your exact path from `3.0` seconds ago—keep moving and avoid backtracking into it.
- **Run Locally**: Open `index.html` directly in any modern web browser.
