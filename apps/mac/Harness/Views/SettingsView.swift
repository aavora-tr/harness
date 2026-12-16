import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var store: AppStore
    @State private var oncallEnabled = false
    @State private var busy = false

    var body: some View {
        TabView {
            general.tabItem { Label("General", systemImage: "gear") }
            oncall.tabItem { Label("On-call", systemImage: "bell") }
        }
        .frame(width: 460, height: 320)
        .task { await store.refreshStatus(); oncallEnabled = store.status?.oncallEnabled ?? false }
    }

    private var general: some View {
        Form {
            LabeledContent("Daemon") {
                Text(store.connected ? "Connected" : "Not running")
                    .foregroundStyle(store.connected ? .green : .red)
            }
            if let status = store.status {
                LabeledContent("Protocol", value: String(status.protocolVersion))
                LabeledContent("Sessions", value: String(status.sessionCount))
            }
            Text("Onboarding, connectors and the policy file are edited in the \(Brand.productName) "
                 + "window served by the daemon.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .formStyle(.grouped)
    }

    private var oncall: some View {
        Form {
            Toggle("Turn on-call mode on", isOn: $oncallEnabled)
                .disabled(busy || store.status?.policyValid == false)
                .onChange(of: oncallEnabled) { _, want in
                    Task {
                        busy = true
                        struct P: Encodable { let enabled: Bool }
                        _ = try? await store.rpc.call("oncall.setEnabled", P(enabled: want), as: EmptyResult.self)
                        await store.refreshStatus()
                        busy = false
                    }
                }
            if store.status?.policyValid == false {
                Label("The policy file is invalid, so on-call cannot run.", systemImage: "exclamationmark.triangle")
                    .foregroundStyle(.orange)
            }
            Text("""
                 On-call only runs while this Mac is awake and the daemon is running. \
                 Nothing is detected while it is asleep. In on-call mode every rule that \
                 would ask becomes a denial, and a session is given read-only credentials.
                 """)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .formStyle(.grouped)
    }
}
