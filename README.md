# Range Graph Card

A Home Assistant dashboard card that shows the history of a numeric entity like a stock chart:
**range buttons** (1W, 1M, 3M, 6M, 1Y, All), a step line that **always fills the card**, the current value and the change over the selected range, and a crosshair tooltip for mouse and touch.

Made for values that change rarely, such as body weight, BMI or body measurements, where the built-in history graph shows months of empty space before the first few data points.

![version](https://img.shields.io/badge/version-1.2.1-blue) ![license](https://img.shields.io/badge/license-MIT-green) [![hacs](https://img.shields.io/badge/HACS-custom-orange)](https://hacs.xyz)

| Light | Dark, tooltip | Special cases |
|---|---|---|
| ![Light](screenshots/demo-hell-1-uebersicht.png) | ![Dark](screenshots/demo-dunkel-2-tooltip.png) | ![Special cases](screenshots/demo-dunkel-4-sonderfaelle.png) |

| Targets, statistics only, weekly bars | Bar tooltip |
|---|---|
| ![Targets and bars](screenshots/demo-dunkel-5-ziele-balken.png) | ![Bar tooltip](screenshots/demo-dunkel-6-balken-tooltip.png) |

## Features
- **Range buttons** like a stock app. Default `1w, 1m, 3m, 6m, 1y, all`, any of `<n>h`, `<n>d`, `<n>w`, `<n>m`, `<n>y` and `all` can be configured. The chosen range is remembered per card (browser `localStorage`).
- **Never half empty**: the x axis runs from the later of *range start* and *first data point* to *now*. The y axis fits the visible values with a little headroom (or fixed `min`/`max`). One single value is shown as a dot with a line to now, an entity without any numeric value shows a clear hint.
- **Step line** (a value is valid until the next one) with dots for every change, the latest value highlighted.
- **Header** with the current value and the change over the range, e.g. `−1.2 kg since 1M`. If the data starts later than the range, the change is shown since the first date. `good_direction` colours the change green or red.
- **Daily mean mode** for values measured several times a day (e.g. weight in the morning and evening): `change_basis: daily_mean` compares the mean of the last day with the mean of the first day with data, so a single evening weigh-in does not flip the colour. `trend_line: daily_mean` draws the daily means as a bold connected line over a thinner, faded step line, and the tooltip adds the day's mean.
- **Tooltip / crosshair** on hover, tap or drag (vertical page scrolling keeps working on phones). Value plus localized date and time.
- **History + long-term statistics**: the card reads the recorder history (`history/history_during_period`). For periods the recorder has already purged (default after 10 days) it fills in long-term statistics (`recorder/statistics_during_period`), so 6M/1Y/All keep working. This needs a `state_class` on the sensor (e.g. `measurement`).
- **Statistics only**: `statistic_id` without an entity charts a long-term statistic directly (for example an external statistic imported by a script), with a chosen `stat_type` and `period`.
- **Attribute points**: `points_attribute` charts a list of measurements stored on the entity (for example `[{zeit, kg}, …]`), using each point's own time via `points_time` / `points_value`. The header shows the latest point, not the entity state.
- **Targets**: `target` draws a labelled dashed line (e.g. *Target 15 min*), `target_band` a labelled band (e.g. *Target 9–10 km/h*). Both take numbers or entity IDs such as an `input_number`.
- **Bar chart**: `chart_type: bar` draws one bar per statistics period, e.g. training days per week; bars that reach the target are highlighted when `good_direction` is set.
- **Empty link**: `empty_link` turns the empty hint into a button that opens the dashboard view where values are entered.
- **Live**: reloads when the entity changes; statistics-only cards reload every 30 minutes.
- Several entities in one card (shared y axis), theme colours, dark mode, English and German labels (follows the Home Assistant language).
- One small JavaScript file, no build step, no external runtime dependencies, all text rendered escaped.

## Installation

### HACS (custom repository)
1. HACS → ⋮ → **Custom repositories** → add `https://github.com/LuFuhrmann/range-graph-card`, category **Dashboard**.
2. Search for **Range Graph Card**, download it.
3. Reload the browser (in the Companion app: Settings → Companion app → Debugging → *Reset frontend cache*).

### Manual
1. Download `range-graph-card.js` from the [latest release](https://github.com/LuFuhrmann/range-graph-card/releases).
2. Copy it to `/config/www/range-graph-card.js`.
3. Settings → Dashboards → ⋮ → **Resources** → add `/local/range-graph-card.js?v=1.2.1`, type **JavaScript module**. Increase `?v=` after every update.

## Configuration

```yaml
type: custom:range-graph-card
entity: sensor.body_weight
title: Weight
default_range: 1m
good_direction: down
change_basis: daily_mean
trend_line: daily_mean
```

Statistics only, with a target and as weekly bars:

```yaml
type: custom:range-graph-card
statistic_id: myimport:treadmill_minutes
title: Treadmill
stat_type: max
period: day
target: input_number.treadmill_goal_minutes
good_direction: up
---
type: custom:range-graph-card
statistic_id: myimport:training_days
title: Training days per week
chart_type: bar
period: week
target: 3
good_direction: up
show_change: false
ranges: [3m, 6m, 1y, all]
```

Several entities:

```yaml
type: custom:range-graph-card
title: Official vs. raw
entities:
  - entity: sensor.body_weight
    name: Official
  - entity: sensor.scale_weight
    name: Raw
    color: "#ff9800"
ranges: [1w, 1m, 3m, all]
```

Measurements stored in an attribute, with their own timestamps:

```yaml
type: custom:range-graph-card
entity: sensor.body_weight
points_attribute: measurements
points_time: zeit
points_value: kg
title: Weight
```

| Option | Type | Default | Description |
|---|---|---|---|
| `entity` | string | – | Numeric entity. Use `entity`, `statistic_id` **or** `entities`. |
| `statistic_id` | string | – | Long-term statistic charted without an entity (e.g. `myimport:weight`). Name and unit come from the statistic's metadata. |
| `stat_type` | `mean` \| `min` \| `max` \| `sum` \| `state` \| `change` | `mean` | Statistic type for statistics-only series. |
| `period` | `auto` \| `5minute` \| `hour` \| `day` \| `week` \| `month` | `auto` | Statistics period for statistics-only series. `auto`: hours up to 100 days, days beyond. |
| `chart_type` | `line` \| `bar` | `line` | `bar` draws one bar per statistics period (for statistics-only series). |
| `entities` | list | – | Entity IDs or objects with `entity`, `name`, `color`, `unit`, `decimals`, `statistic_id`, `stat_type`, `period`, `points_attribute`, `points_time`, `points_value`. An object with `statistic_id` and no `entity` is statistics-only. The first one drives the header. |
| `points_attribute` | string | – | Attribute that holds a list of measurements (`[{time, value}, …]`). Needs `entity`. The card uses these points instead of recorder history; the header shows the latest point. |
| `points_time` | string | `time` | Key of the timestamp in each attribute entry. |
| `points_value` | string | `value` | Key of the numeric value in each attribute entry. |
| `name` | string | friendly name | Name of `entity` (tooltip, empty hint). |
| `title` | string | `name` | Card title. `""` hides it. |
| `ranges` | list | `[1w, 1m, 3m, 6m, 1y, all]` | Range buttons. `<n>h`, `<n>d`, `<n>w`, `<n>m`, `<n>y` or `all`. |
| `default_range` | string | `1m` | Range used until the user picks one. |
| `storage_key` | string | entity IDs + title | Key for the remembered range. Set it to share or separate the choice between cards. |
| `height` | number | `200` | Chart height in px. |
| `min` / `max` | number | auto | Fixed y axis bounds. |
| `decimals` | number | auto (1–2) | Decimals for values and the change. |
| `unit` | string | entity unit | Overrides the unit. |
| `good_direction` | `none` \| `up` \| `down` | `none` | Colours the change green when it goes this way, red otherwise. |
| `change_basis` | `value` \| `daily_mean` | `value` | `value`: current value minus the value at the start of the visible range. `daily_mean`: mean of the last day minus mean of the first day with data in the range (local time), shown with `Ø`. With only one day of data the header shows that day's mean and no colour. |
| `trend_line` | `none` \| `daily_mean` | `none` | Bold line and dots through the daily means (placed at the mean time of the day's values); the step line becomes thin and faded. |
| `target` | number \| entity ID | – | Dashed target line with a label. |
| `target_band` | `[min, max]` (numbers or entity IDs) | – | Shaded target range with a label. |
| `target_label` | string | `Target` / `Ziel` | Text in front of the target value. |
| `show_change` | bool | `true` | Shows the change line in the header. |
| `empty_link` | `{text, navigation_path}` | – | Button in the empty hint that opens a dashboard path. |
| `show_points` | `auto` \| `true` \| `false` | `auto` | Dots for every change; `auto` hides them when there are too many. |
| `show_updated` | bool | `true` | Shows the time of the latest value. |
| `statistics` | bool | `true` | Fill purged history from long-term statistics. |

Per entity, `statistic_id` reads the statistics from another ID (for example an external statistic such as `myimport:weight`). Without `entity`, the series uses only that statistic.

## Notes and limitations
- Long-term statistics are hourly means (daily means for ranges over 100 days). Where they are used, a change shows up at the start of its hour or day, and a day with two different values shows their mean.
- Daily means are plain averages of the values recorded that day. A day without measurements is bridged by the trend line.
- If the same value is measured twice in a row, Home Assistant records no state change, so it is one dot.
- Times use the browser's time zone.
- Statistics-only series show what the recorder has aggregated: a value appears at the start of its period, and the current period is shown as far as it has been recorded. `sum` and `change` follow Home Assistant's meaning for `total`/`total_increasing` statistics.

## Development
No build step: `range-graph-card.js` is the card.

```bash
npm test                     # unit tests (node:test, no dependencies)
npm install                  # only for the screenshot script (playwright-core)
TZ=Europe/Berlin npm run screenshots   # headless Chrome with a mocked hass, writes screenshots/
```

## License
[MIT](LICENSE)
