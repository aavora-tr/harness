import Foundation

/// The daemon's address and token, written by the daemon at ~/.harness/daemon.json
/// with mode 0600. The token never appears in a URL that could be logged by a
/// proxy: it is sent on the WebSocket upgrade only.
public struct DaemonInfo: Codable, Sendable {
    public let port: Int
    public let token: String
    public let pid: Int?

    public static func read() throws -> DaemonInfo {
        let url = FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent(".harness/daemon.json")
        return try JSONDecoder().decode(DaemonInfo.self, from: Data(contentsOf: url))
    }
}

public enum RpcError: Error, LocalizedError {
    case notRunning
    case transport(String)
    case remote(code: Int, message: String)

    public var errorDescription: String? {
        switch self {
        case .notRunning: return "The Harness daemon is not running."
        case .transport(let m): return m
        case .remote(_, let m): return m
        }
    }
}

/// A JSON-RPC client over a loopback WebSocket. One connection, reconnected
/// with backoff; every request is matched to its reply by id.
public actor RpcClient {
    public typealias Notification = (method: String, params: Data)

    private var task: URLSessionWebSocketTask?
    private var nextID = 0
    private var pending: [Int: CheckedContinuation<Data, Error>] = [:]
    private var listeners: [UUID: @Sendable (Notification) -> Void] = [:]
    private var connectedHandlers: [UUID: @Sendable (Bool) -> Void] = [:]
    private var reconnectDelay: UInt64 = 250_000_000  // 250ms, doubling to 8s
    private var stopped = false

    public init() {}

    public func connect() async {
        stopped = false
        await openSocket()
    }

    public func stop() {
        stopped = true
        task?.cancel(with: .goingAway, reason: nil)
        task = nil
    }

    public func onNotification(_ handler: @escaping @Sendable (Notification) -> Void) -> UUID {
        let id = UUID()
        listeners[id] = handler
        return id
    }

    public func onConnectionChange(_ handler: @escaping @Sendable (Bool) -> Void) -> UUID {
        let id = UUID()
        connectedHandlers[id] = handler
        return id
    }

    public func removeListener(_ id: UUID) {
        listeners[id] = nil
        connectedHandlers[id] = nil
    }

    private func openSocket() async {
        guard !stopped else { return }
        let info: DaemonInfo
        do {
            info = try DaemonInfo.read()
        } catch {
            announce(connected: false)
            await retry()
            return
        }

        var request = URLRequest(url: URL(string: "ws://127.0.0.1:\(info.port)/ws")!)
        // On the upgrade only, so the token stays out of any URL that is logged.
        request.setValue("Bearer \(info.token)", forHTTPHeaderField: "Authorization")
        let socket = URLSession.shared.webSocketTask(with: request)
        socket.resume()
        task = socket
        reconnectDelay = 250_000_000
        announce(connected: true)
        await receiveLoop(socket)
    }

    private func retry() async {
        guard !stopped else { return }
        try? await Task.sleep(nanoseconds: reconnectDelay)
        reconnectDelay = min(reconnectDelay * 2, 8_000_000_000)
        await openSocket()
    }

    private func receiveLoop(_ socket: URLSessionWebSocketTask) async {
        while !stopped, task === socket {
            do {
                let message = try await socket.receive()
                let data: Data
                switch message {
                case .data(let d): data = d
                case .string(let s): data = Data(s.utf8)
                @unknown default: continue
                }
                handle(data)
            } catch {
                break
            }
        }
        if task === socket {
            task = nil
            announce(connected: false)
            failAllPending(RpcError.transport("the connection to the daemon dropped"))
            await retry()
        }
    }

    private struct Envelope: Decodable {
        let id: Int?
        let method: String?
        struct Err: Decodable { let code: Int; let message: String }
        let error: Err?
    }

    private func handle(_ data: Data) {
        guard let envelope = try? JSONDecoder().decode(Envelope.self, from: data) else { return }
        if let id = envelope.id, let continuation = pending.removeValue(forKey: id) {
            if let error = envelope.error {
                continuation.resume(throwing: RpcError.remote(code: error.code, message: error.message))
            } else {
                continuation.resume(returning: data)
            }
            return
        }
        if let method = envelope.method {
            for listener in listeners.values { listener((method: method, params: data)) }
        }
    }

    private func failAllPending(_ error: Error) {
        let waiting = pending
        pending = [:]
        for continuation in waiting.values { continuation.resume(throwing: error) }
    }

    private func announce(connected: Bool) {
        for handler in connectedHandlers.values { handler(connected) }
    }

    /// Calls a method and decodes `result` into `R`.
    public func call<P: Encodable, R: Decodable>(
        _ method: String, _ params: P, as: R.Type
    ) async throws -> R {
        guard let socket = task else { throw RpcError.notRunning }
        nextID += 1
        let id = nextID

        struct Request<T: Encodable>: Encodable {
            let jsonrpc = "2.0"
            let id: Int
            let method: String
            let params: T
        }
        let body = try JSONEncoder().encode(Request(id: id, method: method, params: params))
        let raw: Data = try await withCheckedThrowingContinuation { continuation in
            pending[id] = continuation
            socket.send(.data(body)) { [weak self] error in
                guard let error else { return }
                Task { await self?.fail(id: id, with: RpcError.transport(error.localizedDescription)) }
            }
        }

        struct Reply<T: Decodable>: Decodable { let result: T }
        return try JSONDecoder().decode(Reply<R>.self, from: raw).result
    }

    private func fail(id: Int, with error: Error) {
        pending.removeValue(forKey: id)?.resume(throwing: error)
    }
}

/// Params for methods that take none.
public struct NoParams: Encodable, Sendable {
    public init() {}
}
