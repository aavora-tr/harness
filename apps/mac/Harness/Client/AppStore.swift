import Foundation
import SwiftUI

/// Everything the window renders. The daemon owns the truth; this mirrors it
/// and is replaced wholesale whenever the daemon says something changed.
@MainActor
public final class AppStore: ObservableObject {
    @Published public var connected = false
    @Published public var sessions: [Session] = []
    @Published public var selectedID: String?
    @Published public var events: [HarnessEvent] = []
    @Published public var approvals: [Approval] = []
    @Published public var status: DaemonStatusResult?
    @Published public var errorText: String?
    @Published public var showArchived = false

    public let rpc = RpcClient()
    private var tokens: [UUID] = []

    public init() {}

    public func start() async {
        let notifications = await rpc.onNotification { [weak self] note in
            Task { @MainActor in self?.apply(note) }
        }
        let connection = await rpc.onConnectionChange { [weak self] up in
            Task { @MainActor in
                self?.connected = up
                if up { await self?.refreshAll() }
            }
        }
        tokens = [notifications, connection]
        await rpc.connect()
    }

    // MARK: - grouping

    /// Sessions that want a person, most urgent first. The daemon decides the
    /// order; the client does not invent its own idea of urgency.
    public var needsAction: [Session] { sessions.filter { $0.group == .needsAction } }
    public var inProgress: [Session] { sessions.filter { $0.group == .inProgress } }
    public var archived: [Session] { sessions.filter { $0.group == .archived } }

    public var selected: Session? {
        guard let id = selectedID else { return nil }
        return sessions.first { $0.id == id }
    }

    public var pendingApproval: Approval? {
        approvals.first { $0.decision == nil }
    }

    // MARK: - loading

    public func refreshAll() async {
        await refreshSessions()
        await refreshStatus()
        if let id = selectedID { await loadHistory(id) }
    }

    public func refreshSessions() async {
        struct Params: Encodable { let includeArchived: Bool }
        await guarded {
            let r = try await self.rpc.call(
                "session.list", Params(includeArchived: true), as: SessionListResult.self)
            self.sessions = r.sessions
            if self.selectedID == nil { self.selectedID = r.sessions.first?.id }
        }
    }

    public func refreshStatus() async {
        await guarded {
            self.status = try await self.rpc.call("daemon.status", NoParams(), as: DaemonStatusResult.self)
        }
    }

    public func select(_ id: String) async {
        selectedID = id
        events = []
        approvals = []
        await loadHistory(id)
    }

    public func loadHistory(_ id: String) async {
        struct Params: Encodable { let id: String; let limit: Int }
        await guarded {
            let r = try await self.rpc.call(
                "session.history", Params(id: id, limit: 200), as: SessionHistoryResult.self)
            self.events = r.events
            self.approvals = r.approvals
        }
    }

    // MARK: - actions

    public func send(_ text: String) async {
        guard let id = selectedID, !text.isEmpty else { return }
        struct Params: Encodable { let id: String; let text: String }
        await guarded {
            _ = try await self.rpc.call("session.send", Params(id: id, text: text), as: EmptyResult.self)
        }
    }

    public func decide(_ approval: Approval, _ decision: String) async {
        struct Params: Encodable { let id: Int; let decision: String }
        await guarded {
            _ = try await self.rpc.call(
                "approval.decide", Params(id: approval.id, decision: decision), as: EmptyResult.self)
        }
    }

    public func interrupt() async {
        guard let id = selectedID else { return }
        struct Params: Encodable { let id: String }
        await guarded {
            _ = try await self.rpc.call("session.interrupt", Params(id: id), as: EmptyResult.self)
        }
    }

    public func openInTerminal() async {
        guard let id = selectedID else { return }
        struct Params: Encodable { let id: String }
        await guarded {
            _ = try await self.rpc.call("session.openTerminal", Params(id: id), as: EmptyResult.self)
        }
    }

    // MARK: - notifications from the daemon

    private struct Note<T: Decodable>: Decodable { let params: T }
    private struct SessionNote: Decodable { let session: Session }
    private struct EventNote: Decodable { let event: HarnessEvent }
    private struct ApprovalNote: Decodable { let approval: Approval }
    private struct BadgeNote: Decodable { let needsAction: Int }

    private func apply(_ note: RpcClient.Notification) {
        let decoder = JSONDecoder()
        switch note.method {
        case "session.updated":
            guard let n = try? decoder.decode(Note<SessionNote>.self, from: note.params) else { return }
            upsert(n.params.session)
        case "session.event":
            guard let n = try? decoder.decode(Note<EventNote>.self, from: note.params) else { return }
            if n.params.event.sessionID == selectedID { events.append(n.params.event) }
        case "approval.requested", "approval.resolved":
            guard let n = try? decoder.decode(Note<ApprovalNote>.self, from: note.params) else { return }
            if n.params.approval.sessionID == selectedID { upsert(n.params.approval) }
        case "badge":
            guard let n = try? decoder.decode(Note<BadgeNote>.self, from: note.params) else { return }
            NSApplication.shared.dockTile.badgeLabel = n.params.needsAction > 0
                ? String(n.params.needsAction) : nil
        default:
            Task { await refreshSessions() }
        }
    }

    private func upsert(_ session: Session) {
        if let i = sessions.firstIndex(where: { $0.id == session.id }) {
            sessions[i] = session
        } else {
            sessions.insert(session, at: 0)
        }
    }

    private func upsert(_ approval: Approval) {
        if let i = approvals.firstIndex(where: { $0.id == approval.id }) {
            approvals[i] = approval
        } else {
            approvals.append(approval)
        }
    }

    private func guarded(_ body: @escaping () async throws -> Void) async {
        do {
            try await body()
            errorText = nil
        } catch {
            errorText = error.localizedDescription
        }
    }
}

/// Methods that answer with nothing in particular.
public struct EmptyResult: Decodable { public init(from decoder: Decoder) throws {} }
