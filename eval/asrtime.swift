// 離線語音辨識（macOS 內建 SpeechTranscriber）：asr <locale> <檔...> → 每行「檔名<TAB>辨識文字」。只用已經在這台 Mac 上的語言資源，不下載。
import Foundation
import Speech
import AVFoundation
@main struct Main {
  static func main() async {
    var a = Array(CommandLine.arguments.dropFirst()); FileHandle.standardError.write("available \(SpeechTranscriber.isAvailable)\n".data(using: .utf8)!); let loc = Locale(identifier: a.removeFirst())
    guard let sup = await SpeechTranscriber.supportedLocale(equivalentTo: loc) else { print("UNSUPPORTED \(loc.identifier)"); return }
    let ins = await SpeechTranscriber.installedLocales.map { $0.identifier }
    FileHandle.standardError.write("locale \(sup.identifier) installed \(ins)\n".data(using: .utf8)!)
    let probe = SpeechTranscriber(locale: sup, preset: .transcription)
    let st = await AssetInventory.status(forModules: [probe]); FileHandle.standardError.write("status \(st)\n".data(using: .utf8)!)
    if st != .installed {
      if let q = try? await AssetInventory.assetInstallationRequest(supporting: [probe]) { do { try await q.downloadAndInstall() } catch { FileHandle.standardError.write("install \(error)\n".data(using: .utf8)!) } }
      do { _ = try await AssetInventory.reserve(locale: sup) } catch { FileHandle.standardError.write("reserve \(error)\n".data(using: .utf8)!) }
      let s2 = await AssetInventory.status(forModules: [probe]); FileHandle.standardError.write("after reserve \(s2)\n".data(using: .utf8)!)
    }
    for p in a {
      do {
        let t = SpeechTranscriber(locale: sup, transcriptionOptions: [], reportingOptions: [], attributeOptions: [.audioTimeRange]); let an = SpeechAnalyzer(modules: [t])
        let f = try AVAudioFile(forReading: URL(fileURLWithPath: p))
        async let txt: String = { var s = ""; for try await r in t.results { for u in r.text.runs { let w = String(r.text[u.range].characters); if let q = u.audioTimeRange { s += String(format: "%@@%.2f-%.2f ", w, q.start.seconds, q.end.seconds) } else { s += w + "@? " } } }; return s }()
        if let last = try await an.analyzeSequence(from: f) { try await an.finalizeAndFinish(through: last) } else { await an.cancelAndFinishNow() }
        print("\(URL(fileURLWithPath: p).lastPathComponent)\t\(try await txt)")
      } catch { print("\(p)\tERR \(error)") }
    }
  }
}
