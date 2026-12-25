import QtQuick
import QtQuick.Effects
import QtQuick.Window
import "Model.js" as Model

// An app's tray icon drawn like the bar's own: in the bar's color, its shades
// kept, and as large as they are whatever margin the app left around it.
Item {
  id: root

  property string source: ""
  property color color: "white"
  // A symbolic icon has a fixed fill that its host is meant to replace.
  property bool symbolic: false

  property var ink: Model.wholeIcon
  readonly property bool shape: symbolic || ink.shape
  // Not without end, or an icon that is only a dot would fill the slot.
  readonly property real side: Math.min(width, height) * Math.min(1.8, 1 / Math.max(ink.width, ink.height))

  onSourceChanged: reader.measure()

  Image {
    id: picture
    x: root.width / 2 - (root.ink.x + root.ink.width / 2) * root.side
    y: root.height / 2 - (root.ink.y + root.ink.height / 2) * root.side
    width: root.side
    height: root.side
    fillMode: Image.PreserveAspectFit
    // In physical pixels, or it is blurry on a scaled screen.
    sourceSize.width: Math.round(root.side * Screen.devicePixelRatio)
    sourceSize.height: Math.round(root.side * Screen.devicePixelRatio)
    source: root.source
    visible: false
    layer.enabled: true
  }

  MultiEffect {
    anchors.fill: picture
    visible: !root.shape
    source: picture
    colorization: 1
    colorizationColor: root.color
  }

  Rectangle {
    anchors.fill: picture
    visible: root.shape
    color: root.color
    layer.enabled: visible
    layer.effect: MultiEffect {
      maskEnabled: true
      maskSource: picture
      maskThresholdMin: 0.5
      maskSpreadAtMin: 1.0
    }
  }

  // Only reads the icon's own pixels. Drawing it and reading that back goes
  // wrong on a scaled screen.
  Canvas {
    id: reader

    property string loading: ""

    width: 1
    height: 1
    opacity: 0
    renderTarget: Canvas.Image

    function measure() {
      if (!available || !root.source) return
      if (loading && loading !== root.source) unloadImage(loading)
      loading = root.source
      if (isImageLoaded(loading)) requestPaint()
      else loadImage(loading)
    }

    onAvailableChanged: measure()
    onImageLoaded: requestPaint()
    onPaint: {
      if (!loading || !isImageLoaded(loading)) return
      var image = getContext("2d").createImageData(loading)
      if (image && image.data) root.ink = Model.measureIcon(image.data, image.width, image.height)
    }
  }
}
