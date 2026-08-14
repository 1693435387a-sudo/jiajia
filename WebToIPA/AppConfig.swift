import Foundation

enum AppConfig {
    private struct RuntimeConfig: Decodable {
        let websiteURL: String
        let allowedHosts: [String]?
        let externalSchemes: [String]?
    }

    private static let runtime: RuntimeConfig? = {
        guard
            let fileURL = Bundle.main.url(forResource: "app-config", withExtension: "json"),
            let data = try? Data(contentsOf: fileURL)
        else {
            return nil
        }
        return try? JSONDecoder().decode(RuntimeConfig.self, from: data)
    }()

    static let websiteURL: URL? = {
        guard
            let rawValue = runtime?.websiteURL,
            let url = URL(string: rawValue),
            url.scheme?.lowercased() == "https",
            url.host != nil
        else {
            return nil
        }
        return url
    }()

    private static let allowedHosts: Set<String> = Set(
        (runtime?.allowedHosts ?? []).map { $0.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() }
    )

    private static let builtInExternalSchemes: Set<String> = [
        "tel", "mailto", "sms", "facetime", "facetime-audio", "maps", "itms-apps"
    ]

    private static let configuredExternalSchemes: Set<String> = Set(
        (runtime?.externalSchemes ?? []).map { $0.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() }
    )

    static func isInternal(_ url: URL) -> Bool {
        guard
            url.scheme?.lowercased() == "https",
            let host = url.host?.lowercased(),
            let primaryHost = websiteURL?.host?.lowercased()
        else {
            return false
        }

        return host == primaryHost || host.hasSuffix(".\(primaryHost)") || allowedHosts.contains(host)
    }

    static func isExternalSchemeAllowed(_ url: URL) -> Bool {
        guard let scheme = url.scheme?.lowercased() else { return false }
        return builtInExternalSchemes.contains(scheme) || configuredExternalSchemes.contains(scheme)
    }
}
