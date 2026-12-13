import AppKit
import SwiftUI

struct NotchSilhouette: Shape {
    var bottomRadius: CGFloat

    var animatableData: CGFloat {
        get { bottomRadius }
        set { bottomRadius = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let r = min(bottomRadius, rect.width / 2, rect.height / 2)

        var path = Path()
        path.move(to: CGPoint(x: rect.minX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.minY))
        path.addLine(to: CGPoint(x: rect.maxX, y: rect.maxY - r))
        path.addQuadCurve(
            to: CGPoint(x: rect.maxX - r, y: rect.maxY),
            control: CGPoint(x: rect.maxX, y: rect.maxY)
        )
        path.addLine(to: CGPoint(x: rect.minX + r, y: rect.maxY))
        path.addQuadCurve(
            to: CGPoint(x: rect.minX, y: rect.maxY - r),
            control: CGPoint(x: rect.minX, y: rect.maxY)
        )
        path.closeSubpath()
        return path
    }
}

struct IslandCapsule: View {
    let notchWidth: CGFloat
    let notchHeight: CGFloat

    @State private var expanded = false
    @State private var showSettings = false
    @State private var logoStyle = "both"
    @State private var textStyle = "center"
    @State private var widthStyle = "wide"
    @State private var heightStyle = "tall"
    @State private var cornerStyle = "default"
    @State private var openDropdown: String? = nil
    @State private var islandSize = "default"
    @State private var outlineThickness = "medium"
    private var collapsedWidth: CGFloat {
        switch widthStyle {
            case "notch": return notchWidth
            case "slightlyWide": return notchWidth + 80
            default: return notchWidth + 180
        }
    }

    private var collapsedHeight: CGFloat {
        switch heightStyle {
            case "normal": return notchHeight
            case "slightlyTall": return notchHeight + 18
            default: return notchHeight + 36
        }
    }
    private var selectedCornerRadius: CGFloat {
        switch cornerStyle {
            case "small": return 10
            case "medium": return 20
            case "large": return 30
            case "extra": return 40
            default: return expanded ? 30 : 20
        }
    }
    private var appHopLogo: NSImage? {
        let sourceURL = URL(fileURLWithPath: #filePath)
        let logoURL = sourceURL
        .deletingLastPathComponent()
        .appendingPathComponent("assets/app-hop-logo.png")

        let image = NSImage(contentsOf: logoURL)

        print("Logo path:", logoURL.path)
        print("Logo loaded:", image != nil)

        return image
    }

    @ViewBuilder
    private var collapsedContent: some View {
        if textStyle == "below" {
            VStack(spacing: 4) {
                HStack(spacing: widthStyle == "wide" ? 45 : 18) {
                    if logoStyle == "left" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 34, height: 34)
                    }

                    if logoStyle == "right" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .scaleEffect(x: -1, y: 1)
                        .frame(width: 34, height: 34)
                    }
                }

                Text("APP HOP")
                .font(.system(size: 17, weight: .bold))
                .foregroundStyle(.white)
                .tracking(2)
            }
        } else {
            if widthStyle == "wide" && heightStyle != "normal" {
                VStack(spacing: 4) {
                    HStack {
                        if logoStyle == "left" || logoStyle == "both" {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .frame(width: 34, height: 34)
                        }

                        Spacer()

                        if logoStyle == "right" || logoStyle == "both" {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .scaleEffect(x: -1, y: 1)
                            .frame(width: 34, height: 34)
                        }
                    }
                    .frame(width: collapsedWidth - 50)

                    if textStyle == "center" {
                        Text("APP HOP")
                        .font(.system(size: 17, weight: .bold))
                        .foregroundStyle(.white)
                        .tracking(2)
                    }
                }
            } else {
                HStack(spacing: 18) {
                if logoStyle == "left" || logoStyle == "both" {
                    Image(nsImage: appHopLogo!)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 34, height: 34)
                }

                if textStyle == "center" {
                    Text("APP HOP")
                    .font(.system(size: 17, weight: .bold))
                    .foregroundStyle(.white)
                    .tracking(2)
                }

                if logoStyle == "right" || logoStyle == "both" {
                    Image(nsImage: appHopLogo!)
                    .resizable()
                    .scaledToFit()
                    .scaleEffect(x: -1, y: 1)
                    .frame(width: 34, height: 34)
                }
            }
        }
    }
    }
private func appearanceDropdown(
    _ title: String,
    selection: Binding<String>,
    options: [(String, String)]
) -> some View {
    VStack(alignment: .trailing, spacing: 6) {

        Button {
            withAnimation(.easeInOut(duration: 0.2)) {
                openDropdown = openDropdown == title ? nil : title
            }
        } label: {
            HStack {
                Text(options.first(where: {
                    $0.0 == selection.wrappedValue
                })?.1 ?? "Select")

                Image(systemName: "chevron.down")
                .font(.caption)
            }
            .foregroundStyle(.white)
            .padding(.horizontal, 12)
            .padding(.vertical, 7)
            .background(Color.white.opacity(0.15))
            .clipShape(RoundedRectangle(cornerRadius: 8))
        }
        .buttonStyle(.plain)

        if openDropdown == title {
            VStack(alignment: .leading, spacing: 2) {
                ForEach(options, id: \.0) { option in
    Button {
                    selection.wrappedValue = option.0
                    openDropdown = nil
                } label: {
                    HStack {
                        Text(option.1)
                        Spacer()

                        if selection.wrappedValue == option.0 {
                            Image(systemName: "checkmark")
                        }
                    }
                    .foregroundStyle(.white)
                    .padding(8)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.white.opacity(0.08))
                }
                                .buttonStyle(.plain)
                }
            }
            .padding(4)
        .background(Color(white: 0.15))
        .clipShape(RoundedRectangle(cornerRadius: 10))
        .frame(width: 145)
        }
    }
    .frame(width: 145, alignment: .trailing)
}

    var body: some View {
        ZStack(alignment: .top) {
            NotchSilhouette(
                bottomRadius: selectedCornerRadius
            )
            .fill(Color.black)

            if expanded && outlineThickness != "off" {
                NotchSilhouette(bottomRadius: 8)
                .stroke(
                    Color.white.opacity(0.8),
                    lineWidth: outlineThickness == "thin" ? 1.5 :
                    outlineThickness == "medium" ? 3 :
                    outlineThickness == "thick" ? 4.5 : 6
                )
                .frame(width: notchWidth, height: notchHeight)
            }

            collapsedContent
            .position(
                x: collapsedWidth / 2,
                y: collapsedHeight / 2
            )
            .allowsHitTesting(false)

            if expanded {
                ScrollView(.vertical) {
                    VStack(alignment: .leading, spacing: 16) {

                        if showSettings {
                            VStack(alignment: .leading, spacing: 14) {
                                HStack {
                                    Button {
                                        showSettings = false
                                    } label: {
                                        Image(systemName: "chevron.left")
                                    }
                                    .buttonStyle(.plain)

                                    Text("Island Appearance")
                                    .font(.headline)
                                    .foregroundStyle(.white)
                                }

                                HStack {
                                    Text("Logos").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Logos", selection: $logoStyle, options: [
                                        ("none", "None"),
                                        ("left", "Left"),
                                        ("right", "Right"),
                                        ("both", "Both")
                                    ])
                                }

                                HStack {
                                    Text("Text").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Text", selection: $textStyle, options: [
                                        ("none", "None"),
                                        ("center", "Centre"),
                                        ("below", "Underneath")
                                    ])
                                }

                                HStack {
                                    Text("Width").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Width", selection: $widthStyle, options: [
                                        ("notch", "Notch"),
                                        ("slightlyWide", "Slightly wider"),
                                        ("wide", "Wide")
                                    ])
                                }

                                HStack {
                                    Text("Height").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Height", selection: $heightStyle, options: [
                                        ("normal", "Normal"),
                                        ("slightlyTall", "Slightly taller"),
                                        ("tall", "Tall")
                                    ])
                                }

                                HStack {
                                    Text("Corner Roundness").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Corners", selection: $cornerStyle, options: [
                                        ("default", "Default"),
                                        ("small", "Small"),
                                        ("medium", "Medium"),
                                        ("large", "Large"),
                                        ("extra", "Extra Large")
                                    ])
                                }
                                HStack {
                                    Text("Island Size").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Island Size", selection: $islandSize, options : [
                                        ("default", "Default"),
                                        ("big", "Big")
                                        ("extraBig", "Extra Big"),
                                        ("extraLarge", "Extra Large")
                                    ])
                                }

                                HStack {
                                    Text("Notch Outline").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Notch Outline", selection: $outlineThinkness, options: [
                                        ("off", "Off"),
                                        ("thin", "Thing"),
                                        ("medium", "Medium"),
                                        ("thick", "Thick")
                                        ("extra", "Extra Thick")
                                    ])
                                }
                            }
                        } else {

                        HStack {
                            Text("App Hop")
                            .font(.system(size: 20, weight: .bold))
                            .foregroundStyle(.white)

                        Spacer()

                        Button {
                            showSettings.toggle()
                        } label: {
                            Image(systemName: "gearshape")
                            .foregroundStyle(.gray)
                            .font(.system(size: 18))
                        }
                        .buttonStyle(.plain)
                        }

                        HStack(spacing: 12) {
                            VStack(alignment: .leading, spacing: 5) {
                                Text("Active shortcuts")
                                .font(.caption)
                                .foregroundStyle(.gray)

                            Text("-")
                            .font(.title.bold())
                            .foregroundStyle(.gray)

                        Text("-")
                        .font(.title.bold())
                        .foregroundStyle(.white)
                            }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(12)
                        .background(Color.white.opacity(0.1))
                        .clipShape(RoundedRectangle(cornerRadius: 12))

                        VStack(alignment: .leading, spacing: 5) {
                            Text("App Hop Status")
                            .font(.caption)
                            .foregroundStyle(.gray)

                        Text("Enabled")
                        .font(.title3.bold())
                        .foregroundStyle(.gray)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(12)
                        .background(Color.white.opacity(0.1))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                        }

                        Text("Quick Launcher")
                        .font(.headline)
                        .foregroundStyle(.white)

                        HStack(spacing: 18) {
                            Image(systemName: "globe")
                            Image(systemName: "chevron.left.forwardsslash.chevron.right")
                            Image(systemName: "message.fill")
                            Image(systemName: "music.note")
                        }
                        .font(.system(size: 25))
                        .foregroundStyle(.white)

                        Text("Keyboard Activity")
                        .font(.headline)
                        .foregroundStyle(.white)

                        Text("Waiting for keyboard activity...")
                        .font(.subheadline)
                        .foregroundStyle(.gray)

                        Text("Recent Activity")
                        .font(.headline)
                        .foregroundStyle(.white)

                        Text("Your recent shortcuts will appear here.")
                        .font(.subheadline)
                        .foregroundStyle(.gray)
                        }
                    }
                    .padding(.horizontal, 24)
                    .padding(.top, 60)
                    .padding(.bottom, 20)
                }
                .scrollIndicators(.hidden)
                .frame(width: 420, height: 150)
            }
        }
        .frame(
            width: expanded ? (
                islandSize == "default" ? 420 :
                islandSize == "big" ? 480 :
                islandSize === "extraBig" ? 540 : 620
            ) : collapsedWidth,
            height: expanded ? (
                islandSize === "default" ? 150 :
                islandSize == "big" ? 190 :
                islandSize === "extraBig" ? 230 : 270
            ) : collapsedHeight,
            alignment: .top
        )
        .contentShape(Rectangle())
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
    .frame(width: 420, height: 150, alignment: .top)
    .background(Color.clear)
}
}

class IslandPanel: NSPanel {
    
    override var canBecomeKey: Bool {
        true
    }

    override var canBecomeMain: Bool {
        false
    }

    override func mouseDown(with event: NSEvent) {
        makeKey()
        super.mouseDown(with: event)
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)

let mouseLocation = NSEvent.mouseLocation

let screen = NSScreen.screens.first {
    $0.frame.contains(mouseLocation)
} ?? NSScreen.screens.first(where: {
    $0.localizedName == "Built-in Display"
}) ?? NSScreen.main!

print("\n--- App Hop Display Detection ---")

for display in NSScreen.screens {
    print("\nDisplay:", display.localizedName)
    print("Resolution:", display.frame.size)
    print("Safe area:", display.safeAreaInsets)

    if let left = display.auxiliaryTopLeftArea,
    let right = display.auxiliaryTopRightArea,
    right.minX > left.maxX {

        print("Type: Macbook-style notch detected")
        print("Notch width:", right.minX - left.maxX)

    } else {
        print("Type: No physical notch detected")
    }
}

print("\nCurrently selected display:", screen.localizedName)
print("---------------------------------\n")

let width: CGFloat = 420
let height: CGFloat = 150

let centerX: CGFloat
let notchWidth: CGFloat
let notchHeight: CGFloat

if let left = screen.auxiliaryTopLeftArea,
   let right = screen.auxiliaryTopRightArea {
    centerX = (left.maxX + right.minX) / 2
    notchWidth = right.minX - left.maxX
    notchHeight = 43.5
} else {
    centerX = screen.frame.midX
    notchWidth = 180
    notchHeight = 32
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

let hostingView = NSHostingView(rootView: IslandCapsule(notchWidth: notchWidth, notchHeight: notchHeight))
hostingView.frame = NSRect(x: 0, y: 0, width: width, height: height)
hostingView.wantsLayer = true
hostingView.layer?.backgroundColor = NSColor.clear.cgColor

panel.contentView = hostingView
panel.orderFrontRegardless()

print("App Hop native island started")
print("Island frame:", panel.frame)

app.run()
