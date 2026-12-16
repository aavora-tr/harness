import SwiftUI

/// Nothing runs until a person decides. The wording of the middle button says
/// exactly how far the permission reaches, because for a shell command it
/// covers that command and not the shell.
struct ApprovalView: View {
    @EnvironmentObject private var store: AppStore
    let approval: Approval

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Approval needed: \(approval.tool)", systemImage: "hand.raised")
                .font(.headline)
            Text("The agent wants to run this. Nothing happens until you decide.")
                .font(.caption)
                .foregroundStyle(.secondary)
            if let rule = approval.rule {
                Text(rule)
                    .font(.system(.caption, design: .monospaced))
                    .foregroundStyle(.secondary)
            }
            Text(inputText)
                .font(.system(.caption, design: .monospaced))
                .textSelection(.enabled)
                .padding(8)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(.quaternary.opacity(0.5), in: RoundedRectangle(cornerRadius: 6))

            HStack {
                Button("Allow") { decide("allow") }
                    .keyboardShortcut("a", modifiers: [.command])
                Button(sessionGrantLabel) { decide("allow-session") }
                Button("Deny", role: .destructive) { decide("deny") }
                    .keyboardShortcut("d", modifiers: [.command])
            }
        }
        .padding(12)
        .background(.orange.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
    }

    private var sessionGrantLabel: String {
        approval.tool == "Bash" ? "Allow this command for the session" : "Allow for this session"
    }

    private var inputText: String {
        guard let value = approval.input?.value else { return "" }
        if let dict = value as? [String: Any] {
            if let command = dict["command"] as? String { return command }
            if let data = try? JSONSerialization.data(withJSONObject: dict, options: [.prettyPrinted]),
               let text = String(data: data, encoding: .utf8) {
                return text
            }
        }
        return String(describing: value)
    }

    private func decide(_ decision: String) {
        Task { await store.decide(approval, decision) }
    }
}
