import AppKit
import SwiftUI

struct IslandCapsule: View {
    @State private var expanded = false

    var body: some View {
        VStack(spacing: 0) {
            RoundedRectangle(
                cornerRadius: expanded ? 34 : 24,
                style: .continuous
            )
            .fill(Color.black)
            .frame(
                width: expanded ? 420 : 260,
                height: expanded ? 150 : 48
            )
            .contentShape(RoundedRectangle(cornerRadius: 34))
            .onHover { hovering in
                withAnimation(
                    .spring(
                        response: 0.42,
                        dampingFraction: 0.78,
                        blendDuration: 0.15
                    )
                ) {
                    expanded = hovering
                }
            }

            Spacer(minLength: 0)
        }
        .frame(width: 420, height: 150)
        .background(Color.clear)
    }
}

class IslandPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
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

let hostingView = NSHostingView(rootView: IslandCapsule())
hostingView.frame = NSRect(x: 0, y: 0, width: width, height: height)
hostingView.wantsLayer = true
hostingView.layer?.backgroundColor = NSColor.clear.cgColor

panel.contentView = hostingView
panel.orderFrontRegardless()

print("App Hop native island started")
print("Island frame:", panel.frame)

app.run()
