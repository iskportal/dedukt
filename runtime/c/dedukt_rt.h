#ifndef DEDUKT_RT_H
#define DEDUKT_RT_H

#define _DEFAULT_SOURCE
#define _POSIX_C_SOURCE 200809L

#include <ctype.h>
#include <dirent.h>
#include <errno.h>
#include <inttypes.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <pthread.h>
#include <stdatomic.h>
#include <unistd.h>
#include <sys/wait.h>
#include <dlfcn.h>
#include <fcntl.h>
#include <sys/ioctl.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <netdb.h>
#include <regex.h>
#include <signal.h>
#include <poll.h>
#include <sys/mman.h>
#ifndef MAP_ANONYMOUS
#define MAP_ANONYMOUS MAP_ANON
#endif
#include <sys/un.h>
#include <sys/time.h>
#include <limits.h>
#if defined(__AVX2__)
#include <immintrin.h>
#elif defined(__ARM_NEON)
#include <arm_neon.h>
#endif

#ifdef _OPENMP
#include <omp.h>
#endif

#if defined(_WIN32)
#define DEDUKT_EXPORT __declspec(dllexport)
#else
#define DEDUKT_EXPORT __attribute__((visibility("default")))
#endif

/* ============================================================================
 * Core String, List & Closure Runtime Types (C11, Self-Hosting Foundation)
 * ============================================================================ */

typedef struct {
  int64_t used;
  int64_t cap;
  char data[];
} dk_str_hdr_t;

typedef struct {
  char* data;
  int64_t len;
  dk_str_hdr_t* hdr;
} dk_str_t;

typedef struct {
  int64_t used;
  int64_t cap;
  int64_t elems[];
} dk_list_i64_hdr_t;

typedef struct {
  int64_t* data;
  int64_t len;
  dk_list_i64_hdr_t* hdr;
} dk_list_i64_t;

typedef struct {
  int64_t used;
  int64_t cap;
  double elems[];
} dk_list_f64_hdr_t;

typedef struct {
  double* data;
  int64_t len;
  dk_list_f64_hdr_t* hdr;
} dk_list_f64_t;

typedef struct {
  int64_t used;
  int64_t cap;
  dk_str_t elems[];
} dk_list_str_hdr_t;

typedef struct {
  dk_str_t* data;
  int64_t len;
  dk_list_str_hdr_t* hdr;
} dk_list_str_t;


typedef struct {
  int64_t used;
  int64_t cap;
  float elems[];
} dk_list_f32_hdr_t;

typedef struct {
  float* data;
  int64_t len;
  dk_list_f32_hdr_t* hdr;
} dk_list_f32_t;

typedef struct {
  int64_t used;
  int64_t cap;
  uint8_t elems[];
} dk_list_u8_hdr_t;

typedef struct {
  uint8_t* data;
  int64_t len;
  dk_list_u8_hdr_t* hdr;
} dk_list_u8_t;

/* Scoped Bump-Pointer Arena Allocator (O(1) reset, zero per-step leaks) */
typedef struct dk_arena_chunk {
  struct dk_arena_chunk* next;
  size_t cap;
  size_t used;
  uint8_t data[];
} dk_arena_chunk_t;

typedef struct {
  dk_arena_chunk_t* head;
  dk_arena_chunk_t* cur;
} dk_arena_t;

typedef struct {
  void* fn;
  void* env;
} dk_closure_t;

/* Global CLI argument storage populated by main(argc, argv) */
static int dk_global_argc = 0;
static char** dk_global_argv = NULL;

static inline void dk_set_args(int argc, char** argv) {
  dk_global_argc = argc;
  dk_global_argv = argv;
}

static inline dk_str_t dk_str_from_cstr(const char* s) {
  if (!s) s = "";
  size_t n = strlen(s);
  char* buf = (char*)malloc(n + 1);
  if (buf) memcpy(buf, s, n + 1);
  dk_str_t out = { buf, (int64_t)n };
  return out;
}

static inline dk_str_t dk_str_from_len(const char* s, int64_t len) {
  if (len < 0) len = 0;
  char* buf = (char*)malloc((size_t)len + 1);
  if (buf) {
    if (s && len > 0) memcpy(buf, s, (size_t)len);
    buf[len] = '\0';
  }
  dk_str_t out = { buf, len };
  return out;
}

static inline dk_str_t dk_str_concat(dk_str_t a, dk_str_t b) {
  if (b.len <= 0) return a;
  int64_t total = a.len + b.len;
  if (a.hdr && a.hdr->used == a.len && total < a.hdr->cap) {
    memcpy(a.hdr->data + a.len, b.data, (size_t)b.len);
    a.hdr->data[total] = '\0';
    a.hdr->used = total;
    dk_str_t out = { a.hdr->data, total, a.hdr };
    return out;
  }
  int64_t cap = total + 1 < 64 ? 64 : (total + 1) * 2;
  dk_str_hdr_t* h = (dk_str_hdr_t*)malloc(sizeof(dk_str_hdr_t) + (size_t)cap);
  h->used = total;
  h->cap = cap;
  if (a.len > 0) memcpy(h->data, a.data, (size_t)a.len);
  if (b.len > 0) memcpy(h->data + a.len, b.data, (size_t)b.len);
  h->data[total] = '\0';
  dk_str_t out = { h->data, total, h };
  return out;
}


static inline char* dk_cstr_dup(dk_str_t s) {
  int64_t n = s.len > 0 ? s.len : 0;
  char* buf = (char*)malloc((size_t)n + 1);
  if (buf) {
    if (s.data && n > 0) memcpy(buf, s.data, (size_t)n);
    buf[n] = '\0';
  }
  return buf;
}

static inline bool dk_str_eq(dk_str_t a, dk_str_t b) {
  return a.len == b.len && (a.len == 0 || memcmp(a.data, b.data, (size_t)a.len) == 0);
}

static inline int64_t dk_str_len(dk_str_t s) { return s.len; }

static inline dk_str_t dk_str_slice(dk_str_t s, int64_t start, int64_t end) {
  if (start < 0) start = s.len + start;
  if (end < 0) end = s.len + end;
  if (start < 0) start = 0;
  if (end > s.len) end = s.len;
  if (end < start) return dk_str_from_cstr("");
  return dk_str_from_len(s.data + start, end - start);
}

static inline dk_str_t dk_str_char_at(dk_str_t s, int64_t idx) {
  if (idx < 0 || idx >= s.len) return dk_str_from_cstr("");
  return dk_str_from_len(s.data + idx, 1);
}

static inline int64_t dk_str_index_of(dk_str_t s, dk_str_t sub) {
  if (sub.len == 0) return 0;
  const char* found = strstr(s.data, sub.data);
  return found ? (int64_t)(found - s.data) : -1;
}

static inline bool dk_str_starts_with(dk_str_t s, dk_str_t pre) {
  if (pre.len > s.len) return false;
  return memcmp(s.data, pre.data, (size_t)pre.len) == 0;
}

static inline bool dk_str_ends_with(dk_str_t s, dk_str_t suf) {
  if (suf.len > s.len) return false;
  return memcmp(s.data + (s.len - suf.len), suf.data, (size_t)suf.len) == 0;
}

static inline dk_str_t dk_str_trim(dk_str_t s) {
  int64_t start = 0;
  while (start < s.len && isspace((unsigned char)s.data[start])) start++;
  int64_t end = s.len;
  while (end > start && isspace((unsigned char)s.data[end - 1])) end--;
  return dk_str_from_len(s.data + start, end - start);
}

static inline dk_str_t dk_str_replace(dk_str_t s, dk_str_t from, dk_str_t to) {
  if (from.len == 0) return dk_str_from_len(s.data, s.len);
  size_t cap = (size_t)s.len + 64;
  char* out = (char*)malloc(cap);
  size_t out_len = 0;
  int64_t i = 0;
  while (i < s.len) {
    if (i + from.len <= s.len && memcmp(s.data + i, from.data, (size_t)from.len) == 0) {
      while (out_len + (size_t)to.len + 1 > cap) {
        cap *= 2;
        out = (char*)realloc(out, cap);
      }
      if (to.len > 0) memcpy(out + out_len, to.data, (size_t)to.len);
      out_len += (size_t)to.len;
      i += from.len;
    } else {
      if (out_len + 2 > cap) {
        cap *= 2;
        out = (char*)realloc(out, cap);
      }
      out[out_len++] = s.data[i++];
    }
  }
  out[out_len] = '\0';
  dk_str_t res = { out, (int64_t)out_len };
  return res;
}

static inline dk_str_t dk_int_to_str(int64_t v) {
  char buf[32];
  snprintf(buf, sizeof(buf), "%" PRId64, v);
  return dk_str_from_cstr(buf);
}

static inline int64_t dk_str_to_int(dk_str_t s) {
  return (int64_t)strtoll(s.data, NULL, 10);
}

static inline dk_str_t dk_float_to_str(double v) {
  char buf[64];
  snprintf(buf, sizeof(buf), "%.16g", v);
  return dk_str_from_cstr(buf);
}

/* ============================================================================
 * Persistent Value-Semantic Lists (Int64, Float64, String)
 * ============================================================================ */

static inline dk_list_i64_t dk_list_i64_empty(void) {
  dk_list_i64_t out = { NULL, 0 };
  return out;
}

static inline int64_t dk_list_i64_len(dk_list_i64_t xs) { return xs.len; }

static inline int64_t dk_list_i64_get(dk_list_i64_t xs, int64_t idx) {
  if (idx < 0 || idx >= xs.len) return 0;
  return xs.data[idx];
}

static inline dk_list_i64_t dk_list_i64_push(dk_list_i64_t xs, int64_t v) {
  if (xs.hdr && xs.hdr->used == xs.len && xs.len < xs.hdr->cap) {
    xs.hdr->elems[xs.len] = v;
    xs.hdr->used = xs.len + 1;
    dk_list_i64_t out = { xs.hdr->elems, xs.len + 1, xs.hdr };
    return out;
  }
  int64_t n = xs.len + 1;
  int64_t cap = n < 16 ? 16 : n * 2;
  dk_list_i64_hdr_t* h = (dk_list_i64_hdr_t*)malloc(sizeof(dk_list_i64_hdr_t) + (size_t)cap * sizeof(int64_t));
  h->used = n;
  h->cap = cap;
  if (xs.len > 0) memcpy(h->elems, xs.data, (size_t)xs.len * sizeof(int64_t));
  h->elems[xs.len] = v;
  dk_list_i64_t out = { h->elems, n, h };
  return out;
}

static inline dk_list_i64_t dk_list_i64_concat(dk_list_i64_t a, dk_list_i64_t b) {
  int64_t n = a.len + b.len;
  int64_t* buf = n > 0 ? (int64_t*)malloc((size_t)n * sizeof(int64_t)) : NULL;
  if (a.len > 0) memcpy(buf, a.data, (size_t)a.len * sizeof(int64_t));
  if (b.len > 0) memcpy(buf + a.len, b.data, (size_t)b.len * sizeof(int64_t));
  dk_list_i64_t out = { buf, n };
  return out;
}

static inline dk_list_f64_t dk_list_f64_empty(void) {
  dk_list_f64_t out = { NULL, 0 };
  return out;
}

static inline int64_t dk_list_f64_len(dk_list_f64_t xs) { return xs.len; }

static inline double dk_list_f64_get(dk_list_f64_t xs, int64_t idx) {
  if (idx < 0 || idx >= xs.len) return 0.0;
  return xs.data[idx];
}

static inline dk_list_f64_t dk_list_f64_push(dk_list_f64_t xs, double v) {
  if (xs.hdr && xs.hdr->used == xs.len && xs.len < xs.hdr->cap) {
    xs.hdr->elems[xs.len] = v;
    xs.hdr->used = xs.len + 1;
    dk_list_f64_t out = { xs.hdr->elems, xs.len + 1, xs.hdr };
    return out;
  }
  int64_t n = xs.len + 1;
  int64_t cap = n < 16 ? 16 : n * 2;
  dk_list_f64_hdr_t* h = (dk_list_f64_hdr_t*)malloc(sizeof(dk_list_f64_hdr_t) + (size_t)cap * sizeof(double));
  h->used = n;
  h->cap = cap;
  if (xs.len > 0) memcpy(h->elems, xs.data, (size_t)xs.len * sizeof(double));
  h->elems[xs.len] = v;
  dk_list_f64_t out = { h->elems, n, h };
  return out;
}

static inline dk_list_f64_t dk_list_f64_concat(dk_list_f64_t a, dk_list_f64_t b) {
  int64_t n = a.len + b.len;
  double* buf = n > 0 ? (double*)malloc((size_t)n * sizeof(double)) : NULL;
  if (a.len > 0) memcpy(buf, a.data, (size_t)a.len * sizeof(double));
  if (b.len > 0) memcpy(buf + a.len, b.data, (size_t)b.len * sizeof(double));
  dk_list_f64_t out = { buf, n };
  return out;
}

static inline dk_list_str_t dk_list_str_empty(void) {
  dk_list_str_t out = { NULL, 0 };
  return out;
}

static inline int64_t dk_list_str_len(dk_list_str_t xs) { return xs.len; }

static inline dk_str_t dk_list_str_get(dk_list_str_t xs, int64_t idx) {
  if (idx < 0 || idx >= xs.len) return dk_str_from_cstr("");
  return xs.data[idx];
}

static inline dk_list_str_t dk_list_str_push(dk_list_str_t xs, dk_str_t v) {
  if (xs.hdr && xs.hdr->used == xs.len && xs.len < xs.hdr->cap) {
    xs.hdr->elems[xs.len] = v;
    xs.hdr->used = xs.len + 1;
    dk_list_str_t out = { xs.hdr->elems, xs.len + 1, xs.hdr };
    return out;
  }
  int64_t n = xs.len + 1;
  int64_t cap = n < 16 ? 16 : n * 2;
  dk_list_str_hdr_t* h = (dk_list_str_hdr_t*)malloc(sizeof(dk_list_str_hdr_t) + (size_t)cap * sizeof(dk_str_t));
  h->used = n;
  h->cap = cap;
  if (xs.len > 0) memcpy(h->elems, xs.data, (size_t)xs.len * sizeof(dk_str_t));
  h->elems[xs.len] = v;
  dk_list_str_t out = { h->elems, n, h };
  return out;
}

static inline dk_list_str_t dk_list_str_concat(dk_list_str_t a, dk_list_str_t b) {
  int64_t n = a.len + b.len;
  dk_str_t* buf = n > 0 ? (dk_str_t*)malloc((size_t)n * sizeof(dk_str_t)) : NULL;
  if (a.len > 0) memcpy(buf, a.data, (size_t)a.len * sizeof(dk_str_t));
  if (b.len > 0) memcpy(buf + a.len, b.data, (size_t)b.len * sizeof(dk_str_t));
  dk_list_str_t out = { buf, n };
  return out;
}


/* === Phase 1 Computational Runtime: Mutable Buffers, Casts & IEEE-754 Intrinsics === */
static inline dk_list_i64_t dk_list_i64_zeros(int64_t n) {
  if (n <= 0) return dk_list_i64_empty();
  dk_list_i64_hdr_t* h = (dk_list_i64_hdr_t*)calloc(1, sizeof(dk_list_i64_hdr_t) + (size_t)n * sizeof(int64_t));
  h->used = n;
  h->cap = n;
  dk_list_i64_t out = { h->elems, n, h };
  return out;
}

static inline void dk_list_i64_set(dk_list_i64_t xs, int64_t idx, int64_t v) {
  if (idx >= 0 && idx < xs.len && xs.data) xs.data[idx] = v;
}

static inline void dk_list_i64_free(dk_list_i64_t xs) {
  if (xs.hdr) free(xs.hdr);
  else if (xs.data) free(xs.data);
}

static inline dk_list_f64_t dk_list_f64_zeros(int64_t n) {
  if (n <= 0) return dk_list_f64_empty();
  dk_list_f64_hdr_t* h = (dk_list_f64_hdr_t*)calloc(1, sizeof(dk_list_f64_hdr_t) + (size_t)n * sizeof(double));
  h->used = n;
  h->cap = n;
  dk_list_f64_t out = { h->elems, n, h };
  return out;
}

static inline void dk_list_f64_set(dk_list_f64_t xs, int64_t idx, double v) {
  if (idx >= 0 && idx < xs.len && xs.data) xs.data[idx] = v;
}

static inline void dk_list_f64_free(dk_list_f64_t xs) {
  if (xs.hdr) free(xs.hdr);
  else if (xs.data) free(xs.data);
}

static inline void dk_list_str_set(dk_list_str_t xs, int64_t idx, dk_str_t v) {
  if (idx >= 0 && idx < xs.len && xs.data) xs.data[idx] = v;
}

static inline void dk_list_str_free(dk_list_str_t xs) {
  if (xs.hdr) free(xs.hdr);
  else if (xs.data) free(xs.data);
}

static inline double dk_int_to_f64(int64_t v) { return (double)v; }
static inline int64_t dk_f64_to_int(double v) { return (int64_t)v; }
static inline double dk_str_to_f64(dk_str_t s) { return s.data ? strtod(s.data, NULL) : 0.0; }

static inline int64_t dk_f64_bits_to_i64(double v) {
  int64_t bits = 0;
  memcpy(&bits, &v, sizeof(bits));
  return bits;
}

static inline double dk_i64_bits_to_f64(int64_t bits) {
  double v = 0.0;
  memcpy(&v, &bits, sizeof(v));
  return v;
}

static inline double dk_math_sqrt(double x) { return sqrt(x); }
static inline double dk_math_fma(double a, double b, double c) { return fma(a, b, c); }
static inline double dk_math_abs(double x) { return fabs(x); }
static inline double dk_math_sin(double x) { return sin(x); }
static inline double dk_math_cos(double x) { return cos(x); }
static inline double dk_math_tan(double x) { return tan(x); }
static inline double dk_math_exp(double x) { return exp(x); }
static inline double dk_math_log(double x) { return log(x); }
static inline double dk_math_pow(double x, double y) { return pow(x, y); }
static inline double dk_math_floor(double x) { return floor(x); }
static inline double dk_math_ceil(double x) { return ceil(x); }
static inline double dk_math_atan2(double y, double x) { return atan2(y, x); }


/* === Phase 2: Fixed-Width Buffers (Float32, UInt8), Casts, Print & Scoped Arena === */
static inline dk_list_f32_t dk_list_f32_empty(void) {
  dk_list_f32_t out = { NULL, 0, NULL };
  return out;
}
static inline int64_t dk_list_f32_len(dk_list_f32_t xs) { return xs.len; }
static inline float dk_list_f32_get(dk_list_f32_t xs, int64_t idx) {
  if (idx < 0 || idx >= xs.len || !xs.data) return 0.0f;
  return xs.data[idx];
}
static inline void dk_list_f32_set(dk_list_f32_t xs, int64_t idx, float v) {
  if (idx >= 0 && idx < xs.len && xs.data) xs.data[idx] = v;
}
static inline dk_list_f32_t dk_list_f32_zeros(int64_t n) {
  if (n <= 0) return dk_list_f32_empty();
  dk_list_f32_hdr_t* h = (dk_list_f32_hdr_t*)calloc(1, sizeof(dk_list_f32_hdr_t) + (size_t)n * sizeof(float));
  h->used = n;
  h->cap = n;
  dk_list_f32_t out = { h->elems, n, h };
  return out;
}
static inline dk_list_f32_t dk_list_f32_push(dk_list_f32_t xs, float v) {
  if (xs.hdr && xs.hdr->used == xs.len && xs.len < xs.hdr->cap) {
    xs.hdr->elems[xs.len] = v;
    xs.hdr->used = xs.len + 1;
    dk_list_f32_t out = { xs.hdr->elems, xs.len + 1, xs.hdr };
    return out;
  }
  int64_t n = xs.len + 1;
  int64_t cap = n < 16 ? 16 : n * 2;
  dk_list_f32_hdr_t* h = (dk_list_f32_hdr_t*)malloc(sizeof(dk_list_f32_hdr_t) + (size_t)cap * sizeof(float));
  h->used = n;
  h->cap = cap;
  if (xs.len > 0) memcpy(h->elems, xs.data, (size_t)xs.len * sizeof(float));
  h->elems[xs.len] = v;
  dk_list_f32_t out = { h->elems, n, h };
  return out;
}
static inline void dk_list_f32_free(dk_list_f32_t xs) {
  if (xs.hdr) free(xs.hdr);
  else if (xs.data) free(xs.data);
}

static inline dk_list_u8_t dk_list_u8_empty(void) {
  dk_list_u8_t out = { NULL, 0, NULL };
  return out;
}
static inline int64_t dk_list_u8_len(dk_list_u8_t xs) { return xs.len; }
static inline uint8_t dk_list_u8_get(dk_list_u8_t xs, int64_t idx) {
  if (idx < 0 || idx >= xs.len || !xs.data) return 0;
  return xs.data[idx];
}
static inline void dk_list_u8_set(dk_list_u8_t xs, int64_t idx, uint8_t v) {
  if (idx >= 0 && idx < xs.len && xs.data) xs.data[idx] = v;
}
static inline dk_list_u8_t dk_list_u8_zeros(int64_t n) {
  if (n <= 0) return dk_list_u8_empty();
  dk_list_u8_hdr_t* h = (dk_list_u8_hdr_t*)calloc(1, sizeof(dk_list_u8_hdr_t) + (size_t)n);
  h->used = n;
  h->cap = n;
  dk_list_u8_t out = { h->elems, n, h };
  return out;
}
static inline dk_list_u8_t dk_list_u8_push(dk_list_u8_t xs, uint8_t v) {
  if (xs.hdr && xs.hdr->used == xs.len && xs.len < xs.hdr->cap) {
    xs.hdr->elems[xs.len] = v;
    xs.hdr->used = xs.len + 1;
    dk_list_u8_t out = { xs.hdr->elems, xs.len + 1, xs.hdr };
    return out;
  }
  int64_t n = xs.len + 1;
  int64_t cap = n < 16 ? 16 : n * 2;
  dk_list_u8_hdr_t* h = (dk_list_u8_hdr_t*)malloc(sizeof(dk_list_u8_hdr_t) + (size_t)cap);
  h->used = n;
  h->cap = cap;
  if (xs.len > 0) memcpy(h->elems, xs.data, (size_t)xs.len);
  h->elems[xs.len] = v;
  dk_list_u8_t out = { h->elems, n, h };
  return out;
}
static inline void dk_list_u8_free(dk_list_u8_t xs) {
  if (xs.hdr) free(xs.hdr);
  else if (xs.data) free(xs.data);
}

static inline float dk_f64_to_f32(double x) { return (float)x; }
static inline double dk_f32_to_f64(float x) { return (double)x; }
static inline float dk_int_to_f32(int64_t x) { return (float)x; }
static inline int64_t dk_f32_to_int(float x) { return (int64_t)x; }
static inline uint8_t dk_int_to_u8(int64_t x) { return (uint8_t)x; }
static inline int64_t dk_u8_to_int(uint8_t x) { return (int64_t)x; }
static inline int32_t dk_int_to_i32(int64_t x) { return (int32_t)x; }
static inline int64_t dk_i32_to_int(int32_t x) { return (int64_t)x; }
static inline uint32_t dk_int_to_u32(int64_t x) { return (uint32_t)x; }
static inline int64_t dk_u32_to_int(uint32_t x) { return (int64_t)x; }
static inline uint64_t dk_int_to_u64(int64_t x) { return (uint64_t)x; }
static inline int64_t dk_u64_to_int(uint64_t x) { return (int64_t)x; }

static inline void dk_println_f32(float v) { printf("%.7g\n", (double)v); }
static inline void dk_println_i32(int32_t v) { printf("%" PRId32 "\n", v); }
static inline void dk_println_u32(uint32_t v) { printf("%" PRIu32 "\n", v); }
static inline void dk_println_u64(uint64_t v) { printf("%" PRIu64 "\n", v); }
static inline void dk_println_u8(uint8_t v) { printf("%u\n", (unsigned)v); }

static inline dk_arena_t* dk_arena_new(int64_t initial_bytes) {
  size_t cap = initial_bytes > 1024 ? (size_t)initial_bytes : 65536;
  dk_arena_chunk_t* ch = (dk_arena_chunk_t*)malloc(sizeof(dk_arena_chunk_t) + cap);
  ch->next = NULL;
  ch->cap = cap;
  ch->used = 0;
  dk_arena_t* ar = (dk_arena_t*)malloc(sizeof(dk_arena_t));
  ar->head = ch;
  ar->cur = ch;
  return ar;
}

static inline void* dk_arena_alloc_raw(dk_arena_t* ar, size_t bytes) {
  size_t aligned = (bytes + 15U) & ~(size_t)15U;
  if (ar->cur->used + aligned > ar->cur->cap) {
    if (ar->cur->next && ar->cur->next->cap >= aligned) {
      ar->cur = ar->cur->next;
      ar->cur->used = 0;
    } else {
      size_t cap = aligned > ar->cur->cap * 2 ? aligned : ar->cur->cap * 2;
      dk_arena_chunk_t* ch = (dk_arena_chunk_t*)malloc(sizeof(dk_arena_chunk_t) + cap);
      ch->next = ar->cur->next;
      ch->cap = cap;
      ch->used = 0;
      ar->cur->next = ch;
      ar->cur = ch;
    }
  }
  void* ptr = ar->cur->data + ar->cur->used;
  ar->cur->used += aligned;
  memset(ptr, 0, bytes);
  return ptr;
}

static inline dk_list_f64_t dk_arena_alloc_f64(dk_arena_t* ar, int64_t n) {
  if (!ar || n <= 0) return dk_list_f64_empty();
  double* p = (double*)dk_arena_alloc_raw(ar, (size_t)n * sizeof(double));
  dk_list_f64_t out = { p, n, NULL };
  return out;
}

static inline dk_list_i64_t dk_arena_alloc_i64(dk_arena_t* ar, int64_t n) {
  if (!ar || n <= 0) return dk_list_i64_empty();
  int64_t* p = (int64_t*)dk_arena_alloc_raw(ar, (size_t)n * sizeof(int64_t));
  dk_list_i64_t out = { p, n, NULL };
  return out;
}

static inline dk_list_f32_t dk_arena_alloc_f32(dk_arena_t* ar, int64_t n) {
  if (!ar || n <= 0) return dk_list_f32_empty();
  float* p = (float*)dk_arena_alloc_raw(ar, (size_t)n * sizeof(float));
  dk_list_f32_t out = { p, n, NULL };
  return out;
}

static inline int64_t dk_arena_used(dk_arena_t* ar) {
  if (!ar) return 0;
  size_t total = 0;
  for (dk_arena_chunk_t* c = ar->head; c; c = c->next) {
    total += c->used;
    if (c == ar->cur) break;
  }
  return (int64_t)total;
}

static inline void dk_arena_reset(dk_arena_t* ar) {
  if (!ar) return;
  for (dk_arena_chunk_t* c = ar->head; c; c = c->next) c->used = 0;
  ar->cur = ar->head;
}

static inline void dk_arena_free(dk_arena_t* ar) {
  if (!ar) return;
  dk_arena_chunk_t* c = ar->head;
  while (c) {
    dk_arena_chunk_t* nxt = c->next;
    free(c);
    c = nxt;
  }
  free(ar);
}

static inline dk_list_str_t dk_str_split(dk_str_t s, dk_str_t sep) {
  dk_list_str_t out = dk_list_str_empty();
  if (sep.len == 0) {
    for (int64_t i = 0; i < s.len; i++) {
      out = dk_list_str_push(out, dk_str_from_len(s.data + i, 1));
    }
    return out;
  }
  int64_t start = 0;
  for (int64_t i = 0; i <= s.len - sep.len; ) {
    if (memcmp(s.data + i, sep.data, (size_t)sep.len) == 0) {
      out = dk_list_str_push(out, dk_str_from_len(s.data + start, i - start));
      i += sep.len;
      start = i;
    } else {
      i++;
    }
  }
  out = dk_list_str_push(out, dk_str_from_len(s.data + start, s.len - start));
  return out;
}

static inline dk_str_t dk_str_join(dk_list_str_t xs, dk_str_t sep) {
  if (xs.len == 0) return dk_str_from_cstr("");
  int64_t total = 0;
  for (int64_t i = 0; i < xs.len; i++) {
    total += xs.data[i].len;
    if (i > 0) total += sep.len;
  }
  char* buf = (char*)malloc((size_t)total + 1);
  int64_t pos = 0;
  for (int64_t i = 0; i < xs.len; i++) {
    if (i > 0 && sep.len > 0) {
      memcpy(buf + pos, sep.data, (size_t)sep.len);
      pos += sep.len;
    }
    if (xs.data[i].len > 0) {
      memcpy(buf + pos, xs.data[i].data, (size_t)xs.data[i].len);
      pos += xs.data[i].len;
    }
  }
  buf[total] = '\0';
  dk_str_t out = { buf, total };
  return out;
}

/* ============================================================================
 * Printing & Streams
 * ============================================================================ */

static inline void dk_println_i64(int64_t v) { printf("%" PRId64 "\n", v); }
static inline void dk_println_f64(double v) { printf("%.16g\n", v); }
static inline void dk_println_bool(bool v) { printf("%s\n", v ? "true" : "false"); }
static inline void dk_println_str(dk_str_t s) { if (s.data && s.len > 0) fwrite(s.data, 1, (size_t)s.len, stdout); fputc('\n', stdout); }
static inline void dk_io_print(dk_str_t s) { if (s.data && s.len > 0) fwrite(s.data, 1, (size_t)s.len, stdout); }
static inline void dk_io_eprintln(dk_str_t s) { if (s.data && s.len > 0) fwrite(s.data, 1, (size_t)s.len, stderr); fputc('\n', stderr); }
static inline void dk_io_write_stdout(dk_str_t s) {
  if (s.data && s.len > 0) {
    fwrite(s.data, 1, (size_t)s.len, stdout);
  }
  fflush(stdout);
}
static inline dk_str_t dk_io_read_stdin_line(void) {
  size_t cap = 256;
  size_t len = 0;
  char* buf = (char*)malloc(cap);
  if (!buf) { dk_str_t e = { "", 0 }; return e; }
  int ch;
  while ((ch = fgetc(stdin)) != EOF) {
    if (len + 2 > cap) {
      cap *= 2;
      char* nb = (char*)realloc(buf, cap);
      if (!nb) { free(buf); dk_str_t e = { "", 0 }; return e; }
      buf = nb;
    }
    buf[len++] = (char)ch;
    if (ch == '\n') break;
  }
  buf[len] = '\0';
  dk_str_t out = { buf, (int64_t)len };
  return out;
}
static inline dk_str_t dk_io_read_stdin_exact(int64_t n) {
  if (n <= 0) { dk_str_t e = { "", 0 }; return e; }
  char* buf = (char*)malloc((size_t)n + 1);
  if (!buf) { dk_str_t e = { "", 0 }; return e; }
  size_t got = 0;
  while (got < (size_t)n) {
    size_t r = fread(buf + got, 1, (size_t)n - got, stdin);
    if (r == 0) break;
    got += r;
  }
  buf[got] = '\0';
  dk_str_t out = { buf, (int64_t)got };
  return out;
}
static inline void dk_sys_exit(int64_t code) { exit((int)code); }

/* ============================================================================
 * dedukt.sys — Deterministic SplitMix64 RNG (Bit-Identical to Interpreter)
 * ============================================================================ */

static inline uint64_t dk_u64_splitmix(uint64_t x) {
  uint64_t z = x + UINT64_C(0x9e3779b97f4a7c15);
  z = (z ^ (z >> 30)) * UINT64_C(0xbf58476d1ce4e5b9);
  z = (z ^ (z >> 27)) * UINT64_C(0x94d049bb133111eb);
  return z ^ (z >> 31);
}

static inline int64_t dk_sys_rng_next(int64_t seed) {
  return (int64_t)dk_u64_splitmix((uint64_t)seed);
}

static inline int64_t dk_sys_rng_next_state(int64_t seed) {
  return (int64_t)((uint64_t)seed + UINT64_C(0x9e3779b97f4a7c15));
}

static inline int64_t dk_sys_rng_split(int64_t seed, int64_t stream_id) {
  uint64_t mixed = (uint64_t)seed ^ ((uint64_t)stream_id * UINT64_C(0x9e3779b97f4a7c15));
  return (int64_t)dk_u64_splitmix(mixed);
}

static inline double dk_sys_rng_float64(int64_t seed) {
  uint64_t w = dk_u64_splitmix((uint64_t)seed);
  return (double)(w >> 11) * (1.0 / 9007199254740992.0);
}

/* ============================================================================
 * dedukt.sys — Paths, Args, Env, Platform, Clocks
 * ============================================================================ */

static inline dk_list_str_t dk_sys_args(void) {
  dk_list_str_t out = dk_list_str_empty();
  for (int i = 1; i < dk_global_argc; i++) {
    out = dk_list_str_push(out, dk_str_from_cstr(dk_global_argv[i]));
  }
  return out;
}

static inline dk_str_t dk_sys_path_join(dk_str_t a, dk_str_t b) {
  if (a.len == 0) return dk_str_from_len(b.data, b.len);
  if (b.len == 0) return dk_str_from_len(a.data, a.len);
  if (a.data[a.len - 1] == '/') return dk_str_concat(a, b);
  dk_str_t slash = dk_str_from_cstr("/");
  return dk_str_concat(dk_str_concat(a, slash), b);
}

static inline dk_str_t dk_sys_path_basename(dk_str_t p) {
  const char* slash = strrchr(p.data, '/');
  return slash ? dk_str_from_cstr(slash + 1) : dk_str_from_len(p.data, p.len);
}

static inline dk_str_t dk_sys_path_dirname(dk_str_t p) {
  const char* slash = strrchr(p.data, '/');
  if (!slash) return dk_str_from_cstr(".");
  if (slash == p.data) return dk_str_from_cstr("/");
  return dk_str_from_len(p.data, (int64_t)(slash - p.data));
}

static inline dk_str_t dk_sys_path_ext(dk_str_t p) {
  dk_str_t base = dk_sys_path_basename(p);
  const char* dot = strrchr(base.data, '.');
  if (!dot || dot == base.data) return dk_str_from_cstr("");
  return dk_str_from_cstr(dot);
}

static inline dk_str_t dk_sys_path_normalize(dk_str_t p) {
  return dk_str_from_len(p.data, p.len);
}

static inline dk_str_t dk_sys_env_get(dk_str_t key) {
  char* _ck = dk_cstr_dup(key); const char* v = getenv(_ck); free(_ck);
  return dk_str_from_cstr(v ? v : "");
}

static inline bool dk_sys_env_has(dk_str_t key) {
  char* _ck = dk_cstr_dup(key); bool _ok = getenv(_ck) != NULL; free(_ck); return _ok;
}

static inline dk_str_t dk_sys_cwd(void) {
  char buf[4096];
  if (getcwd(buf, sizeof(buf))) return dk_str_from_cstr(buf);
  return dk_str_from_cstr("");
}

static inline dk_str_t dk_sys_platform_os(void) {
#if defined(__linux__)
  return dk_str_from_cstr("linux");
#elif defined(__APPLE__)
  return dk_str_from_cstr("darwin");
#elif defined(_WIN32)
  return dk_str_from_cstr("win32");
#else
  return dk_str_from_cstr("unknown");
#endif
}

static inline dk_str_t dk_sys_platform_arch(void) {
#if defined(__x86_64__) || defined(_M_X64)
  return dk_str_from_cstr("x64");
#elif defined(__aarch64__) || defined(_M_ARM64)
  return dk_str_from_cstr("arm64");
#else
  return dk_str_from_cstr("unknown");
#endif
}

static inline int64_t dk_sys_cpu_count(void) {
  long n = sysconf(_SC_NPROCESSORS_ONLN);
  return n > 0 ? (int64_t)n : 1;
}

static inline int64_t dk_sys_monotonic_ns(void) {
  struct timespec ts;
  clock_gettime(CLOCK_MONOTONIC, &ts);
  return (int64_t)ts.tv_sec * INT64_C(1000000000) + (int64_t)ts.tv_nsec;
}

static inline int64_t dk_sys_wall_ms(void) {
  struct timespec ts;
  clock_gettime(CLOCK_REALTIME, &ts);
  return (int64_t)ts.tv_sec * INT64_C(1000) + (int64_t)(ts.tv_nsec / 1000000);
}

static inline int64_t dk_sys_exec_status(dk_str_t cmd, dk_list_str_t argv) {
  char** cargv = (char**)malloc((size_t)(argv.len + 2) * sizeof(char*));
  cargv[0] = dk_cstr_dup(cmd);
  for (int64_t i = 0; i < argv.len; i++) cargv[i + 1] = dk_cstr_dup(argv.data[i]);
  cargv[argv.len + 1] = NULL;
  pid_t pid = fork();
  if (pid < 0) { free(cargv); return -1; }
  if (pid == 0) {
    execvp(cargv[0], cargv);
    _exit(127);
  }
  free(cargv);
  int status = 0;
  if (waitpid(pid, &status, 0) < 0) return -1;
  if (WIFEXITED(status)) return (int64_t)WEXITSTATUS(status);
  return 1;
}

static inline dk_str_t dk_sys_exec_stdout(dk_str_t cmd, dk_list_str_t argv) {
  int pfd[2];
  if (pipe(pfd) != 0) return dk_str_from_cstr("");
  char** cargv = (char**)malloc((size_t)(argv.len + 2) * sizeof(char*));
  cargv[0] = dk_cstr_dup(cmd);
  for (int64_t i = 0; i < argv.len; i++) cargv[i + 1] = dk_cstr_dup(argv.data[i]);
  cargv[argv.len + 1] = NULL;
  pid_t pid = fork();
  if (pid < 0) {
    close(pfd[0]); close(pfd[1]); free(cargv);
    return dk_str_from_cstr("");
  }
  if (pid == 0) {
    close(pfd[0]);
    dup2(pfd[1], STDOUT_FILENO);
    close(pfd[1]);
    execvp(cargv[0], cargv);
    _exit(127);
  }
  close(pfd[1]);
  free(cargv);
  size_t cap = 4096;
  size_t len = 0;
  char* buf = (char*)malloc(cap);
  for (;;) {
    if (len + 2048 >= cap) {
      cap *= 2;
      buf = (char*)realloc(buf, cap);
    }
    ssize_t n = read(pfd[0], buf + len, cap - len - 1);
    if (n <= 0) break;
    len += (size_t)n;
  }
  close(pfd[0]);
  int status = 0;
  waitpid(pid, &status, 0);
  buf[len] = '\0';
  dk_str_t out = { buf, (int64_t)len };
  return out;
}

/* ============================================================================
 * dedukt.io — Filesystem, Directory Listing, Binary Bytes & FIPS 180-4 SHA-256
 * ============================================================================ */

static inline dk_str_t dk_io_read_file(dk_str_t path) {
  char* _cp = dk_cstr_dup(path); FILE* f = fopen(_cp, "rb"); free(_cp);
  if (!f) return dk_str_from_cstr("");
  fseek(f, 0, SEEK_END);
  long sz = ftell(f);
  fseek(f, 0, SEEK_SET);
  if (sz < 0) { fclose(f); return dk_str_from_cstr(""); }
  char* buf = (char*)malloc((size_t)sz + 1);
  size_t rd = fread(buf, 1, (size_t)sz, f);
  buf[rd] = '\0';
  fclose(f);
  dk_str_t out = { buf, (int64_t)rd };
  return out;
}

static inline void dk_io_write_file(dk_str_t path, dk_str_t content) {
  char* _cp = dk_cstr_dup(path); FILE* f = fopen(_cp, "wb"); free(_cp);
  if (!f) return;
  if (content.len > 0) fwrite(content.data, 1, (size_t)content.len, f);
  fclose(f);
}

static inline void dk_io_append_file(dk_str_t path, dk_str_t content) {
  char* _cp = dk_cstr_dup(path); FILE* f = fopen(_cp, "ab"); free(_cp);
  if (!f) return;
  if (content.len > 0) fwrite(content.data, 1, (size_t)content.len, f);
  fclose(f);
}

static inline bool dk_io_file_exists(dk_str_t path) {
  struct stat st;
  char* _cp = dk_cstr_dup(path); bool _ok = stat(_cp, &st) == 0; free(_cp); return _ok;
}

static inline void dk_io_remove_file(dk_str_t path) {
  char* _cp = dk_cstr_dup(path); remove(_cp); free(_cp);
}

static inline void dk_io_mkdir_all(dk_str_t path) {
  char tmp[4096];
  snprintf(tmp, sizeof(tmp), "%s", path.data);
  size_t len = strlen(tmp);
  if (len > 1 && tmp[len - 1] == '/') tmp[len - 1] = '\0';
  for (char* p = tmp + 1; *p; p++) {
    if (*p == '/') {
      *p = '\0';
      mkdir(tmp, 0755);
      *p = '/';
    }
  }
  mkdir(tmp, 0755);
}

static int dk_cmp_str(const void* a, const void* b) {
  const dk_str_t* sa = (const dk_str_t*)a;
  const dk_str_t* sb = (const dk_str_t*)b;
  return strcmp(sa->data, sb->data);
}

static inline dk_list_str_t dk_io_read_dir(dk_str_t path) {
  dk_list_str_t out = dk_list_str_empty();
  char* _cp = dk_cstr_dup(path); DIR* d = opendir(_cp); free(_cp);
  if (!d) return out;
  struct dirent* ent;
  while ((ent = readdir(d)) != NULL) {
    if (strcmp(ent->d_name, ".") == 0 || strcmp(ent->d_name, "..") == 0) continue;
    out = dk_list_str_push(out, dk_str_from_cstr(ent->d_name));
  }
  closedir(d);
  if (out.len > 1) qsort(out.data, (size_t)out.len, sizeof(dk_str_t), dk_cmp_str);
  return out;
}

static inline dk_list_i64_t dk_io_read_bytes(dk_str_t path) {
  dk_list_i64_t out = dk_list_i64_empty();
  char* _cp = dk_cstr_dup(path); FILE* f = fopen(_cp, "rb"); free(_cp);
  if (!f) return out;
  fseek(f, 0, SEEK_END);
  long sz = ftell(f);
  fseek(f, 0, SEEK_SET);
  if (sz <= 0) { fclose(f); return out; }
  uint8_t* raw = (uint8_t*)malloc((size_t)sz);
  size_t rd = fread(raw, 1, (size_t)sz, f);
  fclose(f);
  int64_t* arr = (int64_t*)malloc(rd * sizeof(int64_t));
  for (size_t i = 0; i < rd; i++) arr[i] = (int64_t)raw[i];
  free(raw);
  out.data = arr;
  out.len = (int64_t)rd;
  return out;
}

static inline void dk_io_write_bytes(dk_str_t path, dk_list_i64_t bytes) {
  char* _cp = dk_cstr_dup(path); FILE* f = fopen(_cp, "wb"); free(_cp);
  if (!f) return;
  if (bytes.len > 0) {
    uint8_t* raw = (uint8_t*)malloc((size_t)bytes.len);
    for (int64_t i = 0; i < bytes.len; i++) raw[i] = (uint8_t)(bytes.data[i] & 0xff);
    fwrite(raw, 1, (size_t)bytes.len, f);
    free(raw);
  }
  fclose(f);
}

static inline dk_str_t dk_io_json_stringify(int64_t v) { return dk_int_to_str(v); }

static inline uint32_t dk_rotr32(uint32_t x, uint32_t n) { return (x >> n) | (x << (32U - n)); }

static inline dk_str_t dk_io_sha256(dk_str_t input) {
  static const uint32_t k[64] = {
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  };
  uint32_t h[8] = {
    0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
    0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
  };
  uint64_t msg_len = (uint64_t)(input.len > 0 ? input.len : 0);
  uint64_t bit_len = msg_len * 8ULL;
  uint64_t padded_len = ((msg_len + 9ULL + 63ULL) / 64ULL) * 64ULL;
  uint8_t* msg = (uint8_t*)calloc((size_t)padded_len, 1);
  if (msg_len > 0) memcpy(msg, input.data, (size_t)msg_len);
  msg[msg_len] = 0x80;
  for (int i = 0; i < 8; i++) {
    msg[padded_len - 1 - i] = (uint8_t)((bit_len >> (i * 8)) & 0xffULL);
  }
  for (uint64_t chunk = 0; chunk < padded_len; chunk += 64) {
    uint32_t w[64];
    for (int i = 0; i < 16; i++) {
      const uint8_t* p = msg + chunk + i * 4;
      w[i] = ((uint32_t)p[0] << 24) | ((uint32_t)p[1] << 16) | ((uint32_t)p[2] << 8) | (uint32_t)p[3];
    }
    for (int i = 16; i < 64; i++) {
      uint32_t s0 = dk_rotr32(w[i - 15], 7) ^ dk_rotr32(w[i - 15], 18) ^ (w[i - 15] >> 3);
      uint32_t s1 = dk_rotr32(w[i - 2], 17) ^ dk_rotr32(w[i - 2], 19) ^ (w[i - 2] >> 10);
      w[i] = w[i - 16] + s0 + w[i - 7] + s1;
    }
    uint32_t a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
    for (int i = 0; i < 64; i++) {
      uint32_t S1 = dk_rotr32(e, 6) ^ dk_rotr32(e, 11) ^ dk_rotr32(e, 25);
      uint32_t ch = (e & f) ^ ((~e) & g);
      uint32_t temp1 = hh + S1 + ch + k[i] + w[i];
      uint32_t S0 = dk_rotr32(a, 2) ^ dk_rotr32(a, 13) ^ dk_rotr32(a, 22);
      uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
      uint32_t temp2 = S0 + maj;
      hh = g; g = f; f = e; e = d + temp1;
      d = c; c = b; b = a; a = temp1 + temp2;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d;
    h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  free(msg);
  char hex[65];
  for (int i = 0; i < 8; i++) snprintf(hex + i * 8, 9, "%08x", h[i]);
  hex[64] = '\0';
  return dk_str_from_cstr(hex);
}

/* ============================================================================
 * dedukt.hpc — Deterministic Fixed-Tree Parallel Reduction ([NUM-PAR-001])
 * ============================================================================ */

static double dk_tree_sum_f64(const double* arr, int64_t lo, int64_t hi) {
  int64_t len = hi - lo;
  if (len <= 0) return 0.0;
  if (len == 1) return arr[lo];
  int64_t mid = lo + (len >> 1);
  double left = 0.0, right = 0.0;
#ifdef _OPENMP
  if (len >= 4096) {
    #pragma omp task shared(left)
    left = dk_tree_sum_f64(arr, lo, mid);
    #pragma omp task shared(right)
    right = dk_tree_sum_f64(arr, mid, hi);
    #pragma omp taskwait
    return left + right;
  }
#endif
  left = dk_tree_sum_f64(arr, lo, mid);
  right = dk_tree_sum_f64(arr, mid, hi);
  return left + right;
}

static inline double dk_hpc_sum_range_f64(int64_t n) {
  if (n <= 0) return 0.0;
  double* arr = (double*)malloc((size_t)n * sizeof(double));
#ifdef _OPENMP
  #pragma omp parallel for schedule(static)
#endif
  for (int64_t i = 0; i < n; i++) {
    arr[i] = (double)(i + 1);
  }
  double total = 0.0;
#ifdef _OPENMP
  #pragma omp parallel
  {
    #pragma omp single
    total = dk_tree_sum_f64(arr, 0, n);
  }
#else
  total = dk_tree_sum_f64(arr, 0, n);
#endif
  free(arr);
  return total;
}


/* ============================================================================
 * core — Portable Hardware SIMD (AVX2 / NEON / Auto-Vectorized Fallback)
 * ============================================================================ */

static inline int64_t dk_simd_width_f64(void) {
#if defined(__AVX512F__)
  return 8;
#elif defined(__AVX2__)
  return 4;
#elif defined(__ARM_NEON)
  return 2;
#else
  return 4;
#endif
}

static inline dk_list_f64_t dk_simd_vec_add_f64(dk_list_f64_t a, dk_list_f64_t b) {
  int64_t n = a.len < b.len ? a.len : b.len;
  double* out = n > 0 ? (double*)malloc((size_t)n * sizeof(double)) : NULL;
  int64_t i = 0;
#if defined(__AVX2__)
  for (; i + 4 <= n; i += 4) {
    __m256d va = _mm256_loadu_pd(a.data + i);
    __m256d vb = _mm256_loadu_pd(b.data + i);
    _mm256_storeu_pd(out + i, _mm256_add_pd(va, vb));
  }
#elif defined(__ARM_NEON)
  for (; i + 2 <= n; i += 2) {
    float64x2_t va = vld1q_f64(a.data + i);
    float64x2_t vb = vld1q_f64(b.data + i);
    vst1q_f64(out + i, vaddq_f64(va, vb));
  }
#endif
#ifdef _OPENMP
  #pragma omp simd
#endif
  for (int64_t j = i; j < n; j++) out[j] = a.data[j] + b.data[j];
  dk_list_f64_t res = { out, n };
  return res;
}

static inline dk_list_f64_t dk_simd_vec_mul_f64(dk_list_f64_t a, dk_list_f64_t b) {
  int64_t n = a.len < b.len ? a.len : b.len;
  double* out = n > 0 ? (double*)malloc((size_t)n * sizeof(double)) : NULL;
  int64_t i = 0;
#if defined(__AVX2__)
  for (; i + 4 <= n; i += 4) {
    __m256d va = _mm256_loadu_pd(a.data + i);
    __m256d vb = _mm256_loadu_pd(b.data + i);
    _mm256_storeu_pd(out + i, _mm256_mul_pd(va, vb));
  }
#endif
#ifdef _OPENMP
  #pragma omp simd
#endif
  for (int64_t j = i; j < n; j++) out[j] = a.data[j] * b.data[j];
  dk_list_f64_t res = { out, n };
  return res;
}

static inline dk_list_f64_t dk_simd_vec_saxpy_f64(double alpha, dk_list_f64_t x, dk_list_f64_t y) {
  int64_t n = x.len < y.len ? x.len : y.len;
  double* out = n > 0 ? (double*)malloc((size_t)n * sizeof(double)) : NULL;
  int64_t i = 0;
#if defined(__AVX2__)
  __m256d valpha = _mm256_set1_pd(alpha);
  for (; i + 4 <= n; i += 4) {
    __m256d vx = _mm256_loadu_pd(x.data + i);
    __m256d vy = _mm256_loadu_pd(y.data + i);
    _mm256_storeu_pd(out + i, _mm256_add_pd(_mm256_mul_pd(valpha, vx), vy));
  }
#endif
#ifdef _OPENMP
  #pragma omp simd
#endif
  for (int64_t j = i; j < n; j++) out[j] = alpha * x.data[j] + y.data[j];
  dk_list_f64_t res = { out, n };
  return res;
}

static inline double dk_simd_vec_dot_f64(dk_list_f64_t a, dk_list_f64_t b) {
  int64_t n = a.len < b.len ? a.len : b.len;
  if (n <= 0) return 0.0;
  dk_list_f64_t prod = dk_simd_vec_mul_f64(a, b);
  double total = dk_tree_sum_f64(prod.data, 0, n);
  free(prod.data);
  return total;
}

static inline double dk_simd_vec_sum_f64(dk_list_f64_t a) {
  if (a.len <= 0) return 0.0;
  return dk_tree_sum_f64(a.data, 0, a.len);
}

/* ============================================================================
 * core — Lock-Free C11 <stdatomic.h> AtomicI64 Registry
 * ============================================================================ */

#define DK_MAX_HANDLES 4096

static pthread_mutex_t dk_handle_mu = PTHREAD_MUTEX_INITIALIZER;
static _Atomic int64_t* dk_atomics[DK_MAX_HANDLES];
static int64_t dk_atomic_count = 0;

static inline int64_t dk_atomic_i64_new(int64_t init) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = ++dk_atomic_count;
  if (id < DK_MAX_HANDLES) {
    dk_atomics[id] = (_Atomic int64_t*)malloc(sizeof(_Atomic int64_t));
    atomic_init(dk_atomics[id], init);
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline int64_t dk_atomic_i64_load(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_atomics[id]) return 0;
  return atomic_load_explicit(dk_atomics[id], memory_order_acquire);
}

static inline void dk_atomic_i64_store(int64_t id, int64_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_atomics[id]) return;
  atomic_store_explicit(dk_atomics[id], val, memory_order_release);
}

static inline int64_t dk_atomic_i64_add(int64_t id, int64_t delta) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_atomics[id]) return 0;
  return atomic_fetch_add_explicit(dk_atomics[id], delta, memory_order_acq_rel);
}

static inline bool dk_atomic_i64_cas(int64_t id, int64_t expected, int64_t desired) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_atomics[id]) return false;
  int64_t exp = expected;
  return atomic_compare_exchange_strong_explicit(
    dk_atomics[id], &exp, desired, memory_order_acq_rel, memory_order_acquire);
}

/* ============================================================================
 * core — Thread-Safe Bounded MPMC ChannelI64 (pthreads mutex + cond)
 * ============================================================================ */

typedef struct {
  int64_t* buf;
  int64_t cap;
  int64_t head;
  int64_t tail;
  int64_t count;
  bool closed;
  pthread_mutex_t mu;
  pthread_cond_t not_empty;
  pthread_cond_t not_full;
} dk_chan_i64_t;

static dk_chan_i64_t* dk_chans[DK_MAX_HANDLES];
static int64_t dk_chan_count = 0;

static inline int64_t dk_chan_i64_new(int64_t cap) {
  if (cap < 1) cap = 1;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = ++dk_chan_count;
  if (id < DK_MAX_HANDLES) {
    dk_chan_i64_t* ch = (dk_chan_i64_t*)calloc(1, sizeof(dk_chan_i64_t));
    ch->buf = (int64_t*)calloc((size_t)cap, sizeof(int64_t));
    ch->cap = cap;
    pthread_mutex_init(&ch->mu, NULL);
    pthread_cond_init(&ch->not_empty, NULL);
    pthread_cond_init(&ch->not_full, NULL);
    dk_chans[id] = ch;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline bool dk_chan_i64_send(int64_t id, int64_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_chans[id]) return false;
  dk_chan_i64_t* ch = dk_chans[id];
  pthread_mutex_lock(&ch->mu);
  if (ch->closed || ch->count >= ch->cap) {
    pthread_mutex_unlock(&ch->mu);
    return false;
  }
  ch->buf[ch->tail] = val;
  ch->tail = (ch->tail + 1) % ch->cap;
  ch->count++;
  pthread_cond_signal(&ch->not_empty);
  pthread_mutex_unlock(&ch->mu);
  return true;
}

static inline int64_t dk_chan_i64_recv(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_chans[id]) return 0;
  dk_chan_i64_t* ch = dk_chans[id];
  pthread_mutex_lock(&ch->mu);
  if (ch->count == 0) {
    pthread_mutex_unlock(&ch->mu);
    return 0;
  }
  int64_t v = ch->buf[ch->head];
  ch->head = (ch->head + 1) % ch->cap;
  ch->count--;
  pthread_cond_signal(&ch->not_full);
  pthread_mutex_unlock(&ch->mu);
  return v;
}

static inline int64_t dk_chan_i64_len(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_chans[id]) return 0;
  dk_chan_i64_t* ch = dk_chans[id];
  pthread_mutex_lock(&ch->mu);
  int64_t c = ch->count;
  pthread_mutex_unlock(&ch->mu);
  return c;
}

static inline void dk_chan_i64_close(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_chans[id]) return;
  dk_chan_i64_t* ch = dk_chans[id];
  pthread_mutex_lock(&ch->mu);
  ch->closed = true;
  pthread_cond_broadcast(&ch->not_empty);
  pthread_cond_broadcast(&ch->not_full);
  pthread_mutex_unlock(&ch->mu);
}

/* ============================================================================
 * core — Structured Work-Stealing pthreads Parallel Loops (`parFor`, `parReduceF64`)
 * ============================================================================ */

typedef struct {
  _Atomic int64_t* next_idx;
  int64_t total;
  dk_closure_t body;
  double* out_vals; /* non-NULL for parReduceF64 */
} dk_par_worker_arg_t;

static void* dk_par_worker_main(void* raw) {
  dk_par_worker_arg_t* arg = (dk_par_worker_arg_t*)raw;
  const int64_t chunk = 64;
  while (true) {
    int64_t start = atomic_fetch_add_explicit(arg->next_idx, chunk, memory_order_relaxed);
    if (start >= arg->total) break;
    int64_t end = start + chunk;
    if (end > arg->total) end = arg->total;
    if (arg->out_vals) {
      double (*fn)(void*, int64_t) = (double (*)(void*, int64_t))arg->body.fn;
      for (int64_t i = start; i < end; i++) {
        arg->out_vals[i] = fn(arg->body.env, i);
      }
    } else {
      void (*fn)(void*, int64_t) = (void (*)(void*, int64_t))arg->body.fn;
      for (int64_t i = start; i < end; i++) {
        fn(arg->body.env, i);
      }
    }
  }
  return NULL;
}

static inline void dk_hpc_par_for(int64_t n, dk_closure_t body) {
  if (n <= 0) return;
  int64_t num_threads = dk_sys_cpu_count();
  if (num_threads > 8) num_threads = 8;
  if (n < 64) num_threads = 1;
  _Atomic int64_t next_idx;
  atomic_init(&next_idx, 0);
  dk_par_worker_arg_t arg = { &next_idx, n, body, NULL };
  if (num_threads <= 1) {
    dk_par_worker_main(&arg);
    return;
  }
  pthread_t threads[8];
  for (int64_t t = 0; t < num_threads; t++) {
    pthread_create(&threads[t], NULL, dk_par_worker_main, &arg);
  }
  for (int64_t t = 0; t < num_threads; t++) {
    pthread_join(threads[t], NULL);
  }
}

static inline double dk_hpc_par_reduce_f64(int64_t n, dk_closure_t body) {
  if (n <= 0) return 0.0;
  double* vals = (double*)malloc((size_t)n * sizeof(double));
  int64_t num_threads = dk_sys_cpu_count();
  if (num_threads > 8) num_threads = 8;
  if (n < 64) num_threads = 1;
  _Atomic int64_t next_idx;
  atomic_init(&next_idx, 0);
  dk_par_worker_arg_t arg = { &next_idx, n, body, vals };
  if (num_threads <= 1) {
    dk_par_worker_main(&arg);
  } else {
    pthread_t threads[8];
    for (int64_t t = 0; t < num_threads; t++) {
      pthread_create(&threads[t], NULL, dk_par_worker_main, &arg);
    }
    for (int64_t t = 0; t < num_threads; t++) {
      pthread_join(threads[t], NULL);
    }
  }
  /* Fixed-tree pairwise reduction guarantees bit-identical determinism ([NUM-PAR-001]) */
  double total = dk_tree_sum_f64(vals, 0, n);
  free(vals);
  return total;
}

/* ============================================================================
 * core — GPU Compute Device Buffers & Multi-Threaded @kernel Host Dispatch
 * ============================================================================ */

typedef struct {
  double* data;
  int64_t len;
} dk_gpu_buf_f64_t;

static dk_gpu_buf_f64_t* dk_gpu_bufs[DK_MAX_HANDLES];
static int64_t dk_gpu_buf_count = 0;

static inline int64_t dk_gpu_device_count(void) { return 1; }
static inline dk_str_t dk_gpu_backend_name(void) { return dk_str_from_cstr("cpu-simd-fallback"); }

static inline int64_t dk_gpu_buf_alloc_f64(int64_t len) {
  if (len < 0) len = 0;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = ++dk_gpu_buf_count;
  if (id < DK_MAX_HANDLES) {
    dk_gpu_buf_f64_t* b = (dk_gpu_buf_f64_t*)malloc(sizeof(dk_gpu_buf_f64_t));
    b->data = len > 0 ? (double*)calloc((size_t)len, sizeof(double)) : NULL;
    b->len = len;
    dk_gpu_bufs[id] = b;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline int64_t dk_gpu_buf_len_f64(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gpu_bufs[id]) return 0;
  return dk_gpu_bufs[id]->len;
}

static inline void dk_gpu_buf_upload_f64(int64_t id, dk_list_f64_t data) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gpu_bufs[id]) return;
  dk_gpu_buf_f64_t* b = dk_gpu_bufs[id];
  int64_t n = b->len < data.len ? b->len : data.len;
  if (n > 0) memcpy(b->data, data.data, (size_t)n * sizeof(double));
}

static inline dk_list_f64_t dk_gpu_buf_download_f64(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gpu_bufs[id]) return dk_list_f64_empty();
  dk_gpu_buf_f64_t* b = dk_gpu_bufs[id];
  double* out = b->len > 0 ? (double*)malloc((size_t)b->len * sizeof(double)) : NULL;
  if (b->len > 0) memcpy(out, b->data, (size_t)b->len * sizeof(double));
  dk_list_f64_t res = { out, b->len };
  return res;
}

static inline void dk_gpu_buf_free_f64(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gpu_bufs[id]) return;
  free(dk_gpu_bufs[id]->data);
  free(dk_gpu_bufs[id]);
  dk_gpu_bufs[id] = NULL;
}

typedef struct {
  _Atomic int64_t* next_idx;
  int64_t total;
  dk_closure_t kernel;
  const double* in_a;
  const double* in_b;
  double* out;
} dk_gpu_dispatch_arg_t;

static void* dk_gpu_worker_main(void* raw) {
  dk_gpu_dispatch_arg_t* arg = (dk_gpu_dispatch_arg_t*)raw;
  const int64_t chunk = 256;
  while (true) {
    int64_t start = atomic_fetch_add_explicit(arg->next_idx, chunk, memory_order_relaxed);
    if (start >= arg->total) break;
    int64_t end = start + chunk;
    if (end > arg->total) end = arg->total;
    if (arg->in_b == NULL) {
      double (*fn)(void*, double) = (double (*)(void*, double))arg->kernel.fn;
      for (int64_t i = start; i < end; i++) {
        arg->out[i] = fn(arg->kernel.env, arg->in_a[i]);
      }
    } else {
      double (*fn)(void*, double, double) = (double (*)(void*, double, double))arg->kernel.fn;
      for (int64_t i = start; i < end; i++) {
        arg->out[i] = fn(arg->kernel.env, arg->in_a[i], arg->in_b[i]);
      }
    }
  }
  return NULL;
}

static inline void dk_gpu_dispatch_1d_f64(dk_closure_t kernel, int64_t in_id, int64_t out_id) {
  if (in_id <= 0 || in_id >= DK_MAX_HANDLES || !dk_gpu_bufs[in_id]) return;
  if (out_id <= 0 || out_id >= DK_MAX_HANDLES || !dk_gpu_bufs[out_id]) return;
  dk_gpu_buf_f64_t* in_b = dk_gpu_bufs[in_id];
  dk_gpu_buf_f64_t* out_b = dk_gpu_bufs[out_id];
  int64_t n = in_b->len < out_b->len ? in_b->len : out_b->len;
  if (n <= 0) return;
  int64_t num_threads = dk_sys_cpu_count();
  if (num_threads > 8) num_threads = 8;
  if (n < 512) num_threads = 1;
  _Atomic int64_t next_idx;
  atomic_init(&next_idx, 0);
  dk_gpu_dispatch_arg_t arg = { &next_idx, n, kernel, in_b->data, NULL, out_b->data };
  if (num_threads <= 1) {
    dk_gpu_worker_main(&arg);
  } else {
    pthread_t threads[8];
    for (int64_t t = 0; t < num_threads; t++) pthread_create(&threads[t], NULL, dk_gpu_worker_main, &arg);
    for (int64_t t = 0; t < num_threads; t++) pthread_join(threads[t], NULL);
  }
}

static inline void dk_gpu_dispatch_2in_1d_f64(dk_closure_t kernel, int64_t in_a_id, int64_t in_b_id, int64_t out_id) {
  if (in_a_id <= 0 || in_a_id >= DK_MAX_HANDLES || !dk_gpu_bufs[in_a_id]) return;
  if (in_b_id <= 0 || in_b_id >= DK_MAX_HANDLES || !dk_gpu_bufs[in_b_id]) return;
  if (out_id <= 0 || out_id >= DK_MAX_HANDLES || !dk_gpu_bufs[out_id]) return;
  dk_gpu_buf_f64_t* a = dk_gpu_bufs[in_a_id];
  dk_gpu_buf_f64_t* b = dk_gpu_bufs[in_b_id];
  dk_gpu_buf_f64_t* out_b = dk_gpu_bufs[out_id];
  int64_t n = a->len < b->len ? a->len : b->len;
  if (out_b->len < n) n = out_b->len;
  if (n <= 0) return;
  int64_t num_threads = dk_sys_cpu_count();
  if (num_threads > 8) num_threads = 8;
  if (n < 512) num_threads = 1;
  _Atomic int64_t next_idx;
  atomic_init(&next_idx, 0);
  dk_gpu_dispatch_arg_t arg = { &next_idx, n, kernel, a->data, b->data, out_b->data };
  if (num_threads <= 1) {
    dk_gpu_worker_main(&arg);
  } else {
    pthread_t threads[8];
    for (int64_t t = 0; t < num_threads; t++) pthread_create(&threads[t], NULL, dk_gpu_worker_main, &arg);
    for (int64_t t = 0; t < num_threads; t++) pthread_join(threads[t], NULL);
  }
}


/* ============================================================================
 * Phase 3: POSIX Pthread Mutex & Structured Task (`taskSpawn` / `taskAwait`)
 * ============================================================================ */

typedef struct {
  pthread_mutex_t mu;
  int64_t val;
} dk_mutex_i64_t;

static dk_mutex_i64_t* dk_mutexes[DK_MAX_HANDLES];
static int64_t dk_next_mutex = 1;

static inline int64_t dk_mutex_i64_new(int64_t init) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_mutex < DK_MAX_HANDLES ? dk_next_mutex++ : 0;
  if (id > 0) {
    dk_mutex_i64_t* m = (dk_mutex_i64_t*)malloc(sizeof(dk_mutex_i64_t));
    pthread_mutex_init(&m->mu, NULL);
    m->val = init;
    dk_mutexes[id] = m;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline int64_t dk_mutex_i64_lock(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_mutexes[id]) return 0;
  pthread_mutex_lock(&dk_mutexes[id]->mu);
  return dk_mutexes[id]->val;
}

static inline void dk_mutex_i64_unlock_set(int64_t id, int64_t v) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_mutexes[id]) return;
  dk_mutexes[id]->val = v;
  pthread_mutex_unlock(&dk_mutexes[id]->mu);
}

static inline int64_t dk_mutex_i64_add(int64_t id, int64_t delta) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_mutexes[id]) return 0;
  pthread_mutex_lock(&dk_mutexes[id]->mu);
  dk_mutexes[id]->val += delta;
  int64_t v = dk_mutexes[id]->val;
  pthread_mutex_unlock(&dk_mutexes[id]->mu);
  return v;
}

static inline void dk_mutex_i64_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_mutexes[id]) return;
  pthread_mutex_destroy(&dk_mutexes[id]->mu);
  free(dk_mutexes[id]);
  dk_mutexes[id] = NULL;
}

typedef struct {
  pthread_t tid;
  dk_closure_t fn;
  int64_t result;
  bool joined;
} dk_task_t;

static dk_task_t* dk_tasks[DK_MAX_HANDLES];
static int64_t dk_next_task = 1;

static void* dk_task_entry(void* raw) {
  dk_task_t* t = (dk_task_t*)raw;
  int64_t (*f)(void*) = (int64_t (*)(void*))t->fn.fn;
  t->result = f(t->fn.env);
  return NULL;
}

static inline int64_t dk_task_spawn(dk_closure_t fn) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_task < DK_MAX_HANDLES ? dk_next_task++ : 0;
  if (id > 0) {
    dk_task_t* t = (dk_task_t*)malloc(sizeof(dk_task_t));
    t->fn = fn;
    t->result = 0;
    t->joined = false;
    dk_tasks[id] = t;
    pthread_mutex_unlock(&dk_handle_mu);
    pthread_create(&t->tid, NULL, dk_task_entry, t);
    return id;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return 0;
}

static inline int64_t dk_task_await(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_tasks[id]) return 0;
  dk_task_t* t = dk_tasks[id];
  if (!t->joined) {
    pthread_join(t->tid, NULL);
    t->joined = true;
  }
  int64_t res = t->result;
  free(t);
  dk_tasks[id] = NULL;
  return res;
}


/* ============================================================================
 * dedukt.io — Streaming File Handles & Filesystem Metadata
 * ============================================================================ */

static FILE* dk_files[DK_MAX_HANDLES];
static int64_t dk_next_file = 1;

static inline int64_t dk_io_file_open(dk_str_t path, dk_str_t mode) {
  char* cp = dk_cstr_dup(path);
  char* cm = dk_cstr_dup(mode);
  FILE* f = fopen(cp, cm);
  free(cp);
  free(cm);
  if (!f) return 0;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = 0;
  for (int64_t i = 1; i < DK_MAX_HANDLES; i++) {
    int64_t idx = ((dk_next_file - 1 + i - 1) % (DK_MAX_HANDLES - 1)) + 1;
    if (!dk_files[idx]) {
      dk_files[idx] = f;
      dk_next_file = (idx % (DK_MAX_HANDLES - 1)) + 1;
      id = idx;
      break;
    }
  }
  pthread_mutex_unlock(&dk_handle_mu);
  if (id == 0) fclose(f);
  return id;
}

static inline void dk_io_file_close(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES) return;
  pthread_mutex_lock(&dk_handle_mu);
  FILE* f = dk_files[id];
  dk_files[id] = NULL;
  pthread_mutex_unlock(&dk_handle_mu);
  if (f) fclose(f);
}

static inline dk_str_t dk_io_file_read_line(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_files[id]) return dk_str_from_cstr("");
  FILE* f = dk_files[id];
  size_t cap = 256, len = 0;
  char* buf = (char*)malloc(cap);
  int c;
  while ((c = fgetc(f)) != EOF) {
    if (c == '\n') break;
    if (len + 2 >= cap) { cap *= 2; buf = (char*)realloc(buf, cap); }
    buf[len++] = (char)c;
  }
  if (len > 0 && buf[len - 1] == '\r') len--;
  buf[len] = '\0';
  dk_str_t res = { buf, (int64_t)len, NULL };
  return res;
}

static inline dk_str_t dk_io_file_read_chunk(int64_t id, int64_t max_bytes) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_files[id] || max_bytes <= 0) return dk_str_from_cstr("");
  char* buf = (char*)malloc((size_t)max_bytes + 1);
  size_t n = fread(buf, 1, (size_t)max_bytes, dk_files[id]);
  buf[n] = '\0';
  dk_str_t res = { buf, (int64_t)n, NULL };
  return res;
}

static inline int64_t dk_io_file_write_str(int64_t id, dk_str_t data) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_files[id]) return -1;
  if (data.len <= 0) return 0;
  size_t n = fwrite(data.data, 1, (size_t)data.len, dk_files[id]);
  return (int64_t)n;
}

static inline void dk_io_file_flush(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_files[id]) return;
  fflush(dk_files[id]);
}

static inline bool dk_io_file_eof(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_files[id]) return true;
  return feof(dk_files[id]) != 0;
}

static inline int64_t dk_io_file_size(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  struct stat st;
  int rc = stat(cp, &st);
  free(cp);
  return rc == 0 ? (int64_t)st.st_size : -1;
}

static inline bool dk_io_is_dir(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  struct stat st;
  int rc = stat(cp, &st);
  free(cp);
  return rc == 0 && S_ISDIR(st.st_mode);
}

static inline bool dk_io_is_file(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  struct stat st;
  int rc = stat(cp, &st);
  free(cp);
  return rc == 0 && S_ISREG(st.st_mode);
}

static inline bool dk_io_rename_file(dk_str_t old_path, dk_str_t new_path) {
  char* a = dk_cstr_dup(old_path);
  char* b = dk_cstr_dup(new_path);
  int rc = rename(a, b);
  free(a);
  free(b);
  return rc == 0;
}

static inline bool dk_io_remove_dir(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  int rc = rmdir(cp);
  free(cp);
  return rc == 0;
}

static inline dk_str_t dk_io_temp_dir(void) {
  const char* t = getenv("TMPDIR");
  if (!t || !t[0]) t = "/tmp";
  return dk_str_from_cstr(t);
}

/* ============================================================================
 * dedukt.sys — Sleep, Environment Mutation, PID & Piped Subprocesses
 * ============================================================================ */

static inline void dk_sys_sleep_ms(int64_t ms) {
  if (ms <= 0) return;
  struct timespec ts;
  ts.tv_sec = (time_t)(ms / 1000);
  ts.tv_nsec = (long)((ms % 1000) * 1000000L);
  nanosleep(&ts, NULL);
}

static inline bool dk_sys_env_set(dk_str_t key, dk_str_t val) {
  char* ck = dk_cstr_dup(key);
  char* cv = dk_cstr_dup(val);
  int rc = setenv(ck, cv, 1);
  free(ck);
  free(cv);
  return rc == 0;
}

static inline int64_t dk_sys_pid(void) {
  return (int64_t)getpid();
}

static inline dk_str_t dk_sys_exec_pipe(dk_str_t cmd, dk_list_str_t argv, dk_str_t stdin_data) {
  int in_pfd[2], out_pfd[2];
  if (pipe(in_pfd) != 0) return dk_str_from_cstr("");
  if (pipe(out_pfd) != 0) { close(in_pfd[0]); close(in_pfd[1]); return dk_str_from_cstr(""); }
  char** cargv = (char**)malloc((size_t)(argv.len + 2) * sizeof(char*));
  cargv[0] = dk_cstr_dup(cmd);
  for (int64_t i = 0; i < argv.len; i++) cargv[i + 1] = dk_cstr_dup(argv.data[i]);
  cargv[argv.len + 1] = NULL;
  pid_t pid = fork();
  if (pid < 0) {
    close(in_pfd[0]); close(in_pfd[1]); close(out_pfd[0]); close(out_pfd[1]);
    for (int64_t i = 0; i <= argv.len; i++) free(cargv[i]);
    free(cargv);
    return dk_str_from_cstr("");
  }
  if (pid == 0) {
    close(in_pfd[1]);
    close(out_pfd[0]);
    dup2(in_pfd[0], STDIN_FILENO);
    dup2(out_pfd[1], STDOUT_FILENO);
    close(in_pfd[0]);
    close(out_pfd[1]);
    execvp(cargv[0], cargv);
    _exit(127);
  }
  close(in_pfd[0]);
  close(out_pfd[1]);
  for (int64_t i = 0; i <= argv.len; i++) free(cargv[i]);
  free(cargv);
  if (stdin_data.len > 0) {
    size_t sent = 0;
    while (sent < (size_t)stdin_data.len) {
      ssize_t w = write(in_pfd[1], stdin_data.data + sent, (size_t)stdin_data.len - sent);
      if (w <= 0) break;
      sent += (size_t)w;
    }
  }
  close(in_pfd[1]);
  size_t cap = 4096, len = 0;
  char* buf = (char*)malloc(cap);
  for (;;) {
    if (len + 2048 >= cap) { cap *= 2; buf = (char*)realloc(buf, cap); }
    ssize_t n = read(out_pfd[0], buf + len, cap - len - 1);
    if (n <= 0) break;
    len += (size_t)n;
  }
  close(out_pfd[0]);
  int status = 0;
  waitpid(pid, &status, 0);
  buf[len] = '\0';
  dk_str_t res = { buf, (int64_t)len, NULL };
  return res;
}

/* ============================================================================
 * dedukt.net — POSIX TCP/UDP Sockets, DNS Resolution & HTTP/1.1 GET
 * ============================================================================ */

static inline int64_t dk_net_tcp_listen(dk_str_t host, int64_t port) {
  int fd = socket(AF_INET, SOCK_STREAM, 0);
  if (fd < 0) return -1;
  int opt = 1;
  setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
  struct sockaddr_in addr;
  memset(&addr, 0, sizeof(addr));
  addr.sin_family = AF_INET;
  addr.sin_port = htons((uint16_t)port);
  char* ch = dk_cstr_dup(host);
  if (!ch[0] || strcmp(ch, "0.0.0.0") == 0) {
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
  } else if (strcmp(ch, "localhost") == 0) {
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  } else if (inet_pton(AF_INET, ch, &addr.sin_addr) <= 0) {
    free(ch);
    close(fd);
    return -1;
  }
  free(ch);
  if (bind(fd, (struct sockaddr*)&addr, sizeof(addr)) < 0) { close(fd); return -1; }
  if (listen(fd, 64) < 0) { close(fd); return -1; }
  return (int64_t)fd;
}

static inline int64_t dk_net_tcp_local_port(int64_t fd) {
  if (fd < 0) return -1;
  struct sockaddr_in addr;
  socklen_t len = sizeof(addr);
  if (getsockname((int)fd, (struct sockaddr*)&addr, &len) != 0) return -1;
  return (int64_t)ntohs(addr.sin_port);
}

static inline int64_t dk_net_tcp_accept(int64_t server_fd) {
  if (server_fd < 0) return -1;
  struct sockaddr_in caddr;
  socklen_t clen = sizeof(caddr);
  int cfd = accept((int)server_fd, (struct sockaddr*)&caddr, &clen);
  return cfd >= 0 ? (int64_t)cfd : -1;
}

static inline int64_t dk_net_tcp_connect(dk_str_t host, int64_t port) {
  char* ch = dk_cstr_dup(host);
  char port_buf[32];
  snprintf(port_buf, sizeof(port_buf), "%" PRId64, port);
  struct addrinfo hints, *res = NULL;
  memset(&hints, 0, sizeof(hints));
  hints.ai_family = AF_INET;
  hints.ai_socktype = SOCK_STREAM;
  int rc = getaddrinfo(ch, port_buf, &hints, &res);
  free(ch);
  if (rc != 0 || !res) return -1;
  int fd = socket(res->ai_family, res->ai_socktype, res->ai_protocol);
  if (fd < 0) { freeaddrinfo(res); return -1; }
  if (connect(fd, res->ai_addr, res->ai_addrlen) < 0) {
    close(fd);
    freeaddrinfo(res);
    return -1;
  }
  freeaddrinfo(res);
  return (int64_t)fd;
}

static inline int64_t dk_net_tcp_send(int64_t fd, dk_str_t data) {
  if (fd < 0) return -1;
  if (data.len <= 0) return 0;
  size_t total = 0;
  while (total < (size_t)data.len) {
    ssize_t n = send((int)fd, data.data + total, (size_t)data.len - total, 0);
    if (n <= 0) return total > 0 ? (int64_t)total : -1;
    total += (size_t)n;
  }
  return (int64_t)total;
}

static inline dk_str_t dk_net_tcp_recv(int64_t fd, int64_t max_bytes) {
  if (fd < 0 || max_bytes <= 0) return dk_str_from_cstr("");
  char* buf = (char*)malloc((size_t)max_bytes + 1);
  ssize_t n = recv((int)fd, buf, (size_t)max_bytes, 0);
  if (n <= 0) { free(buf); return dk_str_from_cstr(""); }
  buf[n] = '\0';
  dk_str_t res = { buf, (int64_t)n, NULL };
  return res;
}

static inline void dk_net_tcp_close(int64_t fd) {
  if (fd >= 0) close((int)fd);
}

static inline int64_t dk_net_udp_bind(dk_str_t host, int64_t port) {
  int fd = socket(AF_INET, SOCK_DGRAM, 0);
  if (fd < 0) return -1;
  int opt = 1;
  setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));
  struct sockaddr_in addr;
  memset(&addr, 0, sizeof(addr));
  addr.sin_family = AF_INET;
  addr.sin_port = htons((uint16_t)port);
  char* ch = dk_cstr_dup(host);
  if (!ch[0] || strcmp(ch, "0.0.0.0") == 0) {
    addr.sin_addr.s_addr = htonl(INADDR_ANY);
  } else if (strcmp(ch, "localhost") == 0) {
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  } else if (inet_pton(AF_INET, ch, &addr.sin_addr) <= 0) {
    free(ch); close(fd); return -1;
  }
  free(ch);
  if (bind(fd, (struct sockaddr*)&addr, sizeof(addr)) < 0) { close(fd); return -1; }
  return (int64_t)fd;
}

static inline int64_t dk_net_udp_send_to(int64_t fd, dk_str_t host, int64_t port, dk_str_t data) {
  if (fd < 0) return -1;
  struct sockaddr_in addr;
  memset(&addr, 0, sizeof(addr));
  addr.sin_family = AF_INET;
  addr.sin_port = htons((uint16_t)port);
  char* ch = dk_cstr_dup(host);
  if (strcmp(ch, "localhost") == 0) {
    addr.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
  } else if (inet_pton(AF_INET, ch, &addr.sin_addr) <= 0) {
    free(ch); return -1;
  }
  free(ch);
  ssize_t n = sendto((int)fd, data.data, (size_t)data.len, 0, (struct sockaddr*)&addr, sizeof(addr));
  return n >= 0 ? (int64_t)n : -1;
}

static inline dk_str_t dk_net_udp_recv(int64_t fd, int64_t max_bytes) {
  if (fd < 0 || max_bytes <= 0) return dk_str_from_cstr("");
  char* buf = (char*)malloc((size_t)max_bytes + 1);
  ssize_t n = recvfrom((int)fd, buf, (size_t)max_bytes, 0, NULL, NULL);
  if (n <= 0) { free(buf); return dk_str_from_cstr(""); }
  buf[n] = '\0';
  dk_str_t res = { buf, (int64_t)n, NULL };
  return res;
}

static inline void dk_net_udp_close(int64_t fd) {
  if (fd >= 0) close((int)fd);
}

static inline dk_str_t dk_net_dns_resolve(dk_str_t hostname) {
  char* ch = dk_cstr_dup(hostname);
  struct addrinfo hints, *res = NULL;
  memset(&hints, 0, sizeof(hints));
  hints.ai_family = AF_INET;
  hints.ai_socktype = SOCK_STREAM;
  int rc = getaddrinfo(ch, NULL, &hints, &res);
  free(ch);
  if (rc != 0 || !res) return dk_str_from_cstr("");
  char ip[INET_ADDRSTRLEN];
  struct sockaddr_in* sin = (struct sockaddr_in*)res->ai_addr;
  const char* ok = inet_ntop(AF_INET, &sin->sin_addr, ip, sizeof(ip));
  freeaddrinfo(res);
  return ok ? dk_str_from_cstr(ip) : dk_str_from_cstr("");
}

static inline dk_str_t dk_net_http_get(dk_str_t host, int64_t port, dk_str_t path) {
  int64_t fd = dk_net_tcp_connect(host, port);
  if (fd < 0) return dk_str_from_cstr("");
  char* ch = dk_cstr_dup(host);
  char* cp = dk_cstr_dup(path);
  size_t req_cap = strlen(ch) + strlen(cp) + 128;
  char* req = (char*)malloc(req_cap);
  int req_len = snprintf(req, req_cap,
    "GET %s HTTP/1.1\r\nHost: %s:%" PRId64 "\r\nConnection: close\r\nUser-Agent: DeduKt/0.9.6\r\n\r\n",
    cp[0] ? cp : "/", ch, port);
  free(ch);
  free(cp);
  dk_str_t req_s = { req, (int64_t)req_len, NULL };
  dk_net_tcp_send(fd, req_s);
  free(req);
  size_t cap = 4096, len = 0;
  char* buf = (char*)malloc(cap);
  for (;;) {
    if (len + 2048 >= cap) { cap *= 2; buf = (char*)realloc(buf, cap); }
    ssize_t n = recv((int)fd, buf + len, cap - len - 1, 0);
    if (n <= 0) break;
    len += (size_t)n;
  }
  close((int)fd);
  buf[len] = '\0';
  dk_str_t res = { buf, (int64_t)len, NULL };
  return res;
}

/* ============================================================================
 * dedukt.ffi — Dynamic Libraries (dlopen/dlsym), Raw Pointers & Hardware FD I/O
 * ============================================================================ */

static void* dk_dl_handles[DK_MAX_HANDLES];
static int64_t dk_next_dl = 1;

static inline int64_t dk_ffi_dl_open(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  void* h = dlopen(cp[0] ? cp : NULL, RTLD_LAZY);
  free(cp);
  if (!h) return 0;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = 0;
  for (int64_t i = 1; i < DK_MAX_HANDLES; i++) {
    int64_t idx = ((dk_next_dl - 1 + i - 1) % (DK_MAX_HANDLES - 1)) + 1;
    if (!dk_dl_handles[idx]) {
      dk_dl_handles[idx] = h;
      dk_next_dl = (idx % (DK_MAX_HANDLES - 1)) + 1;
      id = idx;
      break;
    }
  }
  pthread_mutex_unlock(&dk_handle_mu);
  if (id == 0) dlclose(h);
  return id;
}

static inline int64_t dk_ffi_dl_sym(int64_t handle, dk_str_t name) {
  if (handle <= 0 || handle >= DK_MAX_HANDLES || !dk_dl_handles[handle]) return 0;
  char* cn = dk_cstr_dup(name);
  void* sym = dlsym(dk_dl_handles[handle], cn);
  free(cn);
  return (int64_t)(intptr_t)sym;
}

static inline void dk_ffi_dl_close(int64_t handle) {
  if (handle <= 0 || handle >= DK_MAX_HANDLES) return;
  pthread_mutex_lock(&dk_handle_mu);
  void* h = dk_dl_handles[handle];
  dk_dl_handles[handle] = NULL;
  pthread_mutex_unlock(&dk_handle_mu);
  if (h) dlclose(h);
}

static inline dk_str_t dk_ffi_dl_error(void) {
  const char* e = dlerror();
  return dk_str_from_cstr(e ? e : "");
}

static inline double dk_ffi_call_f64_1(int64_t fn_ptr, double a) {
  if (!fn_ptr) return 0.0;
  double (*fn)(double) = (double (*)(double))(intptr_t)fn_ptr;
  return fn(a);
}

static inline int64_t dk_ffi_call_i64_1(int64_t fn_ptr, int64_t a) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t) = (int64_t (*)(int64_t))(intptr_t)fn_ptr;
  return fn(a);
}

static inline int64_t dk_ffi_call_i64_2(int64_t fn_ptr, int64_t a, int64_t b) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t) = (int64_t (*)(int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b);
}

static inline int64_t dk_ffi_call_i64_0(int64_t fn_ptr) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(void) = (int64_t (*)(void))(intptr_t)fn_ptr;
  return fn();
}

static inline int64_t dk_ffi_call_i64_3(int64_t fn_ptr, int64_t a, int64_t b, int64_t c) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t, int64_t) = (int64_t (*)(int64_t, int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b, c);
}

static inline int64_t dk_ffi_call_i64_4(int64_t fn_ptr, int64_t a, int64_t b, int64_t c, int64_t d) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t, int64_t, int64_t) = (int64_t (*)(int64_t, int64_t, int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b, c, d);
}

static inline int64_t dk_ffi_call_i64_5(int64_t fn_ptr, int64_t a, int64_t b, int64_t c, int64_t d, int64_t e) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t, int64_t, int64_t, int64_t) = (int64_t (*)(int64_t, int64_t, int64_t, int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b, c, d, e);
}

static inline int64_t dk_ffi_call_i64_6(int64_t fn_ptr, int64_t a, int64_t b, int64_t c, int64_t d, int64_t e, int64_t f) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t, int64_t, int64_t, int64_t, int64_t) = (int64_t (*)(int64_t, int64_t, int64_t, int64_t, int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b, c, d, e, f);
}

static inline int64_t dk_ffi_call_i64_7(int64_t fn_ptr, int64_t a, int64_t b, int64_t c, int64_t d, int64_t e, int64_t f, int64_t g) {
  if (!fn_ptr) return 0;
  int64_t (*fn)(int64_t, int64_t, int64_t, int64_t, int64_t, int64_t, int64_t) = (int64_t (*)(int64_t, int64_t, int64_t, int64_t, int64_t, int64_t, int64_t))(intptr_t)fn_ptr;
  return fn(a, b, c, d, e, f, g);
}

static inline int64_t dk_ffi_ptr_of_str(dk_str_t s) {
  return (int64_t)(intptr_t)(s.data ? s.data : "");
}

static inline int64_t dk_ffi_ptr_of_list_f64(dk_list_f64_t xs) {
  return (int64_t)(intptr_t)xs.data;
}

static inline int64_t dk_ffi_ptr_of_list_i64(dk_list_i64_t xs) {
  return (int64_t)(intptr_t)xs.data;
}

static inline dk_str_t dk_ffi_cstr_to_str(int64_t ptr) {
  if (!ptr) return dk_str_from_cstr("");
  return dk_str_from_cstr((const char*)(intptr_t)ptr);
}

static inline dk_str_t dk_ffi_cstr_to_str_len(int64_t ptr, int64_t len) {
  if (!ptr || len <= 0) return dk_str_from_cstr("");
  return dk_str_from_len((const char*)(intptr_t)ptr, (size_t)len);
}

static inline int64_t dk_ffi_ptr_alloc(int64_t bytes) {
  if (bytes <= 0) return 0;
  void* p = calloc(1, (size_t)bytes);
  return (int64_t)(intptr_t)p;
}

static inline void dk_ffi_ptr_free(int64_t ptr) {
  if (ptr) free((void*)(intptr_t)ptr);
}

static inline int64_t dk_ffi_ptr_read_u8(int64_t ptr, int64_t offset) {
  if (!ptr || offset < 0) return 0;
  return (int64_t)((uint8_t*)(intptr_t)ptr)[offset];
}

static inline void dk_ffi_ptr_write_u8(int64_t ptr, int64_t offset, int64_t val) {
  if (!ptr || offset < 0) return;
  ((uint8_t*)(intptr_t)ptr)[offset] = (uint8_t)(val & 0xFF);
}

static inline int64_t dk_ffi_ptr_read_i32(int64_t ptr, int64_t offset) {
  if (!ptr || offset < 0) return 0;
  int32_t v = 0;
  memcpy(&v, ((uint8_t*)(intptr_t)ptr) + offset, sizeof(int32_t));
  return (int64_t)v;
}

static inline void dk_ffi_ptr_write_i32(int64_t ptr, int64_t offset, int64_t val) {
  if (!ptr || offset < 0) return;
  int32_t v = (int32_t)val;
  memcpy(((uint8_t*)(intptr_t)ptr) + offset, &v, sizeof(int32_t));
}

static inline int64_t dk_ffi_ptr_read_i64(int64_t ptr, int64_t offset) {
  if (!ptr || offset < 0) return 0;
  int64_t v = 0;
  memcpy(&v, ((uint8_t*)(intptr_t)ptr) + offset, sizeof(int64_t));
  return v;
}

static inline void dk_ffi_ptr_write_i64(int64_t ptr, int64_t offset, int64_t val) {
  if (!ptr || offset < 0) return;
  memcpy(((uint8_t*)(intptr_t)ptr) + offset, &val, sizeof(int64_t));
}

static inline double dk_ffi_ptr_read_f64(int64_t ptr, int64_t offset) {
  if (!ptr || offset < 0) return 0.0;
  double v = 0.0;
  memcpy(&v, ((uint8_t*)(intptr_t)ptr) + offset, sizeof(double));
  return v;
}

static inline void dk_ffi_ptr_write_f64(int64_t ptr, int64_t offset, double val) {
  if (!ptr || offset < 0) return;
  memcpy(((uint8_t*)(intptr_t)ptr) + offset, &val, sizeof(double));
}

static inline void dk_ffi_ptr_copy(int64_t dst, int64_t src, int64_t bytes) {
  if (!dst || !src || bytes <= 0) return;
  memmove((void*)(intptr_t)dst, (const void*)(intptr_t)src, (size_t)bytes);
}

static inline int64_t dk_ffi_fd_open(dk_str_t path, int64_t flags, int64_t mode) {
  char* cp = dk_cstr_dup(path);
  int oflags = 0;
  int acc = (int)(flags & 3);
  if (acc == 0) oflags = O_RDONLY;
  else if (acc == 1) oflags = O_WRONLY;
  else oflags = O_RDWR;
  if (flags & 4) oflags |= O_CREAT;
  if (flags & 8) oflags |= O_TRUNC;
  if (flags & 16) oflags |= O_APPEND;
  if (flags & 32) oflags |= O_NONBLOCK;
  int fd = open(cp, oflags, (mode_t)(mode > 0 ? mode : 0644));
  free(cp);
  return fd >= 0 ? (int64_t)fd : -1;
}

static inline void dk_ffi_fd_close(int64_t fd) {
  if (fd >= 0) close((int)fd);
}

static inline dk_str_t dk_ffi_fd_read(int64_t fd, int64_t max_bytes) {
  if (fd < 0 || max_bytes <= 0) return dk_str_from_cstr("");
  char* buf = (char*)malloc((size_t)max_bytes + 1);
  ssize_t n = read((int)fd, buf, (size_t)max_bytes);
  if (n <= 0) { free(buf); return dk_str_from_cstr(""); }
  buf[n] = '\0';
  dk_str_t res = { buf, (int64_t)n, NULL };
  return res;
}

static inline int64_t dk_ffi_fd_write(int64_t fd, dk_str_t data) {
  if (fd < 0) return -1;
  if (data.len <= 0) return 0;
  ssize_t n = write((int)fd, data.data, (size_t)data.len);
  return n >= 0 ? (int64_t)n : -1;
}

static inline int64_t dk_ffi_fd_seek(int64_t fd, int64_t offset, int64_t whence) {
  if (fd < 0) return -1;
  int w = SEEK_SET;
  if (whence == 1) w = SEEK_CUR;
  else if (whence == 2) w = SEEK_END;
  off_t pos = lseek((int)fd, (off_t)offset, w);
  return pos >= 0 ? (int64_t)pos : -1;
}

static inline int64_t dk_ffi_fd_ioctl(int64_t fd, int64_t req, int64_t arg_ptr) {
  if (fd < 0) return -1;
  return (int64_t)ioctl((int)fd, (unsigned long)req, (void*)(intptr_t)arg_ptr);
}

/* ============================================================================
 * dedukt.gui — Native Window & Software Pixel Framebuffer (SDL2 runtime dlopen + Headless Fallback)
 * ============================================================================ */

typedef struct {
  int64_t width;
  int64_t height;
  uint32_t* pixels;
  bool open;
  bool has_sdl;
  int64_t last_key;
  int64_t mouse_x;
  int64_t mouse_y;
  void* sdl_lib;
  void* sdl_win;
  void* sdl_ren;
  void* sdl_tex;
} dk_gui_window_t;

static dk_gui_window_t* dk_gui_windows[DK_MAX_HANDLES];
static int64_t dk_next_gui = 1;

static inline int64_t dk_gui_create_window(dk_str_t title, int64_t width, int64_t height) {
  if (width <= 0 || height <= 0 || width > 8192 || height > 8192) return 0;
  dk_gui_window_t* w = (dk_gui_window_t*)calloc(1, sizeof(dk_gui_window_t));
  w->width = width;
  w->height = height;
  w->pixels = (uint32_t*)calloc((size_t)(width * height), sizeof(uint32_t));
  w->open = true;
  /* Attempt runtime-loaded SDL2 window if a display server is present */
  const char* disp = getenv("DISPLAY");
  const char* wdisp = getenv("WAYLAND_DISPLAY");
  if ((disp && disp[0]) || (wdisp && wdisp[0])) {
    void* lib = dlopen("libSDL2-2.0.so.0", RTLD_LAZY);
    if (lib) {
      int (*sdl_init)(uint32_t) = (int (*)(uint32_t))dlsym(lib, "SDL_Init");
      void* (*sdl_create_win)(const char*, int, int, int, int, uint32_t) =
          (void* (*)(const char*, int, int, int, int, uint32_t))dlsym(lib, "SDL_CreateWindow");
      void* (*sdl_create_ren)(void*, int, uint32_t) =
          (void* (*)(void*, int, uint32_t))dlsym(lib, "SDL_CreateRenderer");
      void* (*sdl_create_tex)(void*, uint32_t, int, int, int) =
          (void* (*)(void*, uint32_t, int, int, int))dlsym(lib, "SDL_CreateTexture");
      if (sdl_init && sdl_create_win && sdl_create_ren && sdl_create_tex && sdl_init(0x00000020u) == 0) {
        char* ct = dk_cstr_dup(title);
        void* sw = sdl_create_win(ct, 0x1FFF0000, 0x1FFF0000, (int)width, (int)height, 0x00000004u);
        free(ct);
        if (sw) {
          void* sr = sdl_create_ren(sw, -1, 0x00000002u);
          void* st = sr ? sdl_create_tex(sr, 0x16362004u, 1, (int)width, (int)height) : NULL;
          if (sr && st) {
            w->sdl_lib = lib;
            w->sdl_win = sw;
            w->sdl_ren = sr;
            w->sdl_tex = st;
            w->has_sdl = true;
          }
        }
      }
      if (!w->has_sdl) dlclose(lib);
    }
  }
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = 0;
  for (int64_t i = 1; i < DK_MAX_HANDLES; i++) {
    int64_t idx = ((dk_next_gui - 1 + i - 1) % (DK_MAX_HANDLES - 1)) + 1;
    if (!dk_gui_windows[idx]) {
      dk_gui_windows[idx] = w;
      dk_next_gui = (idx % (DK_MAX_HANDLES - 1)) + 1;
      id = idx;
      break;
    }
  }
  pthread_mutex_unlock(&dk_handle_mu);
  if (id == 0) { free(w->pixels); free(w); }
  return id;
}

static inline void dk_gui_destroy_window(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES) return;
  pthread_mutex_lock(&dk_handle_mu);
  dk_gui_window_t* w = dk_gui_windows[id];
  dk_gui_windows[id] = NULL;
  pthread_mutex_unlock(&dk_handle_mu);
  if (!w) return;
  if (w->has_sdl && w->sdl_lib) {
    void (*dt)(void*) = (void (*)(void*))dlsym(w->sdl_lib, "SDL_DestroyTexture");
    void (*dr)(void*) = (void (*)(void*))dlsym(w->sdl_lib, "SDL_DestroyRenderer");
    void (*dw)(void*) = (void (*)(void*))dlsym(w->sdl_lib, "SDL_DestroyWindow");
    if (dt && w->sdl_tex) dt(w->sdl_tex);
    if (dr && w->sdl_ren) dr(w->sdl_ren);
    if (dw && w->sdl_win) dw(w->sdl_win);
    dlclose(w->sdl_lib);
  }
  free(w->pixels);
  free(w);
}

static inline bool dk_gui_is_open(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return false;
  return dk_gui_windows[id]->open;
}

static inline int64_t dk_gui_poll_event(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 1;
  dk_gui_window_t* w = dk_gui_windows[id];
  if (!w->has_sdl || !w->sdl_lib) return 0;
  int (*poll)(void*) = (int (*)(void*))dlsym(w->sdl_lib, "SDL_PollEvent");
  if (!poll) return 0;
  unsigned char ev[64];
  memset(ev, 0, sizeof(ev));
  if (!poll(ev)) return 0;
  uint32_t type = 0;
  memcpy(&type, ev, sizeof(uint32_t));
  if (type == 0x100u) { w->open = false; return 1; } /* SDL_QUIT */
  if (type == 0x300u) { /* SDL_KEYDOWN */
    int32_t sym = 0;
    memcpy(&sym, ev + 20, sizeof(int32_t));
    w->last_key = (int64_t)sym;
    return 2;
  }
  if (type == 0x400u) { /* SDL_MOUSEMOTION */
    int32_t mx = 0, my = 0;
    memcpy(&mx, ev + 20, sizeof(int32_t));
    memcpy(&my, ev + 24, sizeof(int32_t));
    w->mouse_x = mx; w->mouse_y = my;
    return 3;
  }
  if (type == 0x401u) { /* SDL_MOUSEBUTTONDOWN */
    int32_t mx = 0, my = 0;
    memcpy(&mx, ev + 20, sizeof(int32_t));
    memcpy(&my, ev + 24, sizeof(int32_t));
    w->mouse_x = mx; w->mouse_y = my;
    return 4;
  }
  return 0;
}

static inline int64_t dk_gui_last_key(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  return dk_gui_windows[id]->last_key;
}

static inline int64_t dk_gui_mouse_x(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  return dk_gui_windows[id]->mouse_x;
}

static inline int64_t dk_gui_mouse_y(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  return dk_gui_windows[id]->mouse_y;
}

static inline void dk_gui_clear(int64_t id, int64_t rgb) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return;
  dk_gui_window_t* w = dk_gui_windows[id];
  uint32_t c = 0xFF000000u | ((uint32_t)rgb & 0x00FFFFFFu);
  int64_t total = w->width * w->height;
  for (int64_t i = 0; i < total; i++) w->pixels[i] = c;
}

static inline void dk_gui_set_pixel(int64_t id, int64_t x, int64_t y, int64_t rgb) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return;
  dk_gui_window_t* w = dk_gui_windows[id];
  if (x < 0 || y < 0 || x >= w->width || y >= w->height) return;
  w->pixels[y * w->width + x] = 0xFF000000u | ((uint32_t)rgb & 0x00FFFFFFu);
}

static inline int64_t dk_gui_get_pixel(int64_t id, int64_t x, int64_t y) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  dk_gui_window_t* w = dk_gui_windows[id];
  if (x < 0 || y < 0 || x >= w->width || y >= w->height) return 0;
  return (int64_t)(w->pixels[y * w->width + x] & 0x00FFFFFFu);
}

static inline void dk_gui_fill_rect(int64_t id, int64_t x, int64_t y, int64_t rw, int64_t rh, int64_t rgb) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return;
  dk_gui_window_t* w = dk_gui_windows[id];
  uint32_t c = 0xFF000000u | ((uint32_t)rgb & 0x00FFFFFFu);
  int64_t x0 = x < 0 ? 0 : x;
  int64_t y0 = y < 0 ? 0 : y;
  int64_t x1 = x + rw > w->width ? w->width : x + rw;
  int64_t y1 = y + rh > w->height ? w->height : y + rh;
  for (int64_t py = y0; py < y1; py++) {
    for (int64_t px = x0; px < x1; px++) {
      w->pixels[py * w->width + px] = c;
    }
  }
}

static inline void dk_gui_draw_line(int64_t id, int64_t x0, int64_t y0, int64_t x1, int64_t y1, int64_t rgb) {
  int64_t dx = x1 > x0 ? (x1 - x0) : (x0 - x1);
  int64_t sx = x0 < x1 ? 1 : -1;
  int64_t dy = -(y1 > y0 ? (y1 - y0) : (y0 - y1));
  int64_t sy = y0 < y1 ? 1 : -1;
  int64_t err = dx + dy;
  for (;;) {
    dk_gui_set_pixel(id, x0, y0, rgb);
    if (x0 == x1 && y0 == y1) break;
    int64_t e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

static inline void dk_gui_draw_circle(int64_t id, int64_t cx, int64_t cy, int64_t r, int64_t rgb) {
  if (r < 0) return;
  int64_t x = r, y = 0, err = 1 - x;
  while (x >= y) {
    dk_gui_set_pixel(id, cx + x, cy + y, rgb);
    dk_gui_set_pixel(id, cx + y, cy + x, rgb);
    dk_gui_set_pixel(id, cx - y, cy + x, rgb);
    dk_gui_set_pixel(id, cx - x, cy + y, rgb);
    dk_gui_set_pixel(id, cx - x, cy - y, rgb);
    dk_gui_set_pixel(id, cx - y, cy - x, rgb);
    dk_gui_set_pixel(id, cx + y, cy - x, rgb);
    dk_gui_set_pixel(id, cx + x, cy - y, rgb);
    y++;
    if (err < 0) { err += 2 * y + 1; }
    else { x--; err += 2 * (y - x + 1); }
  }
}

static inline void dk_gui_present(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return;
  dk_gui_window_t* w = dk_gui_windows[id];
  if (!w->has_sdl || !w->sdl_lib) return;
  int (*upd)(void*, const void*, const void*, int) =
      (int (*)(void*, const void*, const void*, int))dlsym(w->sdl_lib, "SDL_UpdateTexture");
  int (*clr)(void*) = (int (*)(void*))dlsym(w->sdl_lib, "SDL_RenderClear");
  int (*cpy)(void*, void*, const void*, const void*) =
      (int (*)(void*, void*, const void*, const void*))dlsym(w->sdl_lib, "SDL_RenderCopy");
  void (*prs)(void*) = (void (*)(void*))dlsym(w->sdl_lib, "SDL_RenderPresent");
  if (upd) upd(w->sdl_tex, NULL, w->pixels, (int)(w->width * 4));
  if (clr) clr(w->sdl_ren);
  if (cpy) cpy(w->sdl_ren, w->sdl_tex, NULL, NULL);
  if (prs) prs(w->sdl_ren);
}

static inline bool dk_gui_save_ppm(int64_t id, dk_str_t path) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return false;
  dk_gui_window_t* w = dk_gui_windows[id];
  char* cp = dk_cstr_dup(path);
  FILE* f = fopen(cp, "wb");
  free(cp);
  if (!f) return false;
  fprintf(f, "P6\n%" PRId64 " %" PRId64 "\n255\n", w->width, w->height);
  int64_t total = w->width * w->height;
  for (int64_t i = 0; i < total; i++) {
    uint32_t c = w->pixels[i];
    unsigned char rgb[3] = {
      (unsigned char)((c >> 16) & 0xFFu),
      (unsigned char)((c >> 8) & 0xFFu),
      (unsigned char)(c & 0xFFu)
    };
    fwrite(rgb, 1, 3, f);
  }
  fclose(f);
  return true;
}

static inline dk_str_t dk_gui_backend(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return dk_str_from_cstr("none");
  return dk_str_from_cstr(dk_gui_windows[id]->has_sdl ? "sdl2" : "headless-framebuffer");
}

/* ============================================================================
 * dedukt.sync — RwLock, CondVar & Barrier (POSIX Pthreads)
 * ============================================================================ */

typedef struct {
  pthread_rwlock_t rw;
  int64_t val;
} dk_rwlock_t;

static dk_rwlock_t* dk_rwlocks[DK_MAX_HANDLES];
static int64_t dk_next_rwlock = 1;

static inline int64_t dk_rwlock_new(int64_t init_val) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_rwlock < DK_MAX_HANDLES ? dk_next_rwlock++ : 0;
  if (id > 0) {
    dk_rwlock_t* r = (dk_rwlock_t*)malloc(sizeof(dk_rwlock_t));
    pthread_rwlock_init(&r->rw, NULL);
    r->val = init_val;
    dk_rwlocks[id] = r;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline int64_t dk_rwlock_read(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_rwlocks[id]) return 0;
  pthread_rwlock_rdlock(&dk_rwlocks[id]->rw);
  int64_t v = dk_rwlocks[id]->val;
  pthread_rwlock_unlock(&dk_rwlocks[id]->rw);
  return v;
}

static inline void dk_rwlock_write(int64_t id, int64_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_rwlocks[id]) return;
  pthread_rwlock_wrlock(&dk_rwlocks[id]->rw);
  dk_rwlocks[id]->val = val;
  pthread_rwlock_unlock(&dk_rwlocks[id]->rw);
}

static inline void dk_rwlock_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_rwlocks[id]) return;
  pthread_rwlock_destroy(&dk_rwlocks[id]->rw);
  free(dk_rwlocks[id]);
  dk_rwlocks[id] = NULL;
}

typedef struct {
  pthread_mutex_t mu;
  pthread_cond_t cv;
  int64_t seq;
} dk_cond_t;

static dk_cond_t* dk_conds[DK_MAX_HANDLES];
static int64_t dk_next_cond = 1;

static inline int64_t dk_cond_new(void) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_cond < DK_MAX_HANDLES ? dk_next_cond++ : 0;
  if (id > 0) {
    dk_cond_t* c = (dk_cond_t*)malloc(sizeof(dk_cond_t));
    pthread_mutex_init(&c->mu, NULL);
    pthread_cond_init(&c->cv, NULL);
    c->seq = 0;
    dk_conds[id] = c;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_cond_signal(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_conds[id]) return;
  pthread_mutex_lock(&dk_conds[id]->mu);
  dk_conds[id]->seq++;
  pthread_cond_signal(&dk_conds[id]->cv);
  pthread_mutex_unlock(&dk_conds[id]->mu);
}

static inline void dk_cond_broadcast(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_conds[id]) return;
  pthread_mutex_lock(&dk_conds[id]->mu);
  dk_conds[id]->seq++;
  pthread_cond_broadcast(&dk_conds[id]->cv);
  pthread_mutex_unlock(&dk_conds[id]->mu);
}

static inline int64_t dk_cond_wait_flag(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_conds[id]) return 0;
  pthread_mutex_lock(&dk_conds[id]->mu);
  while (dk_conds[id]->seq == 0) {
    pthread_cond_wait(&dk_conds[id]->cv, &dk_conds[id]->mu);
  }
  int64_t s = dk_conds[id]->seq;
  pthread_mutex_unlock(&dk_conds[id]->mu);
  return s;
}

static inline void dk_cond_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_conds[id]) return;
  pthread_cond_destroy(&dk_conds[id]->cv);
  pthread_mutex_destroy(&dk_conds[id]->mu);
  free(dk_conds[id]);
  dk_conds[id] = NULL;
}

typedef struct {
  pthread_mutex_t mu;
  pthread_cond_t cv;
  int64_t target;
  int64_t waiting;
  int64_t generation;
} dk_barrier_t;

static dk_barrier_t* dk_barriers[DK_MAX_HANDLES];
static int64_t dk_next_barrier = 1;

static inline int64_t dk_barrier_new(int64_t count) {
  if (count <= 0) return 0;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_barrier < DK_MAX_HANDLES ? dk_next_barrier++ : 0;
  if (id > 0) {
    dk_barrier_t* b = (dk_barrier_t*)malloc(sizeof(dk_barrier_t));
    pthread_mutex_init(&b->mu, NULL);
    pthread_cond_init(&b->cv, NULL);
    b->target = count;
    b->waiting = 0;
    b->generation = 0;
    dk_barriers[id] = b;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline int64_t dk_barrier_wait(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_barriers[id]) return 0;
  dk_barrier_t* b = dk_barriers[id];
  pthread_mutex_lock(&b->mu);
  int64_t gen = b->generation;
  b->waiting++;
  if (b->waiting >= b->target) {
    b->waiting = 0;
    b->generation++;
    pthread_cond_broadcast(&b->cv);
    pthread_mutex_unlock(&b->mu);
    return 1;
  }
  while (b->generation == gen) {
    pthread_cond_wait(&b->cv, &b->mu);
  }
  pthread_mutex_unlock(&b->mu);
  return 0;
}

static inline void dk_barrier_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_barriers[id]) return;
  pthread_cond_destroy(&dk_barriers[id]->cv);
  pthread_mutex_destroy(&dk_barriers[id]->mu);
  free(dk_barriers[id]);
  dk_barriers[id] = NULL;
}

/* ============================================================================
 * dedukt.test — Built-In Native Test Runner & Assertions
 * ============================================================================ */

static int64_t dk_test_pass_count = 0;
static int64_t dk_test_fail_count = 0;

static inline void dk_test_reset(void) {
  dk_test_pass_count = 0;
  dk_test_fail_count = 0;
}

static inline int64_t dk_test_passed(void) { return dk_test_pass_count; }
static inline int64_t dk_test_failed(void) { return dk_test_fail_count; }

static inline bool dk_test_assert_true(bool cond, dk_str_t name) {
  char* cn = dk_cstr_dup(name);
  if (cond) {
    dk_test_pass_count++;
    printf("  [PASS] %s\n", cn);
  } else {
    dk_test_fail_count++;
    printf("  [FAIL] %s\n", cn);
  }
  free(cn);
  return cond;
}

static inline bool dk_test_assert_eq_int(int64_t actual, int64_t expected, dk_str_t name) {
  char* cn = dk_cstr_dup(name);
  bool ok = (actual == expected);
  if (ok) {
    dk_test_pass_count++;
    printf("  [PASS] %s\n", cn);
  } else {
    dk_test_fail_count++;
    printf("  [FAIL] %s (got %" PRId64 ", expected %" PRId64 ")\n", cn, actual, expected);
  }
  free(cn);
  return ok;
}

static inline bool dk_test_assert_eq_str(dk_str_t actual, dk_str_t expected, dk_str_t name) {
  char* cn = dk_cstr_dup(name);
  char* ca = dk_cstr_dup(actual);
  char* ce = dk_cstr_dup(expected);
  bool ok = (actual.len == expected.len && memcmp(ca, ce, (size_t)actual.len) == 0);
  if (ok) {
    dk_test_pass_count++;
    printf("  [PASS] %s\n", cn);
  } else {
    dk_test_fail_count++;
    printf("  [FAIL] %s (got '%s', expected '%s')\n", cn, ca, ce);
  }
  free(cn); free(ca); free(ce);
  return ok;
}

static inline bool dk_test_assert_eq_bool(bool actual, bool expected, dk_str_t name) {
  char* cn = dk_cstr_dup(name);
  bool ok = (actual == expected);
  if (ok) {
    dk_test_pass_count++;
    printf("  [PASS] %s\n", cn);
  } else {
    dk_test_fail_count++;
    printf("  [FAIL] %s (got %s, expected %s)\n", cn, actual ? "true" : "false", expected ? "true" : "false");
  }
  free(cn);
  return ok;
}

static inline bool dk_test_assert_approx(double actual, double expected, double tol, dk_str_t name) {
  char* cn = dk_cstr_dup(name);
  double diff = fabs(actual - expected);
  bool ok = (diff <= tol);
  if (ok) {
    dk_test_pass_count++;
    printf("  [PASS] %s\n", cn);
  } else {
    dk_test_fail_count++;
    printf("  [FAIL] %s (got %.9g, expected %.9g, tol %.3g)\n", cn, actual, expected, tol);
  }
  free(cn);
  return ok;
}

static inline int64_t dk_test_summary(void) {
  printf("Test summary: %" PRId64 " passed, %" PRId64 " failed\n", dk_test_pass_count, dk_test_fail_count);
  return dk_test_fail_count == 0 ? 0 : 1;
}


/* ============================================================================
 * LAYER 1: CORE LIBRARY — dedukt.string, dedukt.collections, dedukt.parse, dedukt.regex
 * ============================================================================ */

static inline dk_str_t dk_str_upper(dk_str_t s) {
  char* buf = (char*)malloc((size_t)s.len + 1);
  for (int64_t i = 0; i < s.len; i++) buf[i] = (char)toupper((unsigned char)s.data[i]);
  buf[s.len] = '\0';
  dk_str_t res = { buf, s.len, NULL };
  return res;
}

static inline dk_str_t dk_str_lower(dk_str_t s) {
  char* buf = (char*)malloc((size_t)s.len + 1);
  for (int64_t i = 0; i < s.len; i++) buf[i] = (char)tolower((unsigned char)s.data[i]);
  buf[s.len] = '\0';
  dk_str_t res = { buf, s.len, NULL };
  return res;
}

static inline bool dk_str_contains(dk_str_t s, dk_str_t sub) {
  return dk_str_index_of(s, sub) >= 0;
}

static inline int64_t dk_str_last_index_of(dk_str_t s, dk_str_t sub) {
  if (sub.len == 0) return s.len;
  if (sub.len > s.len) return -1;
  for (int64_t i = s.len - sub.len; i >= 0; i--) {
    if (memcmp(s.data + i, sub.data, (size_t)sub.len) == 0) return i;
  }
  return -1;
}

static inline dk_str_t dk_str_repeat(dk_str_t s, int64_t count) {
  if (count <= 0 || s.len <= 0) return dk_str_from_cstr("");
  int64_t total = s.len * count;
  char* buf = (char*)malloc((size_t)total + 1);
  for (int64_t i = 0; i < count; i++) memcpy(buf + i * s.len, s.data, (size_t)s.len);
  buf[total] = '\0';
  dk_str_t res = { buf, total, NULL };
  return res;
}

static inline dk_str_t dk_str_pad_left(dk_str_t s, int64_t width, dk_str_t pad) {
  if (s.len >= width || pad.len <= 0) return dk_str_from_len(s.data, s.len);
  int64_t need = width - s.len;
  char* buf = (char*)malloc((size_t)width + 1);
  char ch = pad.data[0];
  memset(buf, ch, (size_t)need);
  memcpy(buf + need, s.data, (size_t)s.len);
  buf[width] = '\0';
  dk_str_t res = { buf, width, NULL };
  return res;
}

static inline dk_str_t dk_str_pad_right(dk_str_t s, int64_t width, dk_str_t pad) {
  if (s.len >= width || pad.len <= 0) return dk_str_from_len(s.data, s.len);
  int64_t need = width - s.len;
  char* buf = (char*)malloc((size_t)width + 1);
  char ch = pad.data[0];
  memcpy(buf, s.data, (size_t)s.len);
  memset(buf + s.len, ch, (size_t)need);
  buf[width] = '\0';
  dk_str_t res = { buf, width, NULL };
  return res;
}

static inline int64_t dk_str_utf8_len(dk_str_t s) {
  int64_t count = 0;
  for (int64_t i = 0; i < s.len; i++) {
    unsigned char c = (unsigned char)s.data[i];
    if ((c & 0xC0u) != 0x80u) count++;
  }
  return count;
}

static inline int64_t dk_str_byte_at(dk_str_t s, int64_t idx) {
  if (idx < 0 || idx >= s.len) return -1;
  return (int64_t)(unsigned char)s.data[idx];
}

/* Mutable StringBuilder */
typedef struct {
  char* buf;
  int64_t len;
  int64_t cap;
} dk_sb_t;

static dk_sb_t* dk_sbs[DK_MAX_HANDLES];
static int64_t dk_next_sb = 1;

static inline int64_t dk_sb_new(void) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_sb < DK_MAX_HANDLES ? dk_next_sb++ : 0;
  if (id > 0) {
    dk_sb_t* sb = (dk_sb_t*)malloc(sizeof(dk_sb_t));
    sb->cap = 128; sb->len = 0; sb->buf = (char*)malloc((size_t)sb->cap); sb->buf[0] = '\0';
    dk_sbs[id] = sb;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_sb_append(int64_t id, dk_str_t s) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sbs[id] || s.len <= 0) return;
  dk_sb_t* sb = dk_sbs[id];
  if (sb->len + s.len + 1 > sb->cap) {
    while (sb->len + s.len + 1 > sb->cap) sb->cap *= 2;
    sb->buf = (char*)realloc(sb->buf, (size_t)sb->cap);
  }
  memcpy(sb->buf + sb->len, s.data, (size_t)s.len);
  sb->len += s.len;
  sb->buf[sb->len] = '\0';
}

static inline void dk_sb_append_int(int64_t id, int64_t v) {
  char tmp[32];
  int n = snprintf(tmp, sizeof(tmp), "%" PRId64, v);
  dk_str_t s = { tmp, (int64_t)n, NULL };
  dk_sb_append(id, s);
}

static inline int64_t dk_sb_len(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sbs[id]) return 0;
  return dk_sbs[id]->len;
}

static inline dk_str_t dk_sb_to_str(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sbs[id]) return dk_str_from_cstr("");
  return dk_str_from_len(dk_sbs[id]->buf, dk_sbs[id]->len);
}

static inline void dk_sb_clear(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sbs[id]) return;
  dk_sbs[id]->len = 0;
  dk_sbs[id]->buf[0] = '\0';
}

static inline void dk_sb_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sbs[id]) return;
  free(dk_sbs[id]->buf);
  free(dk_sbs[id]);
  dk_sbs[id] = NULL;
}

/* Open-Addressing FNV-1a HashMap (String -> String, String -> Int) & HashSet */
static inline uint64_t dk_fnv1a(const char* data, int64_t len) {
  uint64_t h = UINT64_C(14695981039346656037);
  for (int64_t i = 0; i < len; i++) {
    h ^= (uint64_t)(unsigned char)data[i];
    h *= UINT64_C(1099511628211);
  }
  return h;
}

typedef struct {
  int state; /* 0=empty, 1=occupied, 2=tombstone */
  char* key;
  int64_t klen;
  char* sval;
  int64_t vlen;
  int64_t ival;
} dk_map_slot_t;

typedef struct {
  dk_map_slot_t* slots;
  int64_t cap;
  int64_t count;
  int64_t tombstones;
} dk_map_t;

static dk_map_t* dk_maps[DK_MAX_HANDLES];
static int64_t dk_next_map = 1;

static inline dk_map_t* dk_map_alloc_table(int64_t cap) {
  dk_map_t* m = (dk_map_t*)malloc(sizeof(dk_map_t));
  m->cap = cap; m->count = 0; m->tombstones = 0;
  m->slots = (dk_map_slot_t*)calloc((size_t)cap, sizeof(dk_map_slot_t));
  return m;
}

static inline void dk_map_rehash(dk_map_t* m, int64_t new_cap) {
  dk_map_slot_t* old_slots = m->slots;
  int64_t old_cap = m->cap;
  m->slots = (dk_map_slot_t*)calloc((size_t)new_cap, sizeof(dk_map_slot_t));
  m->cap = new_cap;
  m->count = 0;
  m->tombstones = 0;
  for (int64_t i = 0; i < old_cap; i++) {
    if (old_slots[i].state == 1) {
      uint64_t h = dk_fnv1a(old_slots[i].key, old_slots[i].klen);
      int64_t idx = (int64_t)(h & (uint64_t)(new_cap - 1));
      while (m->slots[idx].state == 1) idx = (idx + 1) & (new_cap - 1);
      m->slots[idx] = old_slots[i];
      m->count++;
    }
  }
  free(old_slots);
}

static inline int64_t dk_map_new_id(void) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_map < DK_MAX_HANDLES ? dk_next_map++ : 0;
  if (id > 0) dk_maps[id] = dk_map_alloc_table(32);
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline dk_map_slot_t* dk_map_find_slot(dk_map_t* m, dk_str_t key, bool for_insert) {
  uint64_t h = dk_fnv1a(key.data, key.len);
  int64_t idx = (int64_t)(h & (uint64_t)(m->cap - 1));
  dk_map_slot_t* first_tomb = NULL;
  for (int64_t step = 0; step < m->cap; step++) {
    dk_map_slot_t* s = &m->slots[idx];
    if (s->state == 0) return for_insert ? (first_tomb ? first_tomb : s) : NULL;
    if (s->state == 2) { if (!first_tomb) first_tomb = s; }
    else if (s->klen == key.len && memcmp(s->key, key.data, (size_t)key.len) == 0) return s;
    idx = (idx + 1) & (m->cap - 1);
  }
  return for_insert ? first_tomb : NULL;
}

static inline int64_t dk_map_str_new(void) { return dk_map_new_id(); }
static inline int64_t dk_map_int_new(void) { return dk_map_new_id(); }
static inline int64_t dk_set_str_new(void) { return dk_map_new_id(); }

static inline void dk_map_str_set(int64_t id, dk_str_t key, dk_str_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return;
  dk_map_t* m = dk_maps[id];
  if ((m->count + m->tombstones + 1) * 10 >= m->cap * 7) dk_map_rehash(m, m->cap * 2);
  dk_map_slot_t* s = dk_map_find_slot(m, key, true);
  if (!s) return;
  if (s->state == 1) {
    free(s->sval);
  } else {
    if (s->state == 2) m->tombstones--;
    s->state = 1;
    s->key = dk_cstr_dup(key);
    s->klen = key.len;
    m->count++;
  }
  s->sval = dk_cstr_dup(val);
  s->vlen = val.len;
}

static inline dk_str_t dk_map_str_get(int64_t id, dk_str_t key) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return dk_str_from_cstr("");
  dk_map_slot_t* s = dk_map_find_slot(dk_maps[id], key, false);
  return s ? dk_str_from_len(s->sval, s->vlen) : dk_str_from_cstr("");
}

static inline bool dk_map_has(int64_t id, dk_str_t key) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return false;
  return dk_map_find_slot(dk_maps[id], key, false) != NULL;
}

static inline bool dk_map_remove(int64_t id, dk_str_t key) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return false;
  dk_map_t* m = dk_maps[id];
  dk_map_slot_t* s = dk_map_find_slot(m, key, false);
  if (!s) return false;
  free(s->key); s->key = NULL;
  if (s->sval) { free(s->sval); s->sval = NULL; }
  s->state = 2;
  m->count--;
  m->tombstones++;
  return true;
}

static inline int64_t dk_map_len(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return 0;
  return dk_maps[id]->count;
}

static inline dk_list_str_t dk_map_keys(int64_t id) {
  dk_list_str_t res = dk_list_str_empty();
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return res;
  dk_map_t* m = dk_maps[id];
  for (int64_t i = 0; i < m->cap; i++) {
    if (m->slots[i].state == 1) {
      res = dk_list_str_push(res, dk_str_from_len(m->slots[i].key, m->slots[i].klen));
    }
  }
  return res;
}

static inline void dk_map_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return;
  dk_map_t* m = dk_maps[id];
  for (int64_t i = 0; i < m->cap; i++) {
    if (m->slots[i].state == 1) {
      free(m->slots[i].key);
      if (m->slots[i].sval) free(m->slots[i].sval);
    }
  }
  free(m->slots);
  free(m);
  dk_maps[id] = NULL;
}

static inline void dk_map_int_set(int64_t id, dk_str_t key, int64_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return;
  dk_map_t* m = dk_maps[id];
  if ((m->count + m->tombstones + 1) * 10 >= m->cap * 7) dk_map_rehash(m, m->cap * 2);
  dk_map_slot_t* s = dk_map_find_slot(m, key, true);
  if (!s) return;
  if (s->state != 1) {
    if (s->state == 2) m->tombstones--;
    s->state = 1;
    s->key = dk_cstr_dup(key);
    s->klen = key.len;
    s->sval = NULL;
    m->count++;
  }
  s->ival = val;
}

static inline int64_t dk_map_int_get(int64_t id, dk_str_t key) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_maps[id]) return 0;
  dk_map_slot_t* s = dk_map_find_slot(dk_maps[id], key, false);
  return s ? s->ival : 0;
}

static inline void dk_set_str_add(int64_t id, dk_str_t val) { dk_map_int_set(id, val, 1); }

/* Ring-Buffer Deque (O(1) push/pop both ends — covers Stack, Queue & Deque) */
typedef struct {
  int64_t* data;
  int64_t cap;
  int64_t head;
  int64_t len;
} dk_deque_t;

static dk_deque_t* dk_deques[DK_MAX_HANDLES];
static int64_t dk_next_deque = 1;

static inline int64_t dk_deque_new(void) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_deque < DK_MAX_HANDLES ? dk_next_deque++ : 0;
  if (id > 0) {
    dk_deque_t* d = (dk_deque_t*)malloc(sizeof(dk_deque_t));
    d->cap = 32; d->head = 0; d->len = 0;
    d->data = (int64_t*)malloc((size_t)d->cap * sizeof(int64_t));
    dk_deques[id] = d;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_deque_grow(dk_deque_t* d) {
  int64_t ncap = d->cap * 2;
  int64_t* nd = (int64_t*)malloc((size_t)ncap * sizeof(int64_t));
  for (int64_t i = 0; i < d->len; i++) nd[i] = d->data[(d->head + i) & (d->cap - 1)];
  free(d->data);
  d->data = nd; d->cap = ncap; d->head = 0;
}

static inline void dk_deque_push_back(int64_t id, int64_t v) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id]) return;
  dk_deque_t* d = dk_deques[id];
  if (d->len == d->cap) dk_deque_grow(d);
  d->data[(d->head + d->len) & (d->cap - 1)] = v;
  d->len++;
}

static inline void dk_deque_push_front(int64_t id, int64_t v) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id]) return;
  dk_deque_t* d = dk_deques[id];
  if (d->len == d->cap) dk_deque_grow(d);
  d->head = (d->head - 1 + d->cap) & (d->cap - 1);
  d->data[d->head] = v;
  d->len++;
}

static inline int64_t dk_deque_pop_back(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id] || dk_deques[id]->len == 0) return 0;
  dk_deque_t* d = dk_deques[id];
  d->len--;
  return d->data[(d->head + d->len) & (d->cap - 1)];
}

static inline int64_t dk_deque_pop_front(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id] || dk_deques[id]->len == 0) return 0;
  dk_deque_t* d = dk_deques[id];
  int64_t v = d->data[d->head];
  d->head = (d->head + 1) & (d->cap - 1);
  d->len--;
  return v;
}

static inline int64_t dk_deque_len(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id]) return 0;
  return dk_deques[id]->len;
}

static inline void dk_deque_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_deques[id]) return;
  free(dk_deques[id]->data);
  free(dk_deques[id]);
  dk_deques[id] = NULL;
}

/* Safe Parsing, Numeric Formatting & OS Error Inspection */
static inline bool dk_parse_int_ok(dk_str_t s) {
  if (s.len == 0) return false;
  char* cs = dk_cstr_dup(s);
  char* end = NULL;
  errno = 0;
  (void)strtoll(cs, &end, 10);
  bool ok = (errno == 0 && end != cs && *end == '\0');
  free(cs);
  return ok;
}

static inline bool dk_parse_float_ok(dk_str_t s) {
  if (s.len == 0) return false;
  char* cs = dk_cstr_dup(s);
  char* end = NULL;
  errno = 0;
  (void)strtod(cs, &end);
  bool ok = (errno == 0 && end != cs && *end == '\0');
  free(cs);
  return ok;
}

static inline bool dk_parse_bool(dk_str_t s) {
  return (s.len == 4 && memcmp(s.data, "true", 4) == 0) || (s.len == 1 && s.data[0] == '1');
}

static inline dk_str_t dk_int_to_hex(int64_t n) {
  char buf[32];
  snprintf(buf, sizeof(buf), "%" PRIx64, (uint64_t)n);
  return dk_str_from_cstr(buf);
}

static inline dk_str_t dk_int_to_bin(int64_t n) {
  uint64_t u = (uint64_t)n;
  if (u == 0) return dk_str_from_cstr("0");
  char buf[65];
  int pos = 64;
  buf[pos] = '\0';
  while (u > 0 && pos > 0) { buf[--pos] = (char)('0' + (u & 1u)); u >>= 1; }
  return dk_str_from_cstr(buf + pos);
}

static inline dk_str_t dk_float_fmt(double x, int64_t prec) {
  if (prec < 0) prec = 0;
  if (prec > 18) prec = 18;
  char buf[64];
  snprintf(buf, sizeof(buf), "%.*f", (int)prec, x);
  return dk_str_from_cstr(buf);
}

static inline int64_t dk_os_last_errno(void) { return (int64_t)errno; }
static inline dk_str_t dk_os_strerror(int64_t err) { return dk_str_from_cstr(strerror((int)err)); }

/* POSIX Extended Regular Expressions (dedukt.regex) */
static inline bool dk_regex_match(dk_str_t pattern, dk_str_t text) {
  char* cp = dk_cstr_dup(pattern);
  char* ct = dk_cstr_dup(text);
  regex_t rx;
  bool ok = false;
  if (regcomp(&rx, cp, REG_EXTENDED | REG_NOSUB) == 0) {
    ok = (regexec(&rx, ct, 0, NULL, 0) == 0);
    regfree(&rx);
  }
  free(cp); free(ct);
  return ok;
}

static inline dk_str_t dk_regex_find(dk_str_t pattern, dk_str_t text) {
  char* cp = dk_cstr_dup(pattern);
  char* ct = dk_cstr_dup(text);
  regex_t rx;
  dk_str_t res = dk_str_from_cstr("");
  if (regcomp(&rx, cp, REG_EXTENDED) == 0) {
    regmatch_t m[1];
    if (regexec(&rx, ct, 1, m, 0) == 0 && m[0].rm_so >= 0) {
      res = dk_str_from_len(ct + m[0].rm_so, (int64_t)(m[0].rm_eo - m[0].rm_so));
    }
    regfree(&rx);
  }
  free(cp); free(ct);
  return res;
}

static inline dk_str_t dk_regex_replace(dk_str_t pattern, dk_str_t text, dk_str_t repl) {
  char* cp = dk_cstr_dup(pattern);
  char* ct = dk_cstr_dup(text);
  char* cr = dk_cstr_dup(repl);
  regex_t rx;
  if (regcomp(&rx, cp, REG_EXTENDED) != 0) {
    free(cp); free(ct); free(cr);
    return dk_str_from_len(text.data, text.len);
  }
  int64_t sb = dk_sb_new();
  const char* cur = ct;
  regmatch_t m[1];
  while (regexec(&rx, cur, 1, m, 0) == 0 && m[0].rm_so >= 0) {
    if (m[0].rm_so > 0) dk_sb_append(sb, dk_str_from_len(cur, (int64_t)m[0].rm_so));
    dk_sb_append(sb, repl);
    if (m[0].rm_eo == 0) {
      if (*cur == '\0') break;
      dk_sb_append(sb, dk_str_from_len(cur, 1));
      cur++;
    } else {
      cur += m[0].rm_eo;
    }
  }
  if (*cur) dk_sb_append(sb, dk_str_from_cstr(cur));
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  regfree(&rx);
  free(cp); free(ct); free(cr);
  return res;
}

/* ============================================================================
 * LAYER 2: SYSTEM LIBRARY — dedukt.fs, dedukt.sys, dedukt.process, dedukt.memory, dedukt.sync, dedukt.net
 * ============================================================================ */

static inline bool dk_fs_copy_file(dk_str_t src_path, dk_str_t dst_path) {
  char* cs = dk_cstr_dup(src_path);
  char* cd = dk_cstr_dup(dst_path);
  FILE* in = fopen(cs, "rb");
  if (!in) { free(cs); free(cd); return false; }
  FILE* out = fopen(cd, "wb");
  if (!out) { fclose(in); free(cs); free(cd); return false; }
  char buf[8192];
  size_t n;
  bool ok = true;
  while ((n = fread(buf, 1, sizeof(buf), in)) > 0) {
    if (fwrite(buf, 1, n, out) != n) { ok = false; break; }
  }
  fclose(in); fclose(out); free(cs); free(cd);
  return ok;
}

static inline bool dk_fs_chmod(dk_str_t path, int64_t mode) {
  char* cp = dk_cstr_dup(path);
  int rc = chmod(cp, (mode_t)mode);
  free(cp);
  return rc == 0;
}

static inline bool dk_fs_symlink(dk_str_t target, dk_str_t link_path) {
  char* ct = dk_cstr_dup(target);
  char* cl = dk_cstr_dup(link_path);
  int rc = symlink(ct, cl);
  free(ct); free(cl);
  return rc == 0;
}

static inline dk_str_t dk_fs_readlink(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  char buf[4096];
  ssize_t n = readlink(cp, buf, sizeof(buf) - 1);
  free(cp);
  if (n < 0) return dk_str_from_cstr("");
  buf[n] = '\0';
  return dk_str_from_len(buf, (int64_t)n);
}

static inline dk_str_t dk_fs_canonical_path(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  char resolved[4096];
  char* ok = realpath(cp, resolved);
  free(cp);
  return ok ? dk_str_from_cstr(resolved) : dk_str_from_cstr("");
}

static inline int64_t dk_fs_mtime_ms(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  struct stat st;
  int rc = stat(cp, &st);
  free(cp);
  if (rc != 0) return -1;
  return (int64_t)st.st_mtime * INT64_C(1000);
}

static inline dk_str_t dk_fs_temp_file(dk_str_t prefix) {
  const char* tmp = getenv("TMPDIR");
  if (!tmp || !tmp[0]) tmp = "/tmp";
  char* cpre = dk_cstr_dup(prefix);
  size_t cap = strlen(tmp) + strlen(cpre) + 16;
  char* tmpl = (char*)malloc(cap);
  snprintf(tmpl, cap, "%s/%sXXXXXX", tmp, cpre);
  free(cpre);
  int fd = mkstemp(tmpl);
  if (fd < 0) { free(tmpl); return dk_str_from_cstr(""); }
  close(fd);
  dk_str_t res = dk_str_from_cstr(tmpl);
  free(tmpl);
  return res;
}

extern char** environ;

static inline dk_str_t dk_sys_hostname(void) {
  char buf[256];
  if (gethostname(buf, sizeof(buf) - 1) != 0) return dk_str_from_cstr("");
  buf[sizeof(buf) - 1] = '\0';
  return dk_str_from_cstr(buf);
}

static inline int64_t dk_sys_uid(void) { return (int64_t)getuid(); }
static inline int64_t dk_sys_gid(void) { return (int64_t)getgid(); }

static inline dk_list_str_t dk_sys_env_keys(void) {
  dk_list_str_t res = dk_list_str_empty();
  if (!environ) return res;
  for (char** ep = environ; *ep; ep++) {
    const char* eq = strchr(*ep, '=');
    if (eq) res = dk_list_str_push(res, dk_str_from_len(*ep, (int64_t)(eq - *ep)));
  }
  return res;
}

static inline int64_t dk_sys_mem_total_bytes(void) {
  long pages = sysconf(_SC_PHYS_PAGES);
  long psz = sysconf(_SC_PAGESIZE);
  if (pages <= 0 || psz <= 0) return 0;
  return (int64_t)pages * (int64_t)psz;
}

/* First-Class Process Control (dedukt.process) */
static inline int64_t dk_proc_spawn(dk_str_t cmd, dk_list_str_t argv, dk_str_t work_dir) {
  char** cargv = (char**)malloc((size_t)(argv.len + 2) * sizeof(char*));
  cargv[0] = dk_cstr_dup(cmd);
  for (int64_t i = 0; i < argv.len; i++) cargv[i + 1] = dk_cstr_dup(argv.data[i]);
  cargv[argv.len + 1] = NULL;
  char* cwd_s = dk_cstr_dup(work_dir);
  pid_t pid = fork();
  if (pid < 0) {
    for (int64_t i = 0; i <= argv.len; i++) free(cargv[i]);
    free(cargv); free(cwd_s);
    return -1;
  }
  if (pid == 0) {
    if (cwd_s[0] && chdir(cwd_s) != 0) _exit(126);
    execvp(cargv[0], cargv);
    _exit(127);
  }
  for (int64_t i = 0; i <= argv.len; i++) free(cargv[i]);
  free(cargv); free(cwd_s);
  return (int64_t)pid;
}

static inline int64_t dk_proc_wait(int64_t pid) {
  if (pid <= 0) return -1;
  int status = 0;
  if (waitpid((pid_t)pid, &status, 0) < 0) return -1;
  if (WIFEXITED(status)) return (int64_t)WEXITSTATUS(status);
  if (WIFSIGNALED(status)) return (int64_t)(128 + WTERMSIG(status));
  return -1;
}

static inline int64_t dk_proc_poll(int64_t pid) {
  if (pid <= 0) return -1;
  int status = 0;
  pid_t r = waitpid((pid_t)pid, &status, WNOHANG);
  if (r == 0) return -2; /* still running */
  if (r < 0) return -1;
  if (WIFEXITED(status)) return (int64_t)WEXITSTATUS(status);
  if (WIFSIGNALED(status)) return (int64_t)(128 + WTERMSIG(status));
  return -1;
}

static inline bool dk_proc_kill(int64_t pid, int64_t sig) {
  if (pid <= 0) return false;
  return kill((pid_t)pid, (int)sig) == 0;
}

/* Memory Management & mmap (dedukt.memory) */
static inline int64_t dk_mem_realloc(int64_t ptr, int64_t new_bytes) {
  if (new_bytes <= 0) { if (ptr) free((void*)(intptr_t)ptr); return 0; }
  void* p = realloc((void*)(intptr_t)ptr, (size_t)new_bytes);
  return (int64_t)(intptr_t)p;
}

static inline int64_t dk_mem_compare(int64_t a, int64_t b, int64_t bytes) {
  if (!a || !b || bytes <= 0) return 0;
  int r = memcmp((const void*)(intptr_t)a, (const void*)(intptr_t)b, (size_t)bytes);
  return r < 0 ? -1 : (r > 0 ? 1 : 0);
}

static inline void dk_mem_set(int64_t ptr, int64_t byte_val, int64_t bytes) {
  if (!ptr || bytes <= 0) return;
  memset((void*)(intptr_t)ptr, (int)(byte_val & 0xFF), (size_t)bytes);
}

static inline int64_t dk_mem_alloc_aligned(int64_t align, int64_t bytes) {
  if (align < (int64_t)sizeof(void*) || bytes <= 0) return 0;
  void* p = NULL;
  if (posix_memalign(&p, (size_t)align, (size_t)bytes) != 0) return 0;
  memset(p, 0, (size_t)bytes);
  return (int64_t)(intptr_t)p;
}

static inline int64_t dk_mem_mmap_anon(int64_t bytes) {
  if (bytes <= 0) return 0;
  void* p = mmap(NULL, (size_t)bytes, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
  if (p == MAP_FAILED) return 0;
  return (int64_t)(intptr_t)p;
}

static inline bool dk_mem_munmap(int64_t ptr, int64_t bytes) {
  if (!ptr || bytes <= 0) return false;
  return munmap((void*)(intptr_t)ptr, (size_t)bytes) == 0;
}

/* Semaphore & Cancellation Token (dedukt.sync) */
typedef struct {
  pthread_mutex_t mu;
  pthread_cond_t cv;
  int64_t count;
} dk_sem_t;

static dk_sem_t* dk_sems[DK_MAX_HANDLES];
static int64_t dk_next_sem = 1;

static inline int64_t dk_sem_new(int64_t init_count) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_sem < DK_MAX_HANDLES ? dk_next_sem++ : 0;
  if (id > 0) {
    dk_sem_t* s = (dk_sem_t*)malloc(sizeof(dk_sem_t));
    pthread_mutex_init(&s->mu, NULL);
    pthread_cond_init(&s->cv, NULL);
    s->count = init_count < 0 ? 0 : init_count;
    dk_sems[id] = s;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_sem_wait(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sems[id]) return;
  dk_sem_t* s = dk_sems[id];
  pthread_mutex_lock(&s->mu);
  while (s->count <= 0) pthread_cond_wait(&s->cv, &s->mu);
  s->count--;
  pthread_mutex_unlock(&s->mu);
}

static inline bool dk_sem_try_wait(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sems[id]) return false;
  dk_sem_t* s = dk_sems[id];
  pthread_mutex_lock(&s->mu);
  bool ok = false;
  if (s->count > 0) { s->count--; ok = true; }
  pthread_mutex_unlock(&s->mu);
  return ok;
}

static inline void dk_sem_post(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sems[id]) return;
  dk_sem_t* s = dk_sems[id];
  pthread_mutex_lock(&s->mu);
  s->count++;
  pthread_cond_signal(&s->cv);
  pthread_mutex_unlock(&s->mu);
}

static inline void dk_sem_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_sems[id]) return;
  pthread_cond_destroy(&dk_sems[id]->cv);
  pthread_mutex_destroy(&dk_sems[id]->mu);
  free(dk_sems[id]);
  dk_sems[id] = NULL;
}

static _Atomic int64_t* dk_cancels[DK_MAX_HANDLES];
static int64_t dk_next_cancel = 1;

static inline int64_t dk_cancel_new(void) {
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_cancel < DK_MAX_HANDLES ? dk_next_cancel++ : 0;
  if (id > 0) {
    _Atomic int64_t* c = (_Atomic int64_t*)malloc(sizeof(_Atomic int64_t));
    atomic_store(c, 0);
    dk_cancels[id] = c;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_cancel_trigger(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_cancels[id]) return;
  atomic_store(dk_cancels[id], 1);
}

static inline bool dk_cancel_is_cancelled(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_cancels[id]) return false;
  return atomic_load(dk_cancels[id]) != 0;
}

static inline void dk_cancel_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_cancels[id]) return;
  free(dk_cancels[id]);
  dk_cancels[id] = NULL;
}

/* Networking Extensions: Socket Timeouts, Poll, General HTTP Request & Unix Domain Sockets */
static inline bool dk_net_tcp_set_timeout_ms(int64_t fd, int64_t ms) {
  if (fd < 0 || ms < 0) return false;
  struct timeval tv;
  tv.tv_sec = (time_t)(ms / 1000);
  tv.tv_usec = (suseconds_t)((ms % 1000) * 1000);
  int r1 = setsockopt((int)fd, SOL_SOCKET, SO_RCVTIMEO, &tv, sizeof(tv));
  int r2 = setsockopt((int)fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));
  return r1 == 0 && r2 == 0;
}

static inline int64_t dk_net_sock_poll_read(int64_t fd, int64_t timeout_ms) {
  if (fd < 0) return -1;
  struct pollfd pfd;
  pfd.fd = (int)fd;
  pfd.events = POLLIN;
  pfd.revents = 0;
  int r = poll(&pfd, 1, (int)timeout_ms);
  if (r < 0) return -1;
  if (r == 0) return 0;
  return (pfd.revents & POLLIN) ? 1 : 0;
}

static inline dk_str_t dk_net_http_request(dk_str_t method, dk_str_t host, int64_t port, dk_str_t path, dk_str_t headers, dk_str_t body) {
  int64_t fd = dk_net_tcp_connect(host, port);
  if (fd < 0) return dk_str_from_cstr("");
  char* cm = dk_cstr_dup(method);
  char* ch = dk_cstr_dup(host);
  char* cp = dk_cstr_dup(path);
  char* chdr = dk_cstr_dup(headers);
  int64_t sb = dk_sb_new();
  dk_sb_append(sb, dk_str_from_cstr(cm[0] ? cm : "GET"));
  dk_sb_append(sb, dk_str_from_cstr(" "));
  dk_sb_append(sb, dk_str_from_cstr(cp[0] ? cp : "/"));
  dk_sb_append(sb, dk_str_from_cstr(" HTTP/1.1\r\nHost: "));
  dk_sb_append(sb, dk_str_from_cstr(ch));
  dk_sb_append(sb, dk_str_from_cstr(":"));
  dk_sb_append_int(sb, port);
  dk_sb_append(sb, dk_str_from_cstr("\r\nConnection: close\r\n"));
  if (chdr[0]) {
    dk_sb_append(sb, dk_str_from_cstr(chdr));
    if (headers.len < 2 || headers.data[headers.len - 1] != '\n') dk_sb_append(sb, dk_str_from_cstr("\r\n"));
  }
  if (body.len > 0) {
    dk_sb_append(sb, dk_str_from_cstr("Content-Length: "));
    dk_sb_append_int(sb, body.len);
    dk_sb_append(sb, dk_str_from_cstr("\r\n"));
  }
  dk_sb_append(sb, dk_str_from_cstr("\r\n"));
  if (body.len > 0) dk_sb_append(sb, body);
  dk_str_t req = dk_sb_to_str(sb);
  dk_sb_free(sb);
  free(cm); free(ch); free(cp); free(chdr);
  dk_net_tcp_send(fd, req);
  free(req.data);
  size_t cap = 4096, len = 0;
  char* buf = (char*)malloc(cap);
  for (;;) {
    if (len + 2048 >= cap) { cap *= 2; buf = (char*)realloc(buf, cap); }
    ssize_t n = recv((int)fd, buf + len, cap - len - 1, 0);
    if (n <= 0) break;
    len += (size_t)n;
  }
  close((int)fd);
  buf[len] = '\0';
  dk_str_t res = { buf, (int64_t)len, NULL };
  return res;
}

static inline int64_t dk_net_unix_listen(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  int fd = socket(AF_UNIX, SOCK_STREAM, 0);
  if (fd < 0) { free(cp); return -1; }
  unlink(cp);
  struct sockaddr_un addr;
  memset(&addr, 0, sizeof(addr));
  addr.sun_family = AF_UNIX;
  strncpy(addr.sun_path, cp, sizeof(addr.sun_path) - 1);
  free(cp);
  if (bind(fd, (struct sockaddr*)&addr, sizeof(addr)) < 0) { close(fd); return -1; }
  if (listen(fd, 32) < 0) { close(fd); return -1; }
  return (int64_t)fd;
}

static inline int64_t dk_net_unix_accept(int64_t server_fd) {
  if (server_fd < 0) return -1;
  int cfd = accept((int)server_fd, NULL, NULL);
  return cfd >= 0 ? (int64_t)cfd : -1;
}

static inline int64_t dk_net_unix_connect(dk_str_t path) {
  char* cp = dk_cstr_dup(path);
  int fd = socket(AF_UNIX, SOCK_STREAM, 0);
  if (fd < 0) { free(cp); return -1; }
  struct sockaddr_un addr;
  memset(&addr, 0, sizeof(addr));
  addr.sun_family = AF_UNIX;
  strncpy(addr.sun_path, cp, sizeof(addr.sun_path) - 1);
  free(cp);
  if (connect(fd, (struct sockaddr*)&addr, sizeof(addr)) < 0) { close(fd); return -1; }
  return (int64_t)fd;
}

/* ============================================================================
 * LAYER 3: DATA INTERCHANGE & ENCODING — dedukt.codec, dedukt.json, dedukt.csv, dedukt.random
 * ============================================================================ */

static inline dk_str_t dk_codec_base64_encode(dk_str_t s) {
  static const char tbl[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  int64_t out_len = ((s.len + 2) / 3) * 4;
  char* out = (char*)malloc((size_t)out_len + 1);
  int64_t j = 0;
  for (int64_t i = 0; i < s.len; i += 3) {
    uint32_t a = (unsigned char)s.data[i];
    uint32_t b = (i + 1 < s.len) ? (unsigned char)s.data[i + 1] : 0;
    uint32_t c = (i + 2 < s.len) ? (unsigned char)s.data[i + 2] : 0;
    uint32_t tri = (a << 16) | (b << 8) | c;
    out[j++] = tbl[(tri >> 18) & 63];
    out[j++] = tbl[(tri >> 12) & 63];
    out[j++] = (i + 1 < s.len) ? tbl[(tri >> 6) & 63] : '=';
    out[j++] = (i + 2 < s.len) ? tbl[tri & 63] : '=';
  }
  out[j] = '\0';
  dk_str_t res = { out, j, NULL };
  return res;
}

static inline int dk_b64_val(unsigned char c) {
  if (c >= 'A' && c <= 'Z') return c - 'A';
  if (c >= 'a' && c <= 'z') return c - 'a' + 26;
  if (c >= '0' && c <= '9') return c - '0' + 52;
  if (c == '+') return 62;
  if (c == '/') return 63;
  return -1;
}

static inline dk_str_t dk_codec_base64_decode(dk_str_t s) {
  char* out = (char*)malloc((size_t)(s.len * 3 / 4 + 4));
  int64_t j = 0;
  uint32_t val = 0;
  int valb = -8;
  for (int64_t i = 0; i < s.len; i++) {
    unsigned char c = (unsigned char)s.data[i];
    if (c == '=') break;
    int d = dk_b64_val(c);
    if (d < 0) continue;
    val = (val << 6) | (uint32_t)d;
    valb += 6;
    if (valb >= 0) {
      out[j++] = (char)((val >> valb) & 0xFFu);
      valb -= 8;
    }
  }
  out[j] = '\0';
  dk_str_t res = { out, j, NULL };
  return res;
}

static inline dk_str_t dk_codec_hex_encode(dk_str_t s) {
  static const char hex[] = "0123456789abcdef";
  char* out = (char*)malloc((size_t)(s.len * 2) + 1);
  for (int64_t i = 0; i < s.len; i++) {
    unsigned char b = (unsigned char)s.data[i];
    out[i * 2] = hex[b >> 4];
    out[i * 2 + 1] = hex[b & 15];
  }
  out[s.len * 2] = '\0';
  dk_str_t res = { out, s.len * 2, NULL };
  return res;
}

static inline int dk_hex_nibble(unsigned char c) {
  if (c >= '0' && c <= '9') return c - '0';
  if (c >= 'a' && c <= 'f') return c - 'a' + 10;
  if (c >= 'A' && c <= 'F') return c - 'A' + 10;
  return -1;
}

static inline dk_str_t dk_codec_hex_decode(dk_str_t s) {
  int64_t n = s.len / 2;
  char* out = (char*)malloc((size_t)n + 1);
  int64_t j = 0;
  for (int64_t i = 0; i + 1 < s.len; i += 2) {
    int hi = dk_hex_nibble((unsigned char)s.data[i]);
    int lo = dk_hex_nibble((unsigned char)s.data[i + 1]);
    if (hi < 0 || lo < 0) break;
    out[j++] = (char)((hi << 4) | lo);
  }
  out[j] = '\0';
  dk_str_t res = { out, j, NULL };
  return res;
}

static inline dk_str_t dk_codec_url_encode(dk_str_t s) {
  static const char hex[] = "0123456789ABCDEF";
  char* out = (char*)malloc((size_t)(s.len * 3) + 1);
  int64_t j = 0;
  for (int64_t i = 0; i < s.len; i++) {
    unsigned char c = (unsigned char)s.data[i];
    if (isalnum(c) || c == '-' || c == '_' || c == '.' || c == '~') {
      out[j++] = (char)c;
    } else {
      out[j++] = '%';
      out[j++] = hex[c >> 4];
      out[j++] = hex[c & 15];
    }
  }
  out[j] = '\0';
  dk_str_t res = { out, j, NULL };
  return res;
}

static inline dk_str_t dk_codec_url_decode(dk_str_t s) {
  char* out = (char*)malloc((size_t)s.len + 1);
  int64_t j = 0;
  for (int64_t i = 0; i < s.len; i++) {
    if (s.data[i] == '%' && i + 2 < s.len) {
      int hi = dk_hex_nibble((unsigned char)s.data[i + 1]);
      int lo = dk_hex_nibble((unsigned char)s.data[i + 2]);
      if (hi >= 0 && lo >= 0) { out[j++] = (char)((hi << 4) | lo); i += 2; continue; }
    } else if (s.data[i] == '+') {
      out[j++] = ' '; continue;
    }
    out[j++] = s.data[i];
  }
  out[j] = '\0';
  dk_str_t res = { out, j, NULL };
  return res;
}

/* JSON Helpers (dedukt.json) */
static inline const char* dk_json_find_val(const char* json, const char* key) {
  size_t klen = strlen(key);
  const char* p = json;
  while (*p) {
    if (*p == '"') {
      const char* start = p + 1;
      const char* q = start;
      while (*q && *q != '"') { if (*q == '\\' && q[1]) q += 2; else q++; }
      size_t slen = (size_t)(q - start);
      const char* after = (*q == '"') ? q + 1 : q;
      while (*after == ' ' || *after == '\t' || *after == '\r' || *after == '\n') after++;
      if (slen == klen && memcmp(start, key, klen) == 0 && *after == ':') {
        after++;
        while (*after == ' ' || *after == '\t' || *after == '\r' || *after == '\n') after++;
        return after;
      }
      p = (*q == '"') ? q + 1 : q;
    } else {
      p++;
    }
  }
  return NULL;
}

static inline bool dk_json_has_key(dk_str_t json, dk_str_t key) {
  char* cj = dk_cstr_dup(json);
  char* ck = dk_cstr_dup(key);
  bool ok = dk_json_find_val(cj, ck) != NULL;
  free(cj); free(ck);
  return ok;
}

static inline dk_str_t dk_json_get_str(dk_str_t json, dk_str_t key) {
  char* cj = dk_cstr_dup(json);
  char* ck = dk_cstr_dup(key);
  const char* v = dk_json_find_val(cj, ck);
  if (!v || *v != '"') { free(cj); free(ck); return dk_str_from_cstr(""); }
  v++;
  int64_t sb = dk_sb_new();
  while (*v && *v != '"') {
    if (*v == '\\' && v[1]) {
      v++;
      char ch = *v;
      if (ch == 'n') ch = '\n';
      else if (ch == 'r') ch = '\r';
      else if (ch == 't') ch = '\t';
      dk_sb_append(sb, dk_str_from_len(&ch, 1));
    } else {
      dk_sb_append(sb, dk_str_from_len(v, 1));
    }
    v++;
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  free(cj); free(ck);
  return res;
}

static inline int64_t dk_json_get_int(dk_str_t json, dk_str_t key) {
  char* cj = dk_cstr_dup(json);
  char* ck = dk_cstr_dup(key);
  const char* v = dk_json_find_val(cj, ck);
  int64_t res = v ? (int64_t)strtoll(v, NULL, 10) : 0;
  free(cj); free(ck);
  return res;
}

static inline bool dk_json_get_bool(dk_str_t json, dk_str_t key) {
  char* cj = dk_cstr_dup(json);
  char* ck = dk_cstr_dup(key);
  const char* v = dk_json_find_val(cj, ck);
  bool res = v && strncmp(v, "true", 4) == 0;
  free(cj); free(ck);
  return res;
}

static inline dk_str_t dk_json_escape(dk_str_t s) {
  int64_t sb = dk_sb_new();
  for (int64_t i = 0; i < s.len; i++) {
    char c = s.data[i];
    if (c == '"') dk_sb_append(sb, dk_str_from_cstr("\\\""));
    else if (c == '\\') dk_sb_append(sb, dk_str_from_cstr("\\\\"));
    else if (c == '\n') dk_sb_append(sb, dk_str_from_cstr("\\n"));
    else if (c == '\r') dk_sb_append(sb, dk_str_from_cstr("\\r"));
    else if (c == '\t') dk_sb_append(sb, dk_str_from_cstr("\\t"));
    else dk_sb_append(sb, dk_str_from_len(&c, 1));
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  return res;
}

/* RFC 4180 CSV Line Parser & Formatter (dedukt.csv) */
static inline dk_list_str_t dk_csv_parse_line(dk_str_t line) {
  dk_list_str_t res = dk_list_str_empty();
  int64_t i = 0;
  for (;;) {
    int64_t sb = dk_sb_new();
    if (i < line.len && line.data[i] == '"') {
      i++;
      while (i < line.len) {
        if (line.data[i] == '"') {
          if (i + 1 < line.len && line.data[i + 1] == '"') {
            dk_sb_append(sb, dk_str_from_cstr("\""));
            i += 2;
          } else { i++; break; }
        } else {
          dk_sb_append(sb, dk_str_from_len(line.data + i, 1));
          i++;
        }
      }
      while (i < line.len && line.data[i] != ',') i++;
    } else {
      int64_t start = i;
      while (i < line.len && line.data[i] != ',') i++;
      if (i > start) dk_sb_append(sb, dk_str_from_len(line.data + start, i - start));
    }
    res = dk_list_str_push(res, dk_sb_to_str(sb));
    dk_sb_free(sb);
    if (i < line.len && line.data[i] == ',') { i++; continue; }
    break;
  }
  return res;
}

static inline dk_str_t dk_csv_format_line(dk_list_str_t fields) {
  int64_t sb = dk_sb_new();
  for (int64_t f = 0; f < fields.len; f++) {
    if (f > 0) dk_sb_append(sb, dk_str_from_cstr(","));
    dk_str_t s = fields.data[f];
    bool need_q = false;
    for (int64_t i = 0; i < s.len; i++) {
      if (s.data[i] == ',' || s.data[i] == '"' || s.data[i] == '\n') { need_q = true; break; }
    }
    if (!need_q) {
      dk_sb_append(sb, s);
    } else {
      dk_sb_append(sb, dk_str_from_cstr("\""));
      for (int64_t i = 0; i < s.len; i++) {
        if (s.data[i] == '"') dk_sb_append(sb, dk_str_from_cstr("\"\""));
        else dk_sb_append(sb, dk_str_from_len(s.data + i, 1));
      }
      dk_sb_append(sb, dk_str_from_cstr("\""));
    }
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  return res;
}

/* OS Cryptographic Randomness (/dev/urandom) (dedukt.random) */
static inline dk_str_t dk_random_bytes_hex(int64_t n_bytes) {
  if (n_bytes <= 0) return dk_str_from_cstr("");
  unsigned char* raw = (unsigned char*)malloc((size_t)n_bytes);
  int fd = open("/dev/urandom", O_RDONLY);
  int64_t got = 0;
  if (fd >= 0) {
    while (got < n_bytes) {
      ssize_t r = read(fd, raw + got, (size_t)(n_bytes - got));
      if (r <= 0) break;
      got += (int64_t)r;
    }
    close(fd);
  }
  dk_str_t raw_s = { (char*)raw, got, NULL };
  dk_str_t hex = dk_codec_hex_encode(raw_s);
  free(raw);
  return hex;
}

static inline int64_t dk_random_secure_int(void) {
  int64_t v = 0;
  int fd = open("/dev/urandom", O_RDONLY);
  if (fd >= 0) {
    (void)read(fd, &v, sizeof(v));
    close(fd);
  }
  return v;
}


/* ============================================================================
 * EXTENDED LIBRARY: dedukt.tls, dedukt.compress, dedukt.archive, dedukt.toml,
 *                   dedukt.xml, dedukt.url, dedukt.gui (text/BMP/resize), dedukt.audio
 * ============================================================================ */

/* --- dedukt.tls (Runtime-Loaded OpenSSL libssl) --- */
typedef struct {
  int fd;
  void* lib;
  void* ctx;
  void* ssl;
} dk_tls_conn_t;

static dk_tls_conn_t* dk_tls_conns[DK_MAX_HANDLES];
static int64_t dk_next_tls = 1;

static inline void* dk_tls_dlopen_libssl(void) {
  void* lib = dlopen("libssl.so.3", RTLD_LAZY);
  if (!lib) lib = dlopen("libssl.so.1.1", RTLD_LAZY);
  if (!lib) lib = dlopen("libssl.so", RTLD_LAZY);
  return lib;
}

static inline bool dk_tls_available(void) {
  void* lib = dk_tls_dlopen_libssl();
  if (!lib) return false;
  void* sym = dlsym(lib, "TLS_client_method");
  dlclose(lib);
  return sym != NULL;
}

static inline int64_t dk_tls_connect(dk_str_t host, int64_t port) {
  void* lib = dk_tls_dlopen_libssl();
  if (!lib) return 0;
  const void* (*tls_client_method)(void) = (const void* (*)(void))dlsym(lib, "TLS_client_method");
  void* (*ctx_new)(const void*) = (void* (*)(const void*))dlsym(lib, "SSL_CTX_new");
  void (*ctx_free)(void*) = (void (*)(void*))dlsym(lib, "SSL_CTX_free");
  void* (*ssl_new)(void*) = (void* (*)(void*))dlsym(lib, "SSL_new");
  void (*ssl_free)(void*) = (void (*)(void*))dlsym(lib, "SSL_free");
  int (*ssl_set_fd)(void*, int) = (int (*)(void*, int))dlsym(lib, "SSL_set_fd");
  int (*ssl_connect)(void*) = (int (*)(void*))dlsym(lib, "SSL_connect");
  long (*ssl_ctrl)(void*, int, long, void*) = (long (*)(void*, int, long, void*))dlsym(lib, "SSL_ctrl");
  if (!tls_client_method || !ctx_new || !ssl_new || !ssl_set_fd || !ssl_connect) { dlclose(lib); return 0; }
  int64_t fd = dk_net_tcp_connect(host, port);
  if (fd < 0) { dlclose(lib); return 0; }
  void* ctx = ctx_new(tls_client_method());
  if (!ctx) { close((int)fd); dlclose(lib); return 0; }
  void* ssl = ssl_new(ctx);
  if (!ssl) { if (ctx_free) ctx_free(ctx); close((int)fd); dlclose(lib); return 0; }
  if (ssl_ctrl) {
    char* ch = dk_cstr_dup(host);
    ssl_ctrl(ssl, 55 /* SSL_CTRL_SET_TLSEXT_HOSTNAME */, 0 /* TLSEXT_NAMETYPE_host_name */, ch);
    free(ch);
  }
  ssl_set_fd(ssl, (int)fd);
  if (ssl_connect(ssl) != 1) {
    if (ssl_free) ssl_free(ssl);
    if (ctx_free) ctx_free(ctx);
    close((int)fd);
    dlclose(lib);
    return 0;
  }
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_tls < DK_MAX_HANDLES ? dk_next_tls++ : 0;
  if (id > 0) {
    dk_tls_conn_t* c = (dk_tls_conn_t*)malloc(sizeof(dk_tls_conn_t));
    c->fd = (int)fd; c->lib = lib; c->ctx = ctx; c->ssl = ssl;
    dk_tls_conns[id] = c;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  if (id == 0) {
    if (ssl_free) ssl_free(ssl);
    if (ctx_free) ctx_free(ctx);
    close((int)fd);
    dlclose(lib);
  }
  return id;
}

static inline int64_t dk_tls_send(int64_t id, dk_str_t data) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_tls_conns[id]) return -1;
  dk_tls_conn_t* c = dk_tls_conns[id];
  int (*ssl_write)(void*, const void*, int) = (int (*)(void*, const void*, int))dlsym(c->lib, "SSL_write");
  if (!ssl_write) return -1;
  int n = ssl_write(c->ssl, data.data, (int)data.len);
  return n >= 0 ? (int64_t)n : -1;
}

static inline dk_str_t dk_tls_recv(int64_t id, int64_t max_bytes) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_tls_conns[id] || max_bytes <= 0) return dk_str_from_cstr("");
  dk_tls_conn_t* c = dk_tls_conns[id];
  int (*ssl_read)(void*, void*, int) = (int (*)(void*, void*, int))dlsym(c->lib, "SSL_read");
  if (!ssl_read) return dk_str_from_cstr("");
  char* buf = (char*)malloc((size_t)max_bytes + 1);
  int n = ssl_read(c->ssl, buf, (int)max_bytes);
  if (n <= 0) { free(buf); return dk_str_from_cstr(""); }
  buf[n] = '\0';
  dk_str_t res = { buf, (int64_t)n, NULL };
  return res;
}

static inline void dk_tls_close(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_tls_conns[id]) return;
  dk_tls_conn_t* c = dk_tls_conns[id];
  dk_tls_conns[id] = NULL;
  int (*ssl_shutdown)(void*) = (int (*)(void*))dlsym(c->lib, "SSL_shutdown");
  void (*ssl_free)(void*) = (void (*)(void*))dlsym(c->lib, "SSL_free");
  void (*ctx_free)(void*) = (void (*)(void*))dlsym(c->lib, "SSL_CTX_free");
  if (ssl_shutdown) ssl_shutdown(c->ssl);
  if (ssl_free) ssl_free(c->ssl);
  if (ctx_free) ctx_free(c->ctx);
  close(c->fd);
  dlclose(c->lib);
  free(c);
}

static inline dk_str_t dk_tls_https_get(dk_str_t host, int64_t port, dk_str_t path) {
  int64_t id = dk_tls_connect(host, port > 0 ? port : 443);
  if (id <= 0) return dk_str_from_cstr("");
  int64_t sb = dk_sb_new();
  dk_sb_append(sb, dk_str_from_cstr("GET "));
  dk_sb_append(sb, path.len > 0 ? path : dk_str_from_cstr("/"));
  dk_sb_append(sb, dk_str_from_cstr(" HTTP/1.1\r\nHost: "));
  dk_sb_append(sb, host);
  dk_sb_append(sb, dk_str_from_cstr("\r\nConnection: close\r\nUser-Agent: DeduKt/0.9.6\r\n\r\n"));
  dk_str_t req = dk_sb_to_str(sb);
  dk_sb_free(sb);
  dk_tls_send(id, req);
  free(req.data);
  int64_t rsb = dk_sb_new();
  for (;;) {
    dk_str_t chunk = dk_tls_recv(id, 4096);
    if (chunk.len <= 0) { if (chunk.data) free(chunk.data); break; }
    dk_sb_append(rsb, chunk);
    free(chunk.data);
  }
  dk_tls_close(id);
  dk_str_t res = dk_sb_to_str(rsb);
  dk_sb_free(rsb);
  return res;
}

/* --- dedukt.compress & dedukt.archive (CRC32, RLE, runtime zlib, POSIX USTAR TAR) --- */
static inline int64_t dk_compress_crc32(dk_str_t data) {
  uint32_t crc = 0xFFFFFFFFu;
  for (int64_t i = 0; i < data.len; i++) {
    crc ^= (uint8_t)data.data[i];
    for (int b = 0; b < 8; b++) {
      crc = (crc & 1u) ? ((crc >> 1) ^ 0xEDB88320u) : (crc >> 1);
    }
  }
  return (int64_t)(uint32_t)(~crc);
}

static inline dk_str_t dk_compress_rle_encode(dk_str_t data) {
  int64_t sb = dk_sb_new();
  int64_t i = 0;
  while (i < data.len) {
    char c = data.data[i];
    int64_t run = 1;
    while (i + run < data.len && data.data[i + run] == c && run < 255) run++;
    unsigned char pair[2] = { (unsigned char)run, (unsigned char)c };
    dk_sb_append(sb, dk_str_from_len((const char*)pair, 2));
    i += run;
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  return res;
}

static inline dk_str_t dk_compress_rle_decode(dk_str_t data) {
  int64_t sb = dk_sb_new();
  for (int64_t i = 0; i + 1 < data.len; i += 2) {
    int run = (unsigned char)data.data[i];
    char c = data.data[i + 1];
    char tmp[256];
    memset(tmp, c, (size_t)run);
    dk_sb_append(sb, dk_str_from_len(tmp, (int64_t)run));
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  return res;
}

static inline bool dk_compress_zlib_available(void) {
  void* lib = dlopen("libz.so.1", RTLD_LAZY);
  if (!lib) lib = dlopen("libz.so", RTLD_LAZY);
  if (!lib) return false;
  void* s = dlsym(lib, "compress2");
  dlclose(lib);
  return s != NULL;
}

static inline dk_str_t dk_compress_zlib_compress(dk_str_t data) {
  void* lib = dlopen("libz.so.1", RTLD_LAZY);
  if (!lib) lib = dlopen("libz.so", RTLD_LAZY);
  if (!lib) return dk_str_from_cstr("");
  unsigned long (*cbound)(unsigned long) = (unsigned long (*)(unsigned long))dlsym(lib, "compressBound");
  int (*comp2)(unsigned char*, unsigned long*, const unsigned char*, unsigned long, int) =
      (int (*)(unsigned char*, unsigned long*, const unsigned char*, unsigned long, int))dlsym(lib, "compress2");
  if (!cbound || !comp2) { dlclose(lib); return dk_str_from_cstr(""); }
  unsigned long dlen = cbound((unsigned long)data.len);
  unsigned char* out = (unsigned char*)malloc((size_t)dlen);
  int rc = comp2(out, &dlen, (const unsigned char*)data.data, (unsigned long)data.len, 6);
  dlclose(lib);
  if (rc != 0) { free(out); return dk_str_from_cstr(""); }
  dk_str_t raw = { (char*)out, (int64_t)dlen, NULL };
  dk_str_t hex = dk_codec_hex_encode(raw);
  free(out);
  return hex;
}

static inline dk_str_t dk_compress_zlib_decompress(dk_str_t hex_data, int64_t max_out) {
  if (max_out <= 0) max_out = 65536;
  void* lib = dlopen("libz.so.1", RTLD_LAZY);
  if (!lib) lib = dlopen("libz.so", RTLD_LAZY);
  if (!lib) return dk_str_from_cstr("");
  int (*uncomp)(unsigned char*, unsigned long*, const unsigned char*, unsigned long) =
      (int (*)(unsigned char*, unsigned long*, const unsigned char*, unsigned long))dlsym(lib, "uncompress");
  if (!uncomp) { dlclose(lib); return dk_str_from_cstr(""); }
  dk_str_t raw = dk_codec_hex_decode(hex_data);
  unsigned long dlen = (unsigned long)max_out;
  unsigned char* out = (unsigned char*)malloc((size_t)dlen + 1);
  int rc = uncomp(out, &dlen, (const unsigned char*)raw.data, (unsigned long)raw.len);
  free(raw.data);
  dlclose(lib);
  if (rc != 0) { free(out); return dk_str_from_cstr(""); }
  out[dlen] = '\0';
  dk_str_t res = { (char*)out, (int64_t)dlen, NULL };
  return res;
}

static inline bool dk_archive_tar_create(dk_str_t tar_path, dk_list_str_t file_paths) {
  char* tp = dk_cstr_dup(tar_path);
  FILE* out = fopen(tp, "wb");
  free(tp);
  if (!out) return false;
  for (int64_t i = 0; i < file_paths.len; i++) {
    char* fp = dk_cstr_dup(file_paths.data[i]);
    FILE* in = fopen(fp, "rb");
    if (!in) { free(fp); fclose(out); return false; }
    fseek(in, 0, SEEK_END);
    long fsz = ftell(in);
    fseek(in, 0, SEEK_SET);
    if (fsz < 0) { fclose(in); free(fp); fclose(out); return false; }
    const char* base = strrchr(fp, '/');
    base = base ? base + 1 : fp;
    unsigned char hdr[512];
    memset(hdr, 0, sizeof(hdr));
    strncpy((char*)hdr, base, 99);
    snprintf((char*)hdr + 100, 8, "%07o", 0644);
    snprintf((char*)hdr + 108, 8, "%07o", 0);
    snprintf((char*)hdr + 116, 8, "%07o", 0);
    snprintf((char*)hdr + 124, 12, "%011lo", (unsigned long)fsz);
    snprintf((char*)hdr + 136, 12, "%011lo", (unsigned long)time(NULL));
    memset(hdr + 148, ' ', 8);
    hdr[156] = '0';
    memcpy(hdr + 257, "ustar", 6);
    memcpy(hdr + 263, "00", 2);
    unsigned int csum = 0;
    for (int k = 0; k < 512; k++) csum += hdr[k];
    snprintf((char*)hdr + 148, 7, "%06o", csum);
    hdr[155] = ' ';
    fwrite(hdr, 1, 512, out);
    unsigned char buf[512];
    long rem = fsz;
    while (rem > 0) {
      size_t chunk = rem > 512 ? 512 : (size_t)rem;
      memset(buf, 0, 512);
      (void)fread(buf, 1, chunk, in);
      fwrite(buf, 1, 512, out);
      rem -= (long)chunk;
    }
    fclose(in);
    free(fp);
  }
  unsigned char zeros[1024];
  memset(zeros, 0, sizeof(zeros));
  fwrite(zeros, 1, 1024, out);
  fclose(out);
  return true;
}

static inline dk_list_str_t dk_archive_tar_list(dk_str_t tar_path) {
  dk_list_str_t res = dk_list_str_empty();
  char* tp = dk_cstr_dup(tar_path);
  FILE* f = fopen(tp, "rb");
  free(tp);
  if (!f) return res;
  unsigned char hdr[512];
  while (fread(hdr, 1, 512, f) == 512) {
    if (hdr[0] == '\0') break;
    char name[101];
    memcpy(name, hdr, 100);
    name[100] = '\0';
    res = dk_list_str_push(res, dk_str_from_cstr(name));
    unsigned long fsz = strtoul((const char*)hdr + 124, NULL, 8);
    long skip = (long)(((fsz + 511UL) / 512UL) * 512UL);
    fseek(f, skip, SEEK_CUR);
  }
  fclose(f);
  return res;
}

static inline bool dk_archive_tar_extract(dk_str_t tar_path, dk_str_t dest_dir) {
  char* tp = dk_cstr_dup(tar_path);
  char* dd = dk_cstr_dup(dest_dir);
  FILE* f = fopen(tp, "rb");
  free(tp);
  if (!f) { free(dd); return false; }
  unsigned char hdr[512];
  while (fread(hdr, 1, 512, f) == 512) {
    if (hdr[0] == '\0') break;
    char name[101];
    memcpy(name, hdr, 100);
    name[100] = '\0';
    unsigned long fsz = strtoul((const char*)hdr + 124, NULL, 8);
    size_t pcap = strlen(dd) + strlen(name) + 4;
    char* out_p = (char*)malloc(pcap);
    snprintf(out_p, pcap, "%s/%s", dd, name);
    FILE* out = fopen(out_p, "wb");
    free(out_p);
    unsigned long rem = fsz;
    unsigned char blk[512];
    while (rem > 0) {
      if (fread(blk, 1, 512, f) != 512) break;
      size_t take = rem > 512 ? 512 : (size_t)rem;
      if (out) fwrite(blk, 1, take, out);
      rem -= (unsigned long)take;
    }
    if (out) fclose(out);
  }
  fclose(f);
  free(dd);
  return true;
}

/* --- dedukt.toml (TOML Config Parser) --- */
static inline dk_str_t dk_toml_find_raw(dk_str_t doc, dk_str_t section, dk_str_t key, bool* found) {
  *found = false;
  char* cd = dk_cstr_dup(doc);
  char* csec = dk_cstr_dup(section);
  char* ckey = dk_cstr_dup(key);
  char cur_sec[256] = "";
  const char* p = cd;
  dk_str_t result = dk_str_from_cstr("");
  while (*p) {
    const char* nl = strchr(p, '\n');
    size_t llen = nl ? (size_t)(nl - p) : strlen(p);
    char* line = (char*)malloc(llen + 1);
    memcpy(line, p, llen);
    line[llen] = '\0';
    char* s = line;
    while (*s == ' ' || *s == '\t' || *s == '\r') s++;
    if (*s == '[') {
      char* rb = strchr(s + 1, ']');
      if (rb) {
        size_t sl = (size_t)(rb - (s + 1));
        if (sl >= sizeof(cur_sec)) sl = sizeof(cur_sec) - 1;
        memcpy(cur_sec, s + 1, sl);
        cur_sec[sl] = '\0';
      }
    } else if (*s && *s != '#') {
      char* eq = strchr(s, '=');
      if (eq && strcmp(cur_sec, csec) == 0) {
        char* ke = eq;
        while (ke > s && (ke[-1] == ' ' || ke[-1] == '\t')) ke--;
        size_t kl = (size_t)(ke - s);
        if (kl == strlen(ckey) && memcmp(s, ckey, kl) == 0) {
          char* v = eq + 1;
          while (*v == ' ' || *v == '\t') v++;
          /* strip trailing comment outside quotes */
          if (*v == '"') {
            v++;
            char* ve = strchr(v, '"');
            if (ve) *ve = '\0';
          } else {
            char* hash = strchr(v, '#');
            if (hash) *hash = '\0';
            size_t vl = strlen(v);
            while (vl > 0 && (v[vl - 1] == ' ' || v[vl - 1] == '\t' || v[vl - 1] == '\r')) vl--;
            v[vl] = '\0';
          }
          *found = true;
          free(result.data);
          result = dk_str_from_cstr(v);
          free(line);
          break;
        }
      }
    }
    free(line);
    if (!nl) break;
    p = nl + 1;
  }
  free(cd); free(csec); free(ckey);
  return result;
}

static inline bool dk_toml_has_key(dk_str_t doc, dk_str_t sec, dk_str_t key) {
  bool ok = false;
  dk_str_t v = dk_toml_find_raw(doc, sec, key, &ok);
  free(v.data);
  return ok;
}

static inline dk_str_t dk_toml_get_str(dk_str_t doc, dk_str_t sec, dk_str_t key) {
  bool ok = false;
  return dk_toml_find_raw(doc, sec, key, &ok);
}

static inline int64_t dk_toml_get_int(dk_str_t doc, dk_str_t sec, dk_str_t key) {
  bool ok = false;
  dk_str_t v = dk_toml_find_raw(doc, sec, key, &ok);
  int64_t n = ok ? (int64_t)strtoll(v.data, NULL, 10) : 0;
  free(v.data);
  return n;
}

static inline bool dk_toml_get_bool(dk_str_t doc, dk_str_t sec, dk_str_t key) {
  bool ok = false;
  dk_str_t v = dk_toml_find_raw(doc, sec, key, &ok);
  bool b = ok && strcmp(v.data, "true") == 0;
  free(v.data);
  return b;
}

/* --- dedukt.xml (XML Text, Attribute Extraction & Escaping) --- */
static inline dk_str_t dk_xml_get_text(dk_str_t doc, dk_str_t tag) {
  char* cd = dk_cstr_dup(doc);
  char* ct = dk_cstr_dup(tag);
  size_t tlen = strlen(ct);
  const char* p = cd;
  dk_str_t res = dk_str_from_cstr("");
  while ((p = strchr(p, '<')) != NULL) {
    if (strncmp(p + 1, ct, tlen) == 0 && (p[1 + tlen] == '>' || p[1 + tlen] == ' ')) {
      const char* gt = strchr(p + 1 + tlen, '>');
      if (gt) {
        char close_tag[256];
        snprintf(close_tag, sizeof(close_tag), "</%s>", ct);
        const char* end = strstr(gt + 1, close_tag);
        if (end) {
          free(res.data);
          res = dk_str_from_len(gt + 1, (int64_t)(end - (gt + 1)));
          break;
        }
      }
    }
    p++;
  }
  free(cd); free(ct);
  return res;
}

static inline dk_str_t dk_xml_get_attr(dk_str_t doc, dk_str_t tag, dk_str_t attr) {
  char* cd = dk_cstr_dup(doc);
  char* ct = dk_cstr_dup(tag);
  char* ca = dk_cstr_dup(attr);
  size_t tlen = strlen(ct);
  size_t alen = strlen(ca);
  const char* p = cd;
  dk_str_t res = dk_str_from_cstr("");
  while ((p = strchr(p, '<')) != NULL) {
    if (strncmp(p + 1, ct, tlen) == 0 && (p[1 + tlen] == ' ' || p[1 + tlen] == '>')) {
      const char* gt = strchr(p + 1 + tlen, '>');
      if (gt) {
        const char* q = p + 1 + tlen;
        while (q < gt) {
          const char* hit = strstr(q, ca);
          if (!hit || hit >= gt) break;
          if (hit[alen] == '=' && (hit[alen + 1] == '"' || hit[alen + 1] == '\'')) {
            char quote = hit[alen + 1];
            const char* vs = hit + alen + 2;
            const char* ve = strchr(vs, quote);
            if (ve && ve < gt) {
              free(res.data);
              res = dk_str_from_len(vs, (int64_t)(ve - vs));
              break;
            }
          }
          q = hit + 1;
        }
        break;
      }
    }
    p++;
  }
  free(cd); free(ct); free(ca);
  return res;
}

static inline dk_str_t dk_xml_escape(dk_str_t s) {
  int64_t sb = dk_sb_new();
  for (int64_t i = 0; i < s.len; i++) {
    char c = s.data[i];
    if (c == '&') dk_sb_append(sb, dk_str_from_cstr("&amp;"));
    else if (c == '<') dk_sb_append(sb, dk_str_from_cstr("&lt;"));
    else if (c == '>') dk_sb_append(sb, dk_str_from_cstr("&gt;"));
    else if (c == '"') dk_sb_append(sb, dk_str_from_cstr("&quot;"));
    else if (c == '\'') dk_sb_append(sb, dk_str_from_cstr("&apos;"));
    else dk_sb_append(sb, dk_str_from_len(&c, 1));
  }
  dk_str_t res = dk_sb_to_str(sb);
  dk_sb_free(sb);
  return res;
}

/* --- dedukt.url (Structured URL Parsing) --- */
static inline dk_str_t dk_url_scheme(dk_str_t url) {
  int64_t idx = dk_str_index_of(url, dk_str_from_cstr("://"));
  return idx > 0 ? dk_str_from_len(url.data, idx) : dk_str_from_cstr("");
}

static inline dk_str_t dk_url_host(dk_str_t url) {
  int64_t start = dk_str_index_of(url, dk_str_from_cstr("://"));
  start = start >= 0 ? start + 3 : 0;
  int64_t end = start;
  while (end < url.len && url.data[end] != '/' && url.data[end] != ':' && url.data[end] != '?') end++;
  return dk_str_from_len(url.data + start, end - start);
}

static inline int64_t dk_url_port(dk_str_t url) {
  int64_t start = dk_str_index_of(url, dk_str_from_cstr("://"));
  int64_t hstart = start >= 0 ? start + 3 : 0;
  int64_t p = hstart;
  while (p < url.len && url.data[p] != '/' && url.data[p] != '?' && url.data[p] != ':') p++;
  if (p < url.len && url.data[p] == ':') {
    char buf[16]; int bi = 0; p++;
    while (p < url.len && isdigit((unsigned char)url.data[p]) && bi < 15) buf[bi++] = url.data[p++];
    buf[bi] = '\0';
    return bi > 0 ? (int64_t)strtoll(buf, NULL, 10) : 0;
  }
  if (start == 5 && memcmp(url.data, "https", 5) == 0) return 443;
  if (start == 4 && memcmp(url.data, "http", 4) == 0) return 80;
  if (start == 3 && memcmp(url.data, "wss", 3) == 0) return 443;
  if (start == 2 && memcmp(url.data, "ws", 2) == 0) return 80;
  return 0;
}

static inline dk_str_t dk_url_path(dk_str_t url) {
  int64_t start = dk_str_index_of(url, dk_str_from_cstr("://"));
  int64_t p = start >= 0 ? start + 3 : 0;
  while (p < url.len && url.data[p] != '/' && url.data[p] != '?') p++;
  if (p >= url.len || url.data[p] == '?') return dk_str_from_cstr("/");
  int64_t end = p;
  while (end < url.len && url.data[end] != '?' && url.data[end] != '#') end++;
  return dk_str_from_len(url.data + p, end - p);
}

static inline dk_str_t dk_url_query(dk_str_t url) {
  int64_t q = dk_str_index_of(url, dk_str_from_cstr("?"));
  if (q < 0) return dk_str_from_cstr("");
  int64_t start = q + 1;
  int64_t end = start;
  while (end < url.len && url.data[end] != '#') end++;
  return dk_str_from_len(url.data + start, end - start);
}

/* --- dedukt.gui Extensions (5x7 Bitmap Text, Resize, BMP Export, PPM Load) --- */
static inline int64_t dk_gui_width(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  return dk_gui_windows[id]->width;
}

static inline int64_t dk_gui_height(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return 0;
  return dk_gui_windows[id]->height;
}

static inline bool dk_gui_resize(int64_t id, int64_t width, int64_t height) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return false;
  if (width <= 0 || height <= 0 || width > 8192 || height > 8192) return false;
  dk_gui_window_t* w = dk_gui_windows[id];
  uint32_t* np = (uint32_t*)calloc((size_t)(width * height), sizeof(uint32_t));
  if (!np) return false;
  free(w->pixels);
  w->pixels = np;
  w->width = width;
  w->height = height;
  return true;
}

/* Compact 5x7 uppercase/digits/symbol bitmap font (5 columns of 7 bits each) */
static inline void dk_gui_glyph5x7(char c, unsigned char cols[5]) {
  unsigned char uc = (unsigned char)toupper((unsigned char)c);
  memset(cols, 0, 5);
  switch (uc) {
    case 'A': { unsigned char g[5]={0x7E,0x11,0x11,0x11,0x7E}; memcpy(cols,g,5); break; }
    case 'B': { unsigned char g[5]={0x7F,0x49,0x49,0x49,0x36}; memcpy(cols,g,5); break; }
    case 'C': { unsigned char g[5]={0x3E,0x41,0x41,0x41,0x22}; memcpy(cols,g,5); break; }
    case 'D': { unsigned char g[5]={0x7F,0x41,0x41,0x22,0x1C}; memcpy(cols,g,5); break; }
    case 'E': { unsigned char g[5]={0x7F,0x49,0x49,0x49,0x41}; memcpy(cols,g,5); break; }
    case 'F': { unsigned char g[5]={0x7F,0x09,0x09,0x09,0x01}; memcpy(cols,g,5); break; }
    case 'G': { unsigned char g[5]={0x3E,0x41,0x49,0x49,0x7A}; memcpy(cols,g,5); break; }
    case 'H': { unsigned char g[5]={0x7F,0x08,0x08,0x08,0x7F}; memcpy(cols,g,5); break; }
    case 'I': { unsigned char g[5]={0x00,0x41,0x7F,0x41,0x00}; memcpy(cols,g,5); break; }
    case 'J': { unsigned char g[5]={0x20,0x40,0x41,0x3F,0x01}; memcpy(cols,g,5); break; }
    case 'K': { unsigned char g[5]={0x7F,0x08,0x14,0x22,0x41}; memcpy(cols,g,5); break; }
    case 'L': { unsigned char g[5]={0x7F,0x40,0x40,0x40,0x40}; memcpy(cols,g,5); break; }
    case 'M': { unsigned char g[5]={0x7F,0x02,0x0C,0x02,0x7F}; memcpy(cols,g,5); break; }
    case 'N': { unsigned char g[5]={0x7F,0x04,0x08,0x10,0x7F}; memcpy(cols,g,5); break; }
    case 'O': { unsigned char g[5]={0x3E,0x41,0x41,0x41,0x3E}; memcpy(cols,g,5); break; }
    case 'P': { unsigned char g[5]={0x7F,0x09,0x09,0x09,0x06}; memcpy(cols,g,5); break; }
    case 'Q': { unsigned char g[5]={0x3E,0x41,0x51,0x21,0x5E}; memcpy(cols,g,5); break; }
    case 'R': { unsigned char g[5]={0x7F,0x09,0x19,0x29,0x46}; memcpy(cols,g,5); break; }
    case 'S': { unsigned char g[5]={0x46,0x49,0x49,0x49,0x31}; memcpy(cols,g,5); break; }
    case 'T': { unsigned char g[5]={0x01,0x01,0x7F,0x01,0x01}; memcpy(cols,g,5); break; }
    case 'U': { unsigned char g[5]={0x3F,0x40,0x40,0x40,0x3F}; memcpy(cols,g,5); break; }
    case 'V': { unsigned char g[5]={0x1F,0x20,0x40,0x20,0x1F}; memcpy(cols,g,5); break; }
    case 'W': { unsigned char g[5]={0x3F,0x40,0x38,0x40,0x3F}; memcpy(cols,g,5); break; }
    case 'X': { unsigned char g[5]={0x63,0x14,0x08,0x14,0x63}; memcpy(cols,g,5); break; }
    case 'Y': { unsigned char g[5]={0x07,0x08,0x70,0x08,0x07}; memcpy(cols,g,5); break; }
    case 'Z': { unsigned char g[5]={0x61,0x51,0x49,0x45,0x43}; memcpy(cols,g,5); break; }
    case '0': { unsigned char g[5]={0x3E,0x51,0x49,0x45,0x3E}; memcpy(cols,g,5); break; }
    case '1': { unsigned char g[5]={0x00,0x42,0x7F,0x40,0x00}; memcpy(cols,g,5); break; }
    case '2': { unsigned char g[5]={0x42,0x61,0x51,0x49,0x46}; memcpy(cols,g,5); break; }
    case '3': { unsigned char g[5]={0x21,0x41,0x45,0x4B,0x31}; memcpy(cols,g,5); break; }
    case '4': { unsigned char g[5]={0x18,0x14,0x12,0x7F,0x10}; memcpy(cols,g,5); break; }
    case '5': { unsigned char g[5]={0x27,0x45,0x45,0x45,0x39}; memcpy(cols,g,5); break; }
    case '6': { unsigned char g[5]={0x3C,0x4A,0x49,0x49,0x30}; memcpy(cols,g,5); break; }
    case '7': { unsigned char g[5]={0x01,0x71,0x09,0x05,0x03}; memcpy(cols,g,5); break; }
    case '8': { unsigned char g[5]={0x36,0x49,0x49,0x49,0x36}; memcpy(cols,g,5); break; }
    case '9': { unsigned char g[5]={0x06,0x49,0x49,0x29,0x1E}; memcpy(cols,g,5); break; }
    case '!': { unsigned char g[5]={0x00,0x00,0x5F,0x00,0x00}; memcpy(cols,g,5); break; }
    case '.': { unsigned char g[5]={0x00,0x60,0x60,0x00,0x00}; memcpy(cols,g,5); break; }
    case ':': { unsigned char g[5]={0x00,0x36,0x36,0x00,0x00}; memcpy(cols,g,5); break; }
    case '-': { unsigned char g[5]={0x08,0x08,0x08,0x08,0x08}; memcpy(cols,g,5); break; }
    default: break;
  }
}

static inline void dk_gui_draw_text(int64_t id, int64_t x, int64_t y, dk_str_t text, int64_t scale, int64_t rgb) {
  if (scale < 1) scale = 1;
  for (int64_t i = 0; i < text.len; i++) {
    unsigned char cols[5];
    dk_gui_glyph5x7(text.data[i], cols);
    int64_t gx = x + i * 6 * scale;
    for (int cx = 0; cx < 5; cx++) {
      for (int cy = 0; cy < 7; cy++) {
        if ((cols[cx] >> cy) & 1u) {
          dk_gui_fill_rect(id, gx + cx * scale, y + cy * scale, scale, scale, rgb);
        }
      }
    }
  }
}

static inline bool dk_gui_save_bmp(int64_t id, dk_str_t path) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return false;
  dk_gui_window_t* w = dk_gui_windows[id];
  char* cp = dk_cstr_dup(path);
  FILE* f = fopen(cp, "wb");
  free(cp);
  if (!f) return false;
  uint32_t row_stride = ((uint32_t)w->width * 3u + 3u) & ~3u;
  uint32_t img_size = row_stride * (uint32_t)w->height;
  uint32_t file_size = 54u + img_size;
  unsigned char hdr[54];
  memset(hdr, 0, sizeof(hdr));
  hdr[0] = 'B'; hdr[1] = 'M';
  memcpy(hdr + 2, &file_size, 4);
  uint32_t off = 54u, bi_sz = 40u, ww = (uint32_t)w->width, hh = (uint32_t)w->height;
  uint16_t planes = 1, bpp = 24;
  memcpy(hdr + 10, &off, 4);
  memcpy(hdr + 14, &bi_sz, 4);
  memcpy(hdr + 18, &ww, 4);
  memcpy(hdr + 22, &hh, 4);
  memcpy(hdr + 26, &planes, 2);
  memcpy(hdr + 28, &bpp, 2);
  memcpy(hdr + 34, &img_size, 4);
  fwrite(hdr, 1, 54, f);
  unsigned char* row = (unsigned char*)calloc(1, row_stride);
  for (int64_t py = w->height - 1; py >= 0; py--) {
    for (int64_t px = 0; px < w->width; px++) {
      uint32_t c = w->pixels[py * w->width + px];
      row[px * 3 + 0] = (unsigned char)(c & 0xFFu);
      row[px * 3 + 1] = (unsigned char)((c >> 8) & 0xFFu);
      row[px * 3 + 2] = (unsigned char)((c >> 16) & 0xFFu);
    }
    fwrite(row, 1, row_stride, f);
  }
  free(row);
  fclose(f);
  return true;
}

static inline bool dk_gui_load_ppm(int64_t id, dk_str_t path) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_gui_windows[id]) return false;
  char* cp = dk_cstr_dup(path);
  FILE* f = fopen(cp, "rb");
  free(cp);
  if (!f) return false;
  char magic[4] = {0};
  int w = 0, h = 0, maxv = 0;
  if (fscanf(f, "%3s %d %d %d", magic, &w, &h, &maxv) != 4 || strcmp(magic, "P6") != 0 || w <= 0 || h <= 0) {
    fclose(f); return false;
  }
  (void)fgetc(f); /* single whitespace separator */
  if (!dk_gui_resize(id, (int64_t)w, (int64_t)h)) { fclose(f); return false; }
  dk_gui_window_t* win = dk_gui_windows[id];
  int64_t total = (int64_t)w * (int64_t)h;
  for (int64_t i = 0; i < total; i++) {
    unsigned char rgb[3];
    if (fread(rgb, 1, 3, f) != 3) break;
    win->pixels[i] = 0xFF000000u | ((uint32_t)rgb[0] << 16) | ((uint32_t)rgb[1] << 8) | (uint32_t)rgb[2];
  }
  fclose(f);
  return true;
}

/* --- dedukt.audio (16-bit PCM Audio Buffer & Standard RIFF/WAVE Export) --- */
typedef struct {
  int64_t sample_rate;
  int64_t len;
  int16_t* samples;
} dk_audio_t;

static dk_audio_t* dk_audios[DK_MAX_HANDLES];
static int64_t dk_next_audio = 1;

static inline int64_t dk_audio_new(int64_t sample_rate, int64_t num_samples) {
  if (sample_rate <= 0 || num_samples <= 0) return 0;
  pthread_mutex_lock(&dk_handle_mu);
  int64_t id = dk_next_audio < DK_MAX_HANDLES ? dk_next_audio++ : 0;
  if (id > 0) {
    dk_audio_t* a = (dk_audio_t*)malloc(sizeof(dk_audio_t));
    a->sample_rate = sample_rate;
    a->len = num_samples;
    a->samples = (int16_t*)calloc((size_t)num_samples, sizeof(int16_t));
    dk_audios[id] = a;
  }
  pthread_mutex_unlock(&dk_handle_mu);
  return id;
}

static inline void dk_audio_set_sample(int64_t id, int64_t idx, int64_t val) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_audios[id]) return;
  if (idx < 0 || idx >= dk_audios[id]->len) return;
  if (val > 32767) val = 32767;
  if (val < -32768) val = -32768;
  dk_audios[id]->samples[idx] = (int16_t)val;
}

static inline int64_t dk_audio_get_sample(int64_t id, int64_t idx) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_audios[id]) return 0;
  if (idx < 0 || idx >= dk_audios[id]->len) return 0;
  return (int64_t)dk_audios[id]->samples[idx];
}

static inline void dk_audio_gen_sine(int64_t id, double freq_hz, double amp, int64_t start, int64_t count) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_audios[id]) return;
  dk_audio_t* a = dk_audios[id];
  if (start < 0) start = 0;
  int64_t end = start + count;
  if (end > a->len) end = a->len;
  const double two_pi = 6.28318530717958647692;
  for (int64_t i = start; i < end; i++) {
    double t = (double)(i - start) / (double)a->sample_rate;
    double v = sin(two_pi * freq_hz * t) * amp * 32767.0;
    int64_t iv = (int64_t)v;
    if (iv > 32767) iv = 32767;
    if (iv < -32768) iv = -32768;
    a->samples[i] = (int16_t)iv;
  }
}

static inline bool dk_audio_save_wav(int64_t id, dk_str_t path) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_audios[id]) return false;
  dk_audio_t* a = dk_audios[id];
  char* cp = dk_cstr_dup(path);
  FILE* f = fopen(cp, "wb");
  free(cp);
  if (!f) return false;
  uint32_t data_bytes = (uint32_t)(a->len * 2);
  uint32_t riff_size = 36u + data_bytes;
  uint32_t fmt_size = 16u;
  uint16_t audio_fmt = 1, channels = 1, block_align = 2, bits_per_sample = 16;
  uint32_t sr = (uint32_t)a->sample_rate;
  uint32_t byte_rate = sr * 2u;
  fwrite("RIFF", 1, 4, f); fwrite(&riff_size, 4, 1, f); fwrite("WAVE", 1, 4, f);
  fwrite("fmt ", 1, 4, f); fwrite(&fmt_size, 4, 1, f);
  fwrite(&audio_fmt, 2, 1, f); fwrite(&channels, 2, 1, f);
  fwrite(&sr, 4, 1, f); fwrite(&byte_rate, 4, 1, f);
  fwrite(&block_align, 2, 1, f); fwrite(&bits_per_sample, 2, 1, f);
  fwrite("data", 1, 4, f); fwrite(&data_bytes, 4, 1, f);
  fwrite(a->samples, sizeof(int16_t), (size_t)a->len, f);
  fclose(f);
  return true;
}

static inline void dk_audio_free(int64_t id) {
  if (id <= 0 || id >= DK_MAX_HANDLES || !dk_audios[id]) return;
  free(dk_audios[id]->samples);
  free(dk_audios[id]);
  dk_audios[id] = NULL;
}

#endif /* DEDUKT_RT_H */
