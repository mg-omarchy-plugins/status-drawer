# Status drawer

[![Version](https://img.shields.io/github/v/release/mg-omarchy-plugins/status-drawer?label=version)](https://github.com/mg-omarchy-plugins/status-drawer/releases)

Status and app icons in one drawer beside the clock, for
[Omarchy](https://omarchy.org). An arrow is all that shows until the pointer is
on it, and then every icon has the same size, brightness and spacing.

It takes the place of Omarchy's system tray, which it is based on.

## What it makes alike

- **App icons** are drawn in the bar's color, and as large as the others
  whatever margin the app left around them.
- **Switches** (recording, reminders, night light, silenced notifications,
  staying awake, remote sessions, passwordless sudo and login) show only while
  they are on, instead of faded while they are off. Turn them on from the
  Omarchy menu, and off by clicking them.
- **Bar widgets** such as network, audio and power slide out with them. They
  stay Omarchy's own, and their shortcuts work while the drawer is closed.

## Install

```sh
omarchy plugin add https://github.com/mg-omarchy-plugins/status-drawer
omarchy plugin enable mg.status-drawer
```

Then put widgets in the drawer by dragging them onto it, or with
`omarchy bar move omarchy.network --section tray`. Remove
`omarchy.indicators` from `~/.config/omarchy/shell.json`: while it is on the
bar, it shows the switches and the drawer does not.

## Use

Hover the arrow to open the drawer. It closes a moment after the pointer
leaves. Click the arrow to keep it open, and again to let it close.

## Tests

```sh
node --test tests/
```

## Versions

The [releases page](https://github.com/mg-omarchy-plugins/status-drawer/releases) says what changed in each version. The middle number goes up for new features, the last one for fixes. `omarchy plugin update mg.status-drawer` brings the newest.

## License

[MIT](LICENSE)