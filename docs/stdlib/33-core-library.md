# 33. Core Standard Library (Layer 1)

```{dk-status} implemented
:profile: Core
:spec-status: General-Purpose Core Library (v0.9.6)
:impl-status: Implemented (Native C11 Runtime `runtime/c/dedukt_rt.h`)
```

DeduKt's standard library is organized into three clean layers:
1. **Core Library:** `dedukt.string`, `dedukt.collections`, `dedukt.parse`, `dedukt.regex`, `dedukt.test`.
2. **System Library:** `dedukt.io`, `dedukt.fs`, `dedukt.sys`, `dedukt.process`, `dedukt.memory`, `dedukt.sync`, `dedukt.net`, `dedukt.ffi`.
3. **Data & Extended Library:** `dedukt.codec`, `dedukt.json`, `dedukt.csv`, `dedukt.random`, `dedukt.gui`.

## `dedukt.string` (`stdlib/dedukt/string.dk`)
- **Operations & UTF-8:** `strLen`, `strConcat`, `strSlice`, `strCharAt`, `strIndexOf`, `strLastIndexOf`, `strContains`, `strStartsWith`, `strEndsWith`, `strTrim`, `strReplace`, `strSplit`, `strJoin`, `strUpper`, `strLower`, `strRepeat`, `strPadLeft`, `strPadRight`, `strUtf8Len`, `strByteAt`.
- **Mutable StringBuilder:** `sbNew`, `sbAppend`, `sbAppendInt`, `sbLen`, `sbToStr`, `sbClear`, `sbFree`.

## `dedukt.collections` (`stdlib/dedukt/collections.dk`)
- **HashMap (`String -> String`, `String -> Int`):** `mapStrNew`, `mapStrSet`, `mapStrGet`, `mapStrHas`, `mapStrRemove`, `mapStrLen`, `mapStrKeys`, `mapStrFree`; `mapIntNew`, `mapIntSet`, `mapIntGet`, `mapIntHas`, `mapIntRemove`, `mapIntLen`, `mapIntKeys`, `mapIntFree`.
- **HashSet (`String`):** `setStrNew`, `setStrAdd`, `setStrHas`, `setStrRemove`, `setStrLen`, `setStrFree`.
- **Ring-Buffer Deque (Stack & Queue):** `dequeNew`, `dequePushBack`, `dequePushFront`, `dequePopBack`, `dequePopFront`, `dequeLen`, `dequeFree`.

## `dedukt.parse` & `dedukt.regex` (`stdlib/dedukt/parse.dk`, `stdlib/dedukt/regex.dk`)
- **Safe Parsing, Formatting & OS Errors:** `parseIntOk`, `parseFloatOk`, `parseBool`, `intToHex`, `intToBin`, `floatFmt`, `osLastErrno`, `osStrError`.
- **POSIX Extended Regular Expressions:** `regexMatch`, `regexFind`, `regexReplace`.
