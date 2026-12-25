const test = require("node:test")
const assert = require("node:assert")
const fs = require("node:fs")
const path = require("node:path")
const Model = require("../Model.js")

const ids = list => list.map(entry => entry.id)

test("switches: only those that are on, in their own order", () => {
  assert.deepEqual(Model.parseSwitches("", [], false), [])
  assert.deepEqual(ids(Model.parseSwitches("awake\t\nrecording\t\nnonsense\nconstructor\n", [], false)), ["recording", "awake"])
  assert.equal(Model.parseSwitches("reminder\tTea <b>12:00</b>\n", [], false)[0].detail, "Tea <b>12:00</b>")
  assert.equal(Model.parseSwitches("reminder\t" + "x".repeat(999), [], false)[0].detail.length, 200)
})

test("a quick look keeps the slow ones, a full one does not", () => {
  const before = Model.parseSwitches("sudo\t\nawake\t\n", [], false)
  assert.deepEqual(ids(Model.parseSwitches("silenced\t\n", before, true)), ["sudo", "silenced"])
  assert.deepEqual(ids(Model.parseSwitches("silenced\t\n", before, false)), ["silenced"])
})

test("every switch has its words, and the probe knows it", () => {
  const words = JSON.parse(fs.readFileSync(path.join(__dirname, "../i18n/en.json")))
  const probe = fs.readFileSync(path.join(__dirname, "../probe.sh"), "utf8")
  for (const entry of Model.switches) {
    assert.ok(words["switch." + entry.id], entry.id)
    assert.match(probe, new RegExp("on " + entry.id + "\\b"))
    assert.ok(entry.icon)
  }
})

function icon(side, inside, color) {
  const pixels = new Array(side * side * 4).fill(0)
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++)
    if (inside(x, y)) pixels.splice((y * side + x) * 4, 4, ...color)
  return pixels
}

test("an icon is measured without its margin", () => {
  const ink = Model.measureIcon(icon(8, (x, y) => x >= 2 && x < 6 && y >= 3 && y < 5, [255, 255, 255, 255]), 8, 8)
  assert.deepEqual(ink, { x: 0.25, y: 0.375, width: 0.5, height: 0.25, shape: false })
  assert.equal(Model.measureIcon(icon(8, () => false, []), 8, 8), Model.wholeIcon)
})

test("one that isn't square sits in the middle of its square", () => {
  const wide = new Array(8 * 4 * 4).fill(255)
  assert.deepEqual(Model.measureIcon(wide, 8, 4), { x: 0, y: 0.25, width: 1, height: 0.5, shape: false })
})

test("a dark outline is drawn as a shape, a dark tile is not", () => {
  const black = [0, 0, 0, 255]
  assert.equal(Model.measureIcon(icon(8, (x, y) => x === y, black), 8, 8).shape, true)
  assert.equal(Model.measureIcon(icon(8, () => true, black), 8, 8).shape, false)
})