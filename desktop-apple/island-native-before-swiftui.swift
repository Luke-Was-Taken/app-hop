import AppKit
import QuartzCore

class IslandPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

class IslandView: NSView {
    var isExpanded = false

    let collapsedFrame = NSRect(x: 80, y: 102, width: 260, height: 48)
    let expandedFrame = NSRect(x: 0, y: 0, width: 420, height: 150)

    let shapeView = NSView()

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()

        shapeView.wantsLayer = true
        shapeView.layer?.anchorPoint = CGPoint(x: 0.5, y: 0.5)
        shapeView.layer?.backgroundColor = NSColor.black.cgColor
        shapeView.layer?.cornerRadius = 24
        shapeView.frame = collapsedFrame

        if shapeView.superview == nil {
            addSubview(shapeView)
        }

        refreshTrackingArea()
    }

    func refreshTrackingArea() {
        trackingAreas.forEach { removeTrackingArea($0) }

        let area = NSTrackingArea(
            rect: isExpanded ? bounds : collapsedFrame,
            options: [.mouseEnteredAndExited, .activeAlways],
            owner: self,
            userInfo: nil
        )

        addTrackingArea(area)
    }

    func animateShape(to targetFrame: NSRect) {
        guard let layer = shapeView.layer else { return }

        let current = layer.presentation() ?? layer

        let targetRadius = targetFrame.height / 2

        let boundsAnimation = CABasicAnimation(keyPath: "bounds")
        boundsAnimation.fromValue = current.bounds
        boundsAnimation.toValue = CGRect(
            origin: .zero,
            size: targetFrame.size
        )

        let positionAnimation = CABasicAnimation(keyPath: "position")
        positionAnimation.fromValue = current.position
        positionAnimation.toValue = CGPoint(
            x: targetFrame.midX,
            y: targetFrame.midY
        )

        let radiusAnimation = CABasicAnimation(keyPath: "cornerRadius")
        radiusAnimation.fromValue = current.cornerRadius
        radiusAnimation.toValue = targetRadius

        let group = CAAnimationGroup()
        group.animations = [
            boundsAnimation,
            positionAnimation,
            radiusAnimation
        ]
        group.duration = 0.4
        group.timingFunction = CAMediaTimingFunction(
            controlPoints: 0.22, 1.0, 0.36, 1.0
        )

        CATransaction.begin()
        CATransaction.setDisableActions(true)
        shapeView.frame = targetFrame
        layer.cornerRadius = targetRadius
        CATransaction.commit()

        layer.add(group, forKey: "islandAnimation")
    }

    override func mouseEntered(with event: NSEvent) {
        guard !isExpanded else { return }

        isExpanded = true
        refreshTrackingArea()
        animateShape(to: expandedFrame)
    }

    override func mouseExited(with event: NSEvent) {
        guard isExpanded else { return }

        isExpanded = false
        refreshTrackingArea()
        animateShape(to: collapsedFrame)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)

guard let screen = NSScreen.main else {
    fatalError("Could not find display")
}

let width: CGFloat = 420
let height: CGFloat = 150

let centerX: CGFloat

if let left = screen.auxiliaryTopLeftArea,
   let right = screen.auxiliaryTopRightArea {
    centerX = (left.maxX + right.minX) / 2
} else {
    centerX = screen.frame.midX
}

let frame = NSRect(
    x: centerX - width / 2,
    y: screen.frame.maxY - height,
    width: width,
    height: height
)

let panel = IslandPanel(
    contentRect: frame,
    styleMask: [.borderless, .nonactivatingPanel],
    backing: .buffered,
    defer: false
)

panel.level = .statusBar
panel.backgroundColor = .clear
panel.isOpaque = false
panel.hasShadow = false
panel.ignoresMouseEvents = false
panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]

let island = IslandView(frame: NSRect(
    x: 0,
    y: 0,
    width: width,
    height: height
))

panel.contentView = island
panel.orderFrontRegardless()

print("App Hop native island started")
print("Island frame:", panel.frame)

app.run()
