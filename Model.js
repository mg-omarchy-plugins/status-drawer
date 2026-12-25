function text(value) {
  return String(value || "").toLowerCase()
}

function itemNamed(item, name) {
  if (!item) return false
  return text(item.id).indexOf(name) !== -1
    || text(item.title).indexOf(name) !== -1
    || text(item.tooltipTitle).indexOf(name) !== -1
}

function entryId(entry) {
  if (typeof entry === "string") return entry
  if (entry && typeof entry === "object") {
    var id = entry.id
    if (id !== undefined && id !== null && String(id) !== "") return String(id)
  }
  return ""
}

function layoutHasWidget(layout, id) {
  var sections = ["left", "centerBegin", "center", "centerEnd", "right", "tray"]
  for (var s = 0; s < sections.length; s++) {
    var entries = layout && layout[sections[s]]
    if (!Array.isArray(entries)) continue
    for (var i = 0; i < entries.length; i++) {
      if (entryId(entries[i]) === id) return true
    }
  }
  return false
}

// A bar widget that stands in for an app's tray item takes its place: the app's
// own icon would only show the same thing twice.
var widgetsForTrayItems = [
  { widget: "omarchy.dropbox", item: "dropbox" },
  { widget: "superwhisper.panel", item: "superwhisper" }
]

// LocalSend's item shows no state, offers only Open and Quit, and its primary
// click is a no-op, so Share > Receive is the whole surface. Hiding it by hand
// doesn't stick either: LocalSend picks a fresh tray id every launch.
function ownedByOmarchy(item, layout) {
  if (itemNamed(item, "localsend")) return true
  for (var i = 0; i < widgetsForTrayItems.length; i++) {
    var owner = widgetsForTrayItems[i]
    if (itemNamed(item, owner.item) && layoutHasWidget(layout, owner.widget)) return true
  }
  return false
}

// Whether a double-click's second click activates the item again. Wine turns
// two activates in quick succession into a double-click, which Windows apps
// like Battle.net need before they reopen, so Wine items (Ids "wine-...") get
// it. A native app that toggles its window on each activate, like qBittorrent,
// would open and hide again, so it gets one.
function activatesOnDoubleClick(item) {
  return !!item && !item.onlyMenu && String(item.id || "").indexOf("wine-") === 0
}

// The stretch of the tray section, from `start` and `length` long along the
// bar, that the drawer's clip, from `clipStart` and `clipLength` long, shows:
// { start, length }, or null while it shows none of it. An empty section
// shows once it is within a pixel of the clip's edge, as the drawer eases to
// rest.
function shownSpan(clipStart, clipLength, start, length) {
  var from = Math.max(start, clipStart)
  var to = Math.min(start + length, clipStart + clipLength)
  if (to < from) {
    if (from - to > 1) return null
    from = to
  }
  return { start: from, length: to - from }
}

// ---- the switches

// In the order they show. An `alert` is drawn in the theme's urgent color, and
// a `slow` one is looked up only at startup and when Omarchy says it changed.
var switches = [
  { id: "recording", icon: "󰻂", run: "omarchy-capture-screenrecording --stop-recording" },
  { id: "remote", icon: "󰢹", alert: true },
  { id: "sudo", icon: "󰟵", alert: true, slow: true, run: "omarchy-sudo-passwordless --disable" },
  { id: "login", icon: "", alert: true, slow: true, run: "omarchy-launch-floating-terminal-with-presentation omarchy-setup-security-passwordless-login --disable" },
  { id: "reminder", icon: "󰢌", run: "omarchy-reminder show" },
  { id: "nightlight", icon: "󰔎", run: "omarchy-toggle-nightlight" },
  { id: "silenced", icon: "󰂛", run: "omarchy-toggle-notification-silencing" },
  { id: "awake", icon: "", run: "omarchy-toggle-idle" }
]

// What probe.sh printed: a line for each switch that is on, its id and maybe a
// tab and a detail. A quick probe leaves the slow ones as they were.
function parseSwitches(output, before, quick) {
  var on = {}
  lines(output).forEach(function(line) {
    var cut = line.indexOf("\t")
    on[cut === -1 ? line : line.slice(0, cut)] = cut === -1 ? "" : line.slice(cut + 1).trim().slice(0, 200)
  })
  var result = []
  switches.forEach(function(entry) {
    var old = (before || []).filter(function(other) { return other.id === entry.id })[0]
    if (quick && entry.slow) {
      if (old) result.push(old)
    } else if (Object.prototype.hasOwnProperty.call(on, entry.id)) {
      result.push({ id: entry.id, icon: entry.icon, alert: entry.alert === true, run: entry.run || "", detail: on[entry.id] })
    }
  })
  return result
}

function lines(output) {
  return String(output || "").split("\n").map(function(line) { return line.replace(/\r$/, "") }).filter(Boolean)
}

// ---- app icons

// An icon not measured yet, or with nothing in it: all of it, as it is.
var wholeIcon = { x: 0, y: 0, width: 1, height: 1, shape: false }

// Where an icon's ink is, as fractions of its square, from its RGBA pixels, so
// that apps which leave a margin don't look smaller than those which don't.
// `shape` is for a dark icon with a transparent background: only its outline
// can be drawn as bright as the rest.
function measureIcon(pixels, width, height) {
  var left = width, top = height, right = -1, bottom = -1, inked = 0, brightest = 0
  var side = Math.max(width, height)
  // Every pixel of a small icon, and enough of a large one.
  var step = Math.max(1, Math.floor(side / 100))
  for (var y = 0; y < height; y += step) {
    for (var x = 0; x < width; x += step) {
      var at = (y * width + x) * 4
      if (pixels[at + 3] < 48) continue
      inked++
      left = Math.min(left, x)
      right = Math.max(right, x + step)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y + step)
      if (pixels[at + 3] > 200)
        brightest = Math.max(brightest, (pixels[at] * 0.299 + pixels[at + 1] * 0.587 + pixels[at + 2] * 0.114) / 255)
    }
  }
  if (right < 0) return wholeIcon
  var w = Math.min(right, width) - left, h = Math.min(bottom, height) - top
  return {
    x: (left + (side - width) / 2) / side, y: (top + (side - height) / 2) / side, width: w / side, height: h / side,
    shape: brightest < 0.6 && inked * step * step / (w * h) < 0.85
  }
}

if (typeof module !== "undefined") {
  module.exports = {
    shownSpan: shownSpan,
    ownedByOmarchy: ownedByOmarchy,
    activatesOnDoubleClick: activatesOnDoubleClick,
    switches: switches,
    parseSwitches: parseSwitches,
    wholeIcon: wholeIcon,
    measureIcon: measureIcon
  }
}