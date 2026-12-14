import AppKit
import SwiftUI
import Foundation

struct AppHopData: Decodable {
    let shortcuts: [Shortcut]
    let analytics: Analytics

    struct Shortcut: Decodable {
        let enabled: Bool?
        let actions: [Action]?
    }

    struct Action: Decodable {
        let type: String?
        let path: String?
    }

    struct Analytics: Decodable {
        let totalKeyPresses: Int?
        let pressedKeys: [String]?
    }
}

class AppHopDataStore: ObservableObject {
    @Published var totalShortcuts = 0
    @Published var totalKeyPresses = 0
    @Published var pressedKeys: Set<String> = []
    @Published var activeShortcuts = 0
    @Published var appsConfigured = 0

    private let fileURL: URL

    init(filePath: String) {
        fileURL = URL(fileURLWithPath: filePath)

        refresh()

        Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { _ in
        self.refresh()
        }
    }

    func refresh() {
        do {
            let data = try Data(contentsOf: fileURL)
            let appData = try JSONDecoder().decode(AppHopData.self, from: data)

            totalShortcuts = appData.shortcuts.count

            activeShortcuts = appData.shortcuts.filter {
                $0.enabled != false
            }.count

            totalKeyPresses = appData.analytics.totalKeyPresses ?? 0
            pressedKeys = Set(appData.analytics.pressedKeys ?? [])

            let paths = appData.shortcuts
            .flatMap { $0.actions ?? [] }
            .compactMap { $0.path }

            appsConfigured = Set(paths).count
        } catch {
            print("Could not read App Hop data:", error)
        }
    }
}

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
    @ObservedObject var dataStore: AppHopDataStore
    let notchWidth: CGFloat
    let notchHeight: CGFloat

    @State private var expanded = false
    @State private var showSettings = false
    @State private var currentPage = 0
    @State private var logoStyle = "both"
    @State private var textStyle = "center"
    @State private var widthStyle = "wide"
    @State private var heightStyle = "slightlyTall"
    @State private var cornerStyle = "default"
    @State private var openDropdown: String? = nil
    @State private var islandSize = "extraLarge"
    @State private var outlineThickness = "off"
    @State private var islandShape = "notch"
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
            default: return notchHeight + 60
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
            VStack(spacing: -15) {
                HStack(spacing: widthStyle == "wide" ? 45 : 18) {
                    if (logoStyle == "right" || logoStyle == "both") &&
                        !(widthStyle == "notch" && heightStyle == "slightlyTall") {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 100, height: 100)
                    }

                    if logoStyle == "right" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .scaleEffect(x: -1, y: 1)
                        .frame(width: 42, height: 42)
                    }
                }

                Text("APP HOP")
                .font(.system(size: 17, weight: .bold))
                .foregroundStyle(.white)
                .tracking(2)
            }
        } else {
            if (widthStyle == "wide" || widthStyle == "notch") && heightStyle != "normal" {
                if widthStyle == "notch" && heightStyle == "slightlyTall" {
                    EmptyView()
                } else if (widthStyle == "wide" || widthStyle == "notch") && heightStyle != "normal" {
                VStack(spacing: 4) {
                    HStack {
                        if (logoStyle == "right" || logoStyle == "both") &&
                        !(widthStyle == "notch" && heightStyle == "tall") {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .frame(
                                width: heightStyle == "tall" ? 73 : 50,
                                height: heightStyle == "tall" ? 73 : 50
                            )
                            .offset(y: widthStyle == "wide" && heightStyle == "slightlyTall" ? -10 : 27)
                        }

                        Spacer()

                        if (logoStyle == "right" || logoStyle == "both") &&
                        !(widthStyle == "notch" && heightStyle == "tall") {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .scaleEffect(x: -1, y: 1)
                            .frame(
                                width: heightStyle == "tall" ? 73 : 50,
                                height: heightStyle == "tall" ? 73 : 50
                            )
                            .offset(y: widthStyle == "wide" && heightStyle == "slightlyTall" ? -10 : 27)
                        }
                    }
                    .frame(width: collapsedWidth - 20)
                    .padding(.top, 20)
                    if textStyle == "center" && !(widthStyle == "wide" && heightStyle == "slightlyTall") { 
                        Text("APP HOP")
                        .font(.system(size: 42, weight: .bold))
                        .foregroundStyle(.white)
                        .tracking(2)
                        .offset(y: widthStyle == "wide" ? -20: 0)
                    }
                }
            } else {
                HStack(spacing: 18) {
                if (logoStyle == "left" || logoStyle == "both") &&
                !(widthStyle == "notch" && heightStyle == "tall") {
                    Image(nsImage: appHopLogo!)
                    .resizable()
                    .scaledToFit()
                    .frame(width: 34, height: 34)
                }

                if textStyle == "center" {
                    Text("APP HOP")
                    .font(.system(size: 42, weight: .bold))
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
    }
private func statCard(
    _ title: String,
    value: String,
    icon: String
) -> some View {
    VStack(alignment: .leading, spacing: 8) {
        Image(systemName: icon)
        .foregroundStyle(.gray)

        Text(value)
        .font(.title.bold())
        .foregroundStyle(.white)

        Text(title)
        .font(.caption)
        .foregroundStyle(.gray)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .padding(12)
    .background(Color.white.opacity(0.1))
    .clipShape(RoundedRectangle(cornerRadius: 12))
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
            Group {
                if islandShape == "notch" {
                    NotchSilhouette(
                        bottomRadius: selectedCornerRadius
                    )
                    .fill(Color.black)
                } else if islandShape == "pill" {
                    Capsule()
                    .fill(Color.black)
                } else {
                    RoundedRectangle(cornerRadius: selectedCornerRadius)
                    .fill(Color.black)
                }
            }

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

            if !expanded  {
            collapsedContent
            .position(
                x: collapsedWidth / 2,
                y: collapsedHeight / 2
            )
            .allowsHitTesting(false)
            }
            if expanded {
                ScrollView(.vertical) {
                    VStack(alignment: .leading, spacing: 16) {

                        if showSettings {
                            VStack(alignment: .leading, spacing: 14) {
                                HStack {
                                    Text("Island Appearance")
                                    .font(.headline)
                                    .foregroundStyle(.white)

                                    Spacer()

                                    Button {
                                        showSettings = false
                                    } label: {
                                        HStack(spacing: 4) {
                                            Image(systemName: "chevron.left")
                                            Text("Back")
                                        }
                                        .foregroundStyle(.white)
                                        .font(.system(size: 14, weight: .medium))
                                        .padding(.vertical, 6)
                                        .contentShape(Rectangle())
                                    }
                                    .buttonStyle(.plain)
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
                                        ("big", "Big"),
                                        ("extraBig", "Extra Big"),
                                        ("extraLarge", "Extra Large")
                                    ])
                                }

                                HStack {
                                    Text("Notch Outline").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Notch Outline", selection: $outlineThickness, options: [
                                        ("off", "Off"),
                                        ("thin", "Thing"),
                                        ("medium", "Medium"),
                                        ("thick", "Thick"),
                                        ("extra", "Extra Thick")
                                    ])
                                }

                                HStack {
                                    Text("Island Shape").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Island Shape", selection: $islandShape, options: [
                                        ("notch", "Notch"),
                                        ("pill", "Pill"),
                                        ("rectangle", "Rectangle")
                                    ])
                                }
                            }
                        } else {
                            LazyVStack(spacing: 0) {

                                VStack(alignment: .leading, spacing: 14) {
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

                                    LazyVGrid(columns: [
                                        GridItem(.flexible()),
                                        GridItem(.flexible())
                                    ], spacing: 10) {
                                        statCard("Total Shortcuts", value: "\(dataStore.totalShortcuts)", icon: "keyboard")
                                        statCard("Keys Pressed", value: "\(dataStore.totalKeyPresses)", icon: "command")
                                        statCard("Active Shortcuts", value: "\(dataStore.activeShortcuts)", icon: "checkmark.circle")
                                        statCard("Apps Configured", value: "\(dataStore.activeShortcuts)", icon: "app")
                                    }

                                Text("Recent Activity")
                                .font(.headline)
                                .foregroundStyle(.white)
                                }
                                .containerRelativeFrame(.vertical)

                                VStack(alignment: .leading, spacing: 12) {
                                    Text("Keyboard")
                                    .font(.headline)
                                    .foregroundStyle(.white)

                                    LiveKeyboardView(pressedKeys: dataStore.pressedKeys)
                                }
                                .containerRelativeFrame(.vertical)
                                
                                VStack(alignment: .leading, spacing: 12) {
                                    Text("Analytics")
                                    .font(.headline)
                                    .foregroundStyle(.white)

                                    Text("Your keyboard analytics will appear here.")
                                    .foregroundStyle(.gray)

                                Spacer()
                                }
                                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                                .containerRelativeFrame(.vertical)
                            }
                            .scrollTargetLayout()
                        }
                    }
                    .padding(.horizontal, 24)
                    .padding(.top, 60)
                    .padding(.bottom, 20)
                }
                .scrollIndicators(.hidden)
                .scrollTargetBehavior(.viewAligned)
                .frame(
                    width: islandSize == "default" ? 420:
                    islandSize == "big" ? 480 :
                    islandSize == "extraBig" ? 540 : 620,
                    height: islandSize == "default" ? 150 :
                    islandSize == "big" ? 190 :
                    islandSize == "extraBig" ? 230 : 270
                )
            }
        }
        .offset(y: islandShape == "notch" ? 0 : 10)
        .clipShape(
            islandShape == "pill"
            ? AnyShape(Capsule())
            : islandShape == "rectangle"
            ? AnyShape(RoundedRectangle(cornerRadius: selectedCornerRadius))
            : AnyShape(NotchSilhouette(bottomRadius: selectedCornerRadius))
        )
        .frame(
            width: expanded ? (
                islandSize == "default" ? 420 :
                islandSize == "big" ? 480 :
                islandSize == "extraBig" ? 540 : 620
            ) : collapsedWidth,
            height: expanded ? (
                islandSize == "default" ? 150 :
                islandSize == "big" ? 190 :
                islandSize == "extraBig" ? 230 : 270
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
    .frame(width: 620, height: 270, alignment: .top)
    .background(Color.clear)
}
}


struct LiveKeyboardView: View {
    let pressedKeys: Set<String>

    private let rows = [
        ["esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12"],
        ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="],
        ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"],
        ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";","'"],
        ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/"],
        ["fn", "control", "option", "command", "space", "command", "option", "←", "↑", "↓", "→"]
    ]

    private func keyWidth(_ key: String) -> CGFloat {
        switch key {
            case "space": return 125
            case "shift": return 55
            case "command": return 44
            case "control", "option": return 40
            case "tab", "caps": return 34
            case "esc": return 30
            default: return 24
        }
    }

    private func keyCode(_ key: String) -> [String] {
        switch key {
            case "esc": return ["Escape"]
            case "space": return ["Space"]
            case "fn": return ["Fn"]
            case "tab": return ["Tab"]
            case "caps": return ["CapsLock"]
            case "shift": return ["ShiftLeft", "ShiftRight"]
            case "control": return ["ControlLeft", "ControlRight"]
            case "option": return ["AltLeft", "AltRight"]
            case "command": return ["MetaLeft", "MetaRight"]

            case "←": return ["ArrowLeft"]
            case "↑": return ["ArrowUp"]
            case "↓": return ["ArrowDown"]
            case "→": return ["ArrowRight"]

            case "`": return ["Backquote"]
            case "-": return ["Minus"]
            case "=": return ["Equal"]
            case "[": return ["BracketLeft"]
            case "]": return ["BracketRight"]
            case ";": return ["Semicolon"]
            case "'": return ["Quote"]
            case ",": return ["Comma"]
            case ".": return ["Period"]
            case "/": return ["Slash"]
            
            default:
            if key.count == 1 {
                let character = key.uppercased()

                if character >= "A" && character <= "Z" {
                    return ["Key\(character)"]
                }
                if character >= "0" && character <= "g" {
                    return ["Digit\(character)"]
                }
            }

            if key.hasPrefix("F"), Int(key.dropFirst()) != nil {
                return [key]
            }

            return []
        }
    }

    var body: some View {
        VStack(spacing: 6) {
        ForEach(rows.indices, id: \.self) { row in
        HStack(spacing: 6) {
        ForEach(rows[row], id: \.self) { key in
        let isPressed = keyCode(key).contains {
            pressedKeys.contains($0)
        }

        Text(key == "space" ? "" : key.uppercased())
        .font(.system(size: 11, weight: .semibold))
        .foregroundStyle(isPressed ? .black : .white)
        .frame(width: keyWidth(key), height: 27)
        .background(
            isPressed ? Color.green : Color.white.opacity(0.12)
        )
        .clipShape(RoundedRectangle(cornerRadius: 5))
             }
            }
        }
    }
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

let width: CGFloat = 620
let height: CGFloat = 270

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

let dataPath = CommandLine.arguments.count > 1
? CommandLine.arguments[1]
: FileManager.default.temporaryDirectory
.appendingPathComponent("app-hop-data.json").path

let dataStore = AppHopDataStore(filePath: dataPath)

let hostingView = NSHostingView(
    rootView: IslandCapsule(
        dataStore: dataStore,
        notchWidth: notchWidth,
        notchHeight: notchHeight
    )
)
hostingView.frame = NSRect(x: 0, y: 0, width: width, height: height)
hostingView.wantsLayer = true
hostingView.layer?.backgroundColor = NSColor.clear.cgColor

panel.contentView = hostingView
panel.orderFrontRegardless()

print("App Hop native island started")
print("Island frame:", panel.frame)

app.run()