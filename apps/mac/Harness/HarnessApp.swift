import SwiftUI

/// The product name lives in one constant so it can change.
public enum Brand {
    public static let productName = "Harness"
    /// Never "Claude Code" in the interface.
    public static let defaultAgentLabel = "Claude Agent"
}

@main
struct HarnessApp: App {
    @StateObject private var store = AppStore()

    var body: some Scene {
        WindowGroup(Brand.productName) {
            RootView()
                .environmentObject(store)
                .task { await store.start() }
                .frame(minWidth: 1_000, minHeight: 620)
        }
        .commands {
            CommandGroup(after: .newItem) {
                Button("Interrupt Session") { Task { await store.interrupt() } }
                    .keyboardShortcut(".", modifiers: .command)
                Button("Open in Terminal") { Task { await store.openInTerminal() } }
                    .keyboardShortcut("t", modifiers: [.command, .shift])
            }
        }

        Settings { SettingsView().environmentObject(store) }
    }
}

struct RootView: View {
    @EnvironmentObject private var store: AppStore

    var body: some View {
        NavigationSplitView {
            SessionList()
        } detail: {
            if store.selected != nil {
                ThreadView()
            } else {
                ContentUnavailableView(
                    "No session selected",
                    systemImage: "square.split.2x1",
                    description: Text("Each session works in its own git worktree, so they cannot "
                                      + "touch one another's files."))
            }
        }
        .overlay(alignment: .top) {
            if !store.connected {
                Label("Not connected to the \(Brand.productName) daemon", systemImage: "bolt.horizontal.circle")
                    .padding(8)
                    .background(.red.opacity(0.85), in: Capsule())
                    .foregroundStyle(.white)
                    .padding(.top, 8)
            }
        }
        .alert("Something went wrong",
               isPresented: .constant(store.errorText != nil),
               actions: { Button("OK") { store.errorText = nil } },
               message: { Text(store.errorText ?? "") })
    }
}
