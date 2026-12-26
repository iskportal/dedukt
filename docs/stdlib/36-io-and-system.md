# 36. System & Data Interchange Libraries (Layers 2 & 3)

```{dk-status} implemented
:profile: Core
:spec-status: System & Data Libraries (v0.9.6)
:impl-status: Implemented (Native C11/POSIX Runtime `runtime/c/dedukt_rt.h`)
```

## Layer 2: System Library
- **`dedukt.io` & `dedukt.fs`:** Whole-file and streaming I/O (`readFile`, `writeFile`, `appendFile`, `fileOpen`, `fileClose`, `fileReadLine`, `fileReadChunk`, `fileWriteStr`, `fileFlush`, `fileEof`, `fileSize`, `isDir`, `isFile`, `renameFile`, `removeDir`, `tempDir`) plus complete filesystem metadata (`copyFile`, `chmodFile`, `symlinkCreate`, `readLink`, `canonicalPath`, `fileMtimeMs`, `tempFile`).
- **`dedukt.sys`:** `args`, `envGet`, `envHas`, `envSet`, `envKeys`, `cwd`, `pid`, `uid`, `gid`, `hostname`, `platformOs`, `platformArch`, `cpuCount`, `memTotalBytes`, `monotonicNs`, `wallMs`, `sleepMs`, `exitProcess`.
- **`dedukt.process`:** First-class process control (`procSpawn`, `procWait`, `procPoll`, `procKill`) plus synchronous helpers (`execStatus`, `execStdout`, `execPipe`).
- **`dedukt.memory`:** `ptrAlloc`, `ptrRealloc`, `ptrFree`, `ptrCopy`, `ptrCompare`, `ptrSet`, `ptrAllocAligned`, `mmapAnon`, `munmapMem`, plus scoped arenas (`arenaNew`, `arenaAlloc*`, `arenaUsed`, `arenaReset`, `arenaFree`).
- **`dedukt.net`:** TCP (`tcpListen`, `tcpLocalPort`, `tcpAccept`, `tcpConnect`, `tcpSend`, `tcpRecv`, `tcpClose`, `tcpSetTimeoutMs`), UDP (`udpBind`, `udpSendTo`, `udpRecv`, `udpClose`), polling (`sockPollRead`), Unix domain IPC sockets (`unixListen`, `unixAccept`, `unixConnect`), `dnsResolve`, `httpGet`, and general `httpRequest(method, host, port, path, headers, body)`.
- **`dedukt.ffi`:** `dlOpen`, `dlSym`, `dlClose`, `dlError`, `ffiCallF64_1`, `ffiCallI64_1`, `ffiCallI64_2`, typed raw pointer access (`ptrRead*`/`ptrWrite*`), POSIX device/FD I/O (`fdOpen`, `fdClose`, `fdRead`, `fdWrite`, `fdSeek`, `fdIoctl`), and `-l`/`-L`/`-I`/`-Wl,` linker pass-through in `dkc build`.

## Layer 3: Data Interchange & Extended Library
- **`dedukt.codec`:** `base64Encode`, `base64Decode`, `hexEncode`, `hexDecode`, `urlEncode`, `urlDecode`.
- **`dedukt.json`:** `jsonHasKey`, `jsonGetStr`, `jsonGetInt`, `jsonGetBool`, `jsonEscape`, `jsonStringify`.
- **`dedukt.csv`:** RFC 4180 `csvParseLine`, `csvFormatLine`.
- **`dedukt.random`:** Cryptographic `/dev/urandom` entropy (`secureRandomBytes`, `secureRandomInt`) plus deterministic SplitMix64 (`rngNext`, `rngSplit`, `rngFloat64`).
- **`dedukt.gui`:** Runtime-loaded SDL2 window with automatic headless software framebuffer (`guiCreateWindow`, `guiDestroyWindow`, `guiIsOpen`, `guiPollEvent`, `guiClear`, `guiSetPixel`, `guiGetPixel`, `guiFillRect`, `guiDrawLine`, `guiDrawCircle`, `guiPresent`, `guiSavePpm`, `guiBackend`).
- **`dedukt.test`:** Native test runner and assertions (`testReset`, `testPassed`, `testFailed`, `assertTrue`, `assertEqInt`, `assertEqStr`, `assertEqBool`, `assertApprox`, `testSummary`).
- **`dedukt.tls`:** Runtime-loaded OpenSSL TLS/HTTPS client (`tlsAvailable`, `tlsConnect`, `tlsSend`, `tlsRecv`, `tlsClose`, `httpsGet`).
- **`dedukt.compress` & `dedukt.archive`:** IEEE 802.3 `crc32`, `rleCompress`/`rleDecompress`, runtime `libz` (`zlibAvailable`, `zlibCompress`, `zlibDecompress`), and POSIX USTAR TAR (`tarCreate`, `tarList`, `tarExtract`).
- **`dedukt.toml`, `dedukt.xml` & `dedukt.url`:** `tomlHasKey`/`tomlGetStr`/`tomlGetInt`/`tomlGetBool`, `xmlGetText`/`xmlGetAttr`/`xmlEscape`, `urlScheme`/`urlHost`/`urlPort`/`urlPath`/`urlQuery`.
- **`dedukt.gui` (Extended) & `dedukt.audio`:** `guiWidth`, `guiHeight`, `guiResize`, 5×7 bitmap text rendering (`guiDrawText`), 24-bit BMP export (`guiSaveBmp`), PPM image loading (`guiLoadPpm`), and 16-bit PCM audio synthesis + RIFF/WAVE export (`audioNew`, `audioSetSample`, `audioGetSample`, `audioGenSine`, `audioSaveWav`, `audioFree`).
