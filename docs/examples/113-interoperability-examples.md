# 113. Interoperability Examples

Verified with `build/dkc build square_lib.dk ./libdemo.so --lib`:

```dedukt
{
  @export("dk_square")
  square : (x : Int) -> Int := { x * x; };
}
```

Emits `libdemo.h` (`int64_t dk_square(int64_t x);`) linkable directly from C, C++, Python (`ctypes`), and Fortran (`ISO_C_BINDING`).
