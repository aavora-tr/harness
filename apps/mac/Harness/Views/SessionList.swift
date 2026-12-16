import SwiftUI

struct SessionList: View {
    @EnvironmentObject private var store: AppStore

    var body: some View {
        List(selection: Binding(
            get: { store.selectedID },
            set: { if let id = $0 { Task { await store.select(id) } } })
        ) {
            if !store.needsAction.isEmpty {
                Section("Needs action \(store.needsAction.count)") {
                    ForEach(store.needsAction, id: \.id) { SessionRow(session: $0) }
                }
            }
            if !store.inProgress.isEmpty {
                Section("In progress") {
                    ForEach(store.inProgress, id: \.id) { SessionRow(session: $0) }
                }
            }
            if store.showArchived, !store.archived.isEmpty {
                Section("Archive") {
                    ForEach(store.archived, id: \.id) { SessionRow(session: $0) }
                }
            }
        }
        .listStyle(.sidebar)
        .toolbar {
            ToolbarItem {
                Toggle("Archive", isOn: $store.showArchived)
                    .toggleStyle(.button)
            }
        }
        .navigationTitle(Brand.productName)
    }
}

struct SessionRow: View {
    let session: Session

    var body: some View {
        HStack(alignment: .top, spacing: 8) {
            Circle()
                .fill(colour)
                .frame(width: 8, height: 8)
                .padding(.top, 5)
                .help(label)
            VStack(alignment: .leading, spacing: 2) {
                Text(session.title ?? "Untitled session")
                    .lineLimit(1)
                HStack(spacing: 6) {
                    Text((session.projectPath as NSString).lastPathComponent)
                    if let agent = session.agent { Chip(text: agent) }
                    if session.kind != .interactive {
                        Chip(text: session.kind.rawValue.replacingOccurrences(of: "oncall-", with: ""))
                    }
                    if session.demo == true { Chip(text: "demo") }
                }
                .font(.caption)
                .foregroundStyle(.secondary)
            }
        }
        .tag(session.id)
    }

    private var label: String {
        switch session.state {
        case .needsApproval: return "Waiting for your decision"
        case .needsAnswer: return "Waiting for your answer"
        case .errored: return "Stopped with an error"
        case .readyForReview: return "Ready for review"
        case .running: return "Running"
        case .starting: return "Starting"
        case .archived: return "Archived"
        }
    }

    private var colour: Color {
        switch session.state {
        case .needsApproval: return .orange
        case .needsAnswer: return .purple
        case .errored: return .red
        case .readyForReview: return .green
        case .running: return .blue
        case .starting: return .gray
        case .archived: return .secondary
        }
    }
}

struct Chip: View {
    let text: String
    var body: some View {
        Text(text)
            .font(.caption2)
            .padding(.horizontal, 5)
            .padding(.vertical, 1)
            .background(.quaternary, in: RoundedRectangle(cornerRadius: 4))
    }
}
