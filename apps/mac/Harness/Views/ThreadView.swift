import SwiftUI

struct ThreadView: View {
    @EnvironmentObject private var store: AppStore
    @State private var draft = ""

    var body: some View {
        VStack(spacing: 0) {
            header
            Divider()
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 10) {
                        ForEach(store.events, id: \.id) { EventRow(event: $0) }
                        if let approval = store.pendingApproval {
                            ApprovalView(approval: approval).id("approval")
                        }
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .onChange(of: store.events.count) { _, _ in
                    withAnimation { proxy.scrollTo(store.events.last?.id, anchor: .bottom) }
                }
            }
            Divider()
            composer
        }
    }

    @ViewBuilder private var header: some View {
        if let session = store.selected {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(session.title ?? "Untitled session").font(.headline)
                    if let branch = session.branch {
                        Text(branch).font(.caption).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                if session.terminalHeld == true {
                    Label("Open in a terminal", systemImage: "terminal")
                        .font(.caption)
                        .foregroundStyle(.orange)
                }
                Button("Open in terminal") { Task { await store.openInTerminal() } }
                Button("Interrupt") { Task { await store.interrupt() } }
                    .disabled(session.state != .running)
            }
            .padding(12)
        }
    }

    private var composer: some View {
        HStack(alignment: .bottom, spacing: 8) {
            TextEditor(text: $draft)
                .font(.body)
                .frame(minHeight: 44, maxHeight: 120)
                .overlay(alignment: .topLeading) {
                    if draft.isEmpty {
                        Text("Message the agent")
                            .foregroundStyle(.tertiary)
                            .padding(.leading, 5).padding(.top, 8)
                            .allowsHitTesting(false)
                    }
                }
            Button("Send") {
                let text = draft
                draft = ""
                Task { await store.send(text) }
            }
            .keyboardShortcut(.return, modifiers: .command)
            .disabled(draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                      || store.selected?.terminalHeld == true)
        }
        .padding(12)
    }
}

struct EventRow: View {
    let event: HarnessEvent

    var body: some View {
        switch event.type {
        case "assistant":
            text(label: Brand.defaultAgentLabel.uppercased(), body: string("text"))
        case "user":
            text(label: "YOU", body: string("text"))
        case "tool_use":
            ToolCallRow(name: string("name"), detail: string("command") ?? string("file_path"))
        case "result":
            if let t = string("text"), !t.isEmpty {
                text(label: "RESULT", body: t)
            }
        case "error", "runner.exited":
            Label(string("message") ?? "The session stopped.", systemImage: "exclamationmark.triangle")
                .foregroundStyle(.red)
        default:
            EmptyView()
        }
    }

    private func text(label: String, body: String?) -> some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(label).font(.caption2).foregroundStyle(.secondary)
            Text(body ?? "").textSelection(.enabled)
        }
    }

    /// The payload is deliberately free-form in the protocol, so it is read
    /// defensively rather than decoded into a fixed shape.
    private func string(_ key: String) -> String? {
        guard let any = event.payload?.value as? [String: Any] else { return nil }
        if let direct = any[key] as? String { return direct }
        if let input = any["input"] as? [String: Any], let nested = input[key] as? String { return nested }
        return nil
    }
}

struct ToolCallRow: View {
    let name: String?
    let detail: String?

    var body: some View {
        HStack(spacing: 8) {
            Text(name ?? "tool").font(.system(.caption, design: .monospaced)).bold()
            if let detail {
                Text(detail)
                    .font(.system(.caption, design: .monospaced))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
        }
        .padding(8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.quaternary.opacity(0.4), in: RoundedRectangle(cornerRadius: 6))
    }
}
