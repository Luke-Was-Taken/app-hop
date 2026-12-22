import AppKit
import SwiftUI
import Foundation

struct AppHopData: Decodable {
    let shortcuts: [Shortcut]
    let analytics: Analytics
    let settings: Settings

    struct Settings: Decodable {
        let logoStyle: String?
        let textStyle: String?
        let widthStyle: String?
        let heightStyle: String?
        let cornerStyle: String?
        let islandSize: String?
        let outlineThickness: String?
        let islandShape: String?
    }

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
        let keyCounts: [String: Int]?
        let modifierCounts: [String: Int]?
    }
}

class AppHopDataStore: ObservableObject {
    @Published var totalShortcuts = 0
    @Published var totalKeyPresses = 0
    @Published var pressedKeys: Set<String> = []
    @Published var activeShortcuts = 0
    @Published var appsConfigured = 0
    @Published var mostPressedKey = "No data yet"
    @Published var mostPressedKeyCount = 0

    @Published var mostUsedModifier = "No data yet"
    @Published var mostUsedModifierCount = 0
    @Published var logoStyle = "both"
    @Published var textStyle = "on"
    @Published var widthStyle = "wide"
    @Published var heightStyle = "slightlyTall"
    @Published var cornerStyle = "default"
    @Published var islandSize = "extraLarge"
    @Published var outlineThickness = "off"
    @Published var islandShape = "notch"

    private let fileURL: URL

    init(filePath: String) {
        fileURL = URL(fileURLWithPath: filePath)

        refresh()

        Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { _ in
        self.refresh()
        }
    }

    func refresh() {
        guard FileManager.default.fileExists(atPath: fileURL.path) else {
            return
        }

        do {
            let data = try Data(contentsOf: fileURL)
            let appData = try JSONDecoder().decode(AppHopData.self, from: data)
            let settings = appData.settings
            if logoStyle != (settings.logoStyle ?? "both") {
                logoStyle = settings.logoStyle ?? "both"
            }
            if textStyle != (settings.textStyle ?? "center") {
                textStyle = settings.textStyle ?? "center"
            }
            if widthStyle != (settings.widthStyle ?? "wide") {
                widthStyle = settings.widthStyle ?? "wide"
            }
            if heightStyle != (settings.heightStyle ?? "slightlyTall") {
                heightStyle = settings.heightStyle ?? "slightlyTall"
            }
            if cornerStyle != (settings.cornerStyle ?? "default") {
                cornerStyle = settings.cornerStyle ?? "default"
            }
            if islandSize != (settings.islandSize ?? "extraLarge") {
                islandSize = settings.islandSize ?? "extraLarge"
            }
            if outlineThickness != (settings.outlineThickness ?? "off") {
                outlineThickness = settings.outlineThickness ?? "off"
            }
            if islandShape != (settings.islandShape ?? "notch") {
                islandShape = settings.islandShape ?? "notch"
            }

            totalShortcuts = appData.shortcuts.count

            activeShortcuts = appData.shortcuts.filter {
                $0.enabled != false
            }.count

            totalKeyPresses = appData.analytics.totalKeyPresses ?? 0
            pressedKeys = Set(appData.analytics.pressedKeys ?? [])
            let keyCounts = appData.analytics.keyCounts ?? [:]

            if let mostPressed = keyCounts.max(by: { $0.value < $1.value }) {
                mostPressedKey = mostPressed.key
                mostPressedKeyCount = mostPressed.value
            } else {
                mostPressedKey = "No data yet"
                mostPressedKeyCount = 0
            }

            let modifierCounts = appData.analytics.modifierCounts ?? [:]

            if let mostUsed = modifierCounts.max(by: { $0.value < $1.value}) {
                mostUsedModifier = mostUsed.key
                mostUsedModifierCount = mostUsed.value
            } else {
                mostUsedModifier = "No data yet"
                mostUsedModifierCount = 0
            }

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
    @State private var openDropdown: String? = nil
    private var logoStyle: String { dataStore.logoStyle }
    private var textStyle: String { dataStore.textStyle}
    private var widthStyle: String { dataStore.widthStyle }
    private var heightStyle: String { dataStore.heightStyle}
    private var cornerStyle: String { dataStore.cornerStyle }
    private var islandSize: String { dataStore.islandSize}
    private var outlineThickness: String { dataStore.outlineThickness }
    private var islandShape: String { dataStore.islandShape }

private var logoSize: Double {
    widthStyle == "notch" && heightStyle == "slightlyTall" ? 23 : 50
}

private var verticalPosition: Double { 0 }
private var logoHorizontal: Double { 0 }
private var textVertical: Double { 0 }
private var textHorizontal: Double { 0 }

    private var keyboardScale: CGFloat {
        switch islandSize {
            case "default": return 0.34
            case "big": return 0.40
            case "extraBig": return 0.47
            default: return 0.57
        }
    }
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

        return image
    }

@ViewBuilder
private var collapsedContent: some View {
    if textStyle == "below" {
        VStack(spacing: -15) {
            HStack(spacing: widthStyle == "wide" ? 45 : 18) {
                if logoStyle == "right" || logoStyle == "both" {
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
                    .frame(width:42, height: 42)
                }
            }

            Text("APP HOP")
            .font(.system(size: 17, weight: .bold))
            .foregroundStyle(.white)
            .tracking(2)
        }
    } else {
        if (widthStyle == "wide" || widthStyle == "notch" || widthStyle == "slightlyWide") && heightStyle != "normal" {

            if widthStyle == "notch" && heightStyle == "slightlyTall" {
                EmptyView()
            } else if widthStyle == "slightlyWide" && heightStyle == "tall" {
                HStack(spacing: 8) {
                    if logoStyle == "left" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .frame(width: CGFloat(logoSize), height: CGFloat(logoSize))
                        .offset(
                            x: CGFloat(logoHorizontal),
                            y: CGFloat(verticalPosition)
                        )
                    }

                    if textStyle == "on"{
                        Text("APP HOP")
                        .font(.system(size: 30, weight: .bold))
                        .foregroundStyle(.white)
                        .tracking(2)
                        .lineLimit(1)
                        .minimumScaleFactor(0.5)
                    }

                    if logoStyle == "right" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .scaleEffect(x: -1, y: 1)
                        .frame(width: CGFloat(logoSize), height: CGFloat(logoSize))
                    }
                }
                .frame(width: collapsedWidth - 20, height: collapsedHeight)
                .offset(y: 14)

            }  else if (widthStyle == "wide" || widthStyle == "notch") && heightStyle != "normal" {
                VStack(spacing: 4) {
                    HStack(spacing: 0) {
                        if (logoStyle == "right" || logoStyle == "both") &&
                         !(widthStyle == "notch" && heightStyle == "tall") {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .frame(
                                width: CGFloat((heightStyle == "tall" ? 73.0 : 50.0) ?? (heightStyle == "tall" ? 73 : 50)),
                                height: CGFloat((heightStyle == "tall" ? 73.0 : 50.0) ?? (heightStyle == "tall" ? 73 : 50))
                            )
                            .offset(
                                x: CGFloat(logoHorizontal),
                                y: CGFloat(widthStyle == "wide" && heightStyle == "tall" ? 27 : (widthStyle == "wide" &&
                                heightStyle == "slightlyTall" ? -10 : (widthStyle == "wide" ? -20 : 0)))
                            )
                        }

                        Spacer()

                        if (logoStyle == "right" || logoStyle == "both") &&
                        !(widthStyle == "notch" && heightStyle == "tall") {
                            Image(nsImage: appHopLogo!)
                            .resizable()
                            .scaledToFit()
                            .scaleEffect(x: -1, y: 1)
                            .frame(
                                width: CGFloat((heightStyle == "tall" ? 73.0 : 50.0) ?? (heightStyle == "tall" ? 73 : 50)),
                                height: CGFloat((heightStyle == "tall" ? 73.0 : 50.0) ?? (heightStyle == "tall" ? 73 : 50))
                            )
                            .offset(y: widthStyle == "wide" && heightStyle == "slightlyTall" ? -10 : 27)
                        }
                    }
                    .frame(width: collapsedWidth - 20)
                    .padding(.top, 20)
                    
                    if textStyle == "on" && !(widthStyle == "wide" && heightStyle == "slightlyTall") {
                        Text("APP HOP")
                        .font(.system(size: 42, weight: .bold))
                        .foregroundStyle(.white)
                        .tracking(2)
                        .offset(y: widthStyle == "wide" && heightStyle == "tall" ? -28 : (widthStyle == "wide" ? -20 : 0))
                    }
                }
            } else if widthStyle == "slightlyWide" && heightStyle == "slightlyTall" {
                HStack {
                    if logoStyle == "left" || logoStyle == "both" {
                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .frame(width: 34, height: 34)
                        .offset(x: -12)

                        Spacer()
                    }

                    
                    if logoStyle == "right" || logoStyle == "both" {
                        Spacer()

                        Image(nsImage: appHopLogo!)
                        .resizable()
                        .scaledToFit()
                        .scaleEffect(x: -1, y:1)
                        .frame(width: 34, height: 34)
                        .offset(x: 12)
                    }
                }
                .frame(width: collapsedWidth - 29)

} else {
    HStack(spacing: 18) {
        if logoStyle == "left" || logoStyle == "both" {
            Image(nsImage: appHopLogo!)
            .resizable()
            .scaledToFit()
            .frame(width: 34, height: 34)
        }

        if textStyle == "on" {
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
                                .padding(.top, 35)

                                HStack {
                                    Text("Logos").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Logos", selection: $dataStore.logoStyle, options: [
                                        ("none", "None"),
                                        ("left", "Left"),
                                        ("right", "Right"),
                                        ("both", "Both")
                                    ])
                                }

                                HStack {
                                    Text("Text").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Text", selection: $dataStore.textStyle, options: [
                                        ("none", "None"),
                                        ("center", "Centre"),
                                        ("below", "Underneath")
                                    ])
                                }

                                HStack {
                                    Text("Width").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Width", selection: $dataStore.widthStyle, options: [
                                        ("notch", "Notch"),
                                        ("slightlyWide", "Slightly wider"),
                                        ("wide", "Wide")
                                    ])
                                }

                                HStack {
                                    Text("Height").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Height", selection: $dataStore.heightStyle, options: [
                                        ("normal", "Normal"),
                                        ("slightlyTall", "Slightly taller"),
                                        ("tall", "Tall")
                                    ])
                                }

                                HStack {
                                    Text("Corner Roundness").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Corners", selection: $dataStore.cornerStyle, options: [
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
                                    appearanceDropdown("Island Size", selection: $dataStore.islandSize, options : [
                                        ("default", "Default"),
                                        ("big", "Big"),
                                        ("extraBig", "Extra Big"),
                                        ("extraLarge", "Extra Large")
                                    ])
                                }

                                HStack {
                                    Text("Notch Outline").foregroundStyle(.white)
                                    Spacer()
                                    appearanceDropdown("Notch Outline", selection: $dataStore.outlineThickness, options: [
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
                                    appearanceDropdown("Island Shape", selection: $dataStore.islandShape, options: [
                                        ("notch", "Notch"),
                                        ("pill", "Pill"),
                                        ("rectangle", "Rectangle")
                                    ])
                                }
                            }
                        } else {
                            LazyVStack(spacing:
                            islandSize == "default" ? 100 :
                            islandSize == "big" ? 75 :
                            islandSize == "extraBig" ? 35 : 0
                            ) {

                                VStack(alignment: .leading, spacing: 14) {
                                    HStack {
                                        Text("App Hop")
                                        .font(.system(size: 20, weight: .bold))
                                        .foregroundStyle(.white)

                                        Spacer()
                                    }

                                    LazyVGrid(columns: [
                                        GridItem(.flexible()),
                                        GridItem(.flexible())
                                    ], spacing: 10) {
                                        statCard("Total Shortcuts", value: "\(dataStore.totalShortcuts)", icon: "keyboard")
                                        statCard("Keys Pressed", value: "\(dataStore.totalKeyPresses)", icon: "command")
                                        statCard("Active Shortcuts", value: "\(dataStore.activeShortcuts)", icon: "checkmark.circle")
                                        statCard("Apps Configured", value: "\(dataStore.appsConfigured)", icon: "app")
                                    }
                                }
                                .containerRelativeFrame(.vertical)

                                VStack(alignment: .leading, spacing: 12) {
                                    Text("Keyboard")
                                    .font(.headline)
                                    .foregroundStyle(.white)

                                    LiveKeyboardView(
                                        pressedKeys: dataStore.pressedKeys,
                                        scale: keyboardScale
                                        )
                            }
                            .containerRelativeFrame(.vertical)
                            .clipped()
                                
                                VStack(alignment: .leading, spacing: 14) {
                                    Text("Keyboard Analytics")
                                    .font(.headline)
                                    .foregroundStyle(.white)

                                    LazyVGrid(columns: [
                                        GridItem(.flexible()),
                                        GridItem(.flexible())
                                    ], spacing: 10) {

                                        statCard(
                                            "Total Key Presses",
                                            value: "\(dataStore.totalKeyPresses)",
                                            icon: "keyboard"
                                        )

                                        statCard(
                                            "Most Pressed Key",
                                            value: "\(dataStore.mostPressedKey) (\(dataStore.mostPressedKeyCount) times)",
                                            icon: "key"
                                        )

                                        statCard(
                                            "Most Used Modifier",
                                            value: "\(dataStore.mostUsedModifier) (\(dataStore.mostUsedModifierCount) times)",
                                            icon: "command"
                                        )
                                    }

                                    Spacer()
                                }
                                .containerRelativeFrame(.vertical)
                                .frame(maxWidth: .infinity, alignment: .topLeading)                            }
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
    let scale: CGFloat

    private let rows = [
        ["esc", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", "Touch ID"],
        ["`", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "Delete"],
        ["Tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]", "\\"],
        ["Caps Lock", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";","'", "Return"],
        ["Shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "Shift"],
        ["Fn", "Control", "Option", "Command", "Space", "Command", "Option"]
    ]

    private func keyWidth(_ key: String) -> CGFloat {
        switch key {
            case "Touch ID": return 90
            case "Delete": return 130
            case "Tab": return 115
            case "Caps Lock": return 75
            case "Return": return 180
            case "Shift": return 125
            case "Space": return 290
            case "Fn": return 75
            case "Control": return 75
            case "Option": return 65
            case "Command": return 95
            case "Esc": return 70
            default: return 58
        }
    }

    private func keyCode(_ key: String) -> [String] {
        switch key {
            case "Esc": return ["Escape"]
            case "Space": return ["Space"]
            case "Fn": return ["Fn"]
            case "Tab": return ["Tab"]
            case "Caps Lock": return ["CapsLock"]
            case "Delete": return ["Backspace"]
            case "Return": return ["Enter"]
            case "Shift": return ["ShiftLeft", "ShiftRight"]
            case "Control": return ["ControlLeft", "ControlRight"]
            case "Option": return ["AltLeft", "AltRight"]
            case "Command": return ["MetaLeft", "MetaRight"]
            case "\\": return ["Backslash"]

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
                if character >= "0" && character <= "9" {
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
    VStack(spacing: 7) {
        ForEach(rows.indices, id: \.self) { row in
        HStack(spacing: 7) {
            ForEach(Array(rows[row].enumerated()), id: \.offset) {_, key in
            let isPressed = keyCode(key).contains {
                pressedKeys.contains($0)
            }

            Text(key == "Space" ? "" : key.uppercased())
            .font(.system(
                size: row == 0 ? 12 : 11,
                weight: .semibold
            ))
            .foregroundStyle(isPressed ? .black : .white)
            .frame(
                width: keyWidth(key),
                height: row == 0 ? 42 : 58
            )
            .background(
                isPressed
                ? Color.white
                : Color(
                    red: 0.17,
                    green: 0.17,
                    blue: 0.17
                )
            )
            .clipShape(
                RoundedRectangle(cornerRadius: 6)
            )
            .animation(.easeOut(duration: 0.12), value: isPressed)
        }
        }
    }
}
.padding(10)
.background(Color(red: 0.09, green: 0.09, blue: 0.09))
.clipShape(RoundedRectangle(cornerRadius: 9))

.frame(width: 995, height: 387)
.scaleEffect(scale)
.frame(width: 995 * scale, height: 387 * scale)

.frame(maxWidth: .infinity, alignment: .center)
    }
}

class IslandPanel: NSPanel {
    override var canBecomeKey: Bool {
        false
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

app.run()