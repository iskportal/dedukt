# 107. Mathematical Examples

```dedukt
2D Geometry & Nested Contexts (Verified, Output: 7)

{
  Vec2 := { x : Int; y : Int; };
  Segment := { start : Vec2; stop : Vec2; };

  manhattan : (s : Segment) -> Int := {
    mut dx : Int := s.stop.x - s.start.x;
    mut dy : Int := s.stop.y - s.start.y;
    if (dx < 0) { dx <- 0 - dx; };
    if (dy < 0) { dy <- 0 - dy; };
    dx + dy;
  };

  a : Vec2 := Vec2{1, 5};
  b : Vec2 := Vec2{4, 1};
  s : Segment := Segment{a, b};
  println{manhattan{s}};
}
```
