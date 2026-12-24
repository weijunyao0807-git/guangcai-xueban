import Foundation
import Security

final class PrivateStore {
    private let folder: URL
    private let file: URL
    private let limit = 2_097_152
    init() throws {
        var directory = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("Academic", isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        var metadata = URLResourceValues(); metadata.isExcludedFromBackup = true
        try directory.setResourceValues(metadata)
        folder = directory
        file = folder.appendingPathComponent("academic.v2.json")
    }
    private func checked(_ data: Data) throws -> String {
        guard data.count <= limit, let str = String(data: data, encoding: .utf8),
              let object = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              ["grades","plans","courses"].allSatisfy({ object[$0] is [Any] }) else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return str
    }
    func read() throws -> String {
        if !FileManager.default.fileExists(atPath: file.path) { return "empty" }
        return "data:" + (try checked(Data(contentsOf: file)))
    }
    func save(_ text: String) throws {
        let data = Data(text.utf8)
        _ = try checked(data)
        try data.write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        guard try Data(contentsOf: file) == data else { throw CocoaError(.fileWriteUnknown) }
    }
    func wipe() throws {
        if FileManager.default.fileExists(atPath: file.path) { try FileManager.default.removeItem(at: file) }
    }
}

struct SchoolCredential: Codable {
    let account: String
    let password: String
    var valid: Bool { !account.isEmpty && account.count <= 128 && !password.isEmpty && password.count <= 256 && !account.contains("\n") }
}
enum CredentialStore {
    private static let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: "school.local.keban.ios.login", kSecAttrAccount as String: "webvpn"]
    static func get() -> SchoolCredential? {
        var q = query; q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data, let value = try? JSONDecoder().decode(SchoolCredential.self, from: data),
              value.valid else { return nil }
        return value
    }
    static func set(_ credential: SchoolCredential) throws {
        guard credential.valid else { throw CocoaError(.fileWriteUnknown) }
        let data = try JSONEncoder().encode(credential)
        let attrs: [String: Any] = [kSecValueData as String: data, kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let status = SecItemUpdate(query as CFDictionary, attrs as CFDictionary)
        if status == errSecSuccess { return }
        guard status == errSecItemNotFound else { throw CocoaError(.fileWriteUnknown) }
        var add = query; for (k,v) in attrs { add[k] = v }
        guard SecItemAdd(add as CFDictionary, nil) == errSecSuccess else { throw CocoaError(.fileWriteUnknown) }
    }
    static func clear() throws {
        let result = SecItemDelete(query as CFDictionary)
        guard result == errSecSuccess || result == errSecItemNotFound else { throw CocoaError(.fileWriteUnknown) }
    }
}
