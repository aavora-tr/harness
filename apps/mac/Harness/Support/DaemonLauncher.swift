import Foundation

/// Starts the bundled daemon if one is not already listening. The daemon owns
/// all state, so the app is free to come and go; what it must not do is start
/// a second one, which is why an existing daemon.json is probed first.
public enum DaemonLauncher {
    public static func ensureRunning() {
        if isAlive() { return }
        guard let node = Bundle.main.url(forResource: "node", withExtension: nil,
                                         subdirectory: "Daemon/bin"),
              let entry = Bundle.main.url(forResource: "main", withExtension: "js",
                                          subdirectory: "Daemon/dist")
        else { return }

        let process = Process()
        process.executableURL = node
        process.arguments = [entry.path]
        process.environment = ProcessInfo.processInfo.environment
        try? process.run()
    }

    /// A daemon.json on disk does not prove a daemon is up: the process may
    /// have died without clearing it, so the port is probed.
    private static func isAlive() -> Bool {
        guard let info = try? DaemonInfo.read() else { return false }
        if let pid = info.pid, kill(pid_t(pid), 0) != 0 { return false }
        return true
    }
}
