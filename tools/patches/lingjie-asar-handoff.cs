// LingJie wrapper: standalone host for dsh-purge's Windows asar handoff transaction.
// Compiled together with windows-asar-handoff.cs (same directory) by tools/integrate.mjs.
using System;
using System.IO;
using Purge;

public static class LingJieAsarHandoffProgram {
  public static int Main(string[] args) {
    try {
      string exe = "", asar = "", state = "", token = "", entry = "", entryHash = "", manifest = "", source = "", expires = "";
      int timeout = 1800, poll = 500;
      if (args.Length >= 9 && args[0] == "--archive") {
        token = args[1]; exe = args[2]; asar = args[3]; entry = args[4]; entryHash = args[5]; manifest = args[6]; source = args[7]; expires = args[8];
        state = asar + ".purge-handoff.json";
      } else {
        for (int i = 0; i + 1 < args.Length; i += 2) {
          string value = args[i + 1];
          switch (args[i]) {
            case "-ExePath": exe = value; break;
            case "-AsarPath": asar = value; break;
            case "-StatePath": state = value; break;
            case "-Token": token = value; break;
            case "-EntryPath": entry = value; break;
            case "-EntryHash": entryHash = value; break;
            case "-ManifestHash": manifest = value; break;
            case "-SourceHash": source = value; break;
            case "-Expires": expires = value; break;
            case "-TimeoutSeconds": int.TryParse(value, out timeout); break;
            case "-PollMilliseconds": int.TryParse(value, out poll); break;
          }
        }
      }
      if (String.IsNullOrEmpty(asar) || String.IsNullOrEmpty(state) || String.IsNullOrEmpty(token) || String.IsNullOrEmpty(exe)) {
        Console.Error.WriteLine("missing handoff arguments");
        return 2;
      }
      var worker = new ArchiveHandoff(exe, asar, state, token, entry, entryHash, manifest, source, expires);
      return worker.Run(timeout, poll);
    } catch (Exception error) {
      try {
        string log = Path.Combine(Path.GetTempPath(), "lingjie-asar-handoff-error.log");
        File.AppendAllText(log, DateTime.UtcNow.ToString("o") + " " + error + Environment.NewLine);
      } catch { }
      return 1;
    }
  }
}