// Candy Drift / 糖霜漂漂 - the game rules, proved.
//
// Everything here is a pure function on whole numbers: no drawing, no network,
// no clock, no randomness of its own. Time is counted in ticks (60 a second).
// Each proved promise carries the number (R1-R12) that SPEC.md gives it.
// `npm run rules` proves this file and turns it into the JavaScript that the
// page runs, so the page has no second copy of any rule.

module Rules {
  // A whole number that JavaScript can hold as a plain number.
  newtype {:nativeType "number"} N = x: int | -4000000000000 <= x <= 4000000000000

  const CARS: N := 8

  // ---- items and attacks -------------------------------------------------
  const NONE: N := 0
  const BUBBLE: N := 1
  const CLOUD: N := 2
  const DASH: N := 3
  const SWAP: N := 4
  const GRAINS: N := 3 // as an attack: the sugar a backwards dash leaves

  const SEC: N := 60
  const DASH_TICKS: N := 120
  const PAD_TICKS: N := 60
  const SWAP_TICKS: N := 72
  const START_TICKS: N := 48

  predicate IsItem(i: N) { 0 <= i <= 4 }

  // ---- one car -----------------------------------------------------------
  // drift is counted in hundredths of a tick, so characters can charge at
  // slightly different speeds and still use whole numbers.
  datatype Car = Car(shield: N, item: N, boost: N, drift: N, cloud: N, spin: N, immune: N)

  function BoostCap(ch: N): (t: N)
    ensures 0 <= t <= 138
    ensures ch != 7 ==> t == 132
  { if ch == 7 then 138 else 132 }

  predicate Valid(c: Car, ch: N) {
    0 <= c.shield <= 1 && IsItem(c.item) && 0 <= c.boost <= BoostCap(ch) &&
    0 <= c.drift <= 20000 && 0 <= c.cloud <= 180 && 0 <= c.spin <= 60 && 0 <= c.immune <= 180
  }

  function Fresh(): (c: Car)
    ensures forall ch: N :: Valid(c, ch)
  { Car(0, 0, 0, 0, 0, 0, 0) }

  function Dec(x: N): (r: N)
    requires x >= 0
    ensures 0 <= r <= x
    ensures x > 0 ==> r == x - 1
  { if x > 0 then x - 1 else 0 }

  function Max(a: N, b: N): N { if a >= b then a else b }

  function ChargeRate(ch: N): (r: N)
    ensures 95 <= r <= 105
  { if ch == 1 then 105 else if ch == 7 then 95 else 100 }

  // One tick of time. R7: under a cotton cloud the drift never charges.
  function Tick(c: Car, ch: N, drifting: bool, turning: bool): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch)
    ensures r.boost <= c.boost
    ensures c.cloud > 0 ==> r.drift <= c.drift
    ensures r.shield == c.shield && r.item == c.item
  {
    var d :=
      if !drifting then 0
      else if turning && c.cloud == 0 && c.spin == 0 then
        (if c.drift + ChargeRate(ch) > 20000 then 20000 else c.drift + ChargeRate(ch))
      else c.drift;
    Car(c.shield, c.item, Dec(c.boost), d, Dec(c.cloud), Dec(c.spin), Dec(c.immune))
  }

  // 0 nothing, 1 white, 2 pink, 3 gold
  function Tier(drift: N): (t: N)
    ensures 0 <= t <= 3
  { if drift >= 13200 then 3 else if drift >= 7800 then 2 else if drift >= 3600 then 1 else 0 }

  function TierTicks(t: N, ch: N): (b: N)
    ensures 0 <= b <= BoostCap(ch)
  { if t == 3 then BoostCap(ch) else if t == 2 then 72 else if t == 1 then 30 else 0 }

  // R7: a new boost keeps the longer time; it never adds up.
  function GiveBoost(c: Car, ch: N, t: N): (r: Car)
    requires Valid(c, ch) && 0 <= t <= BoostCap(ch)
    ensures Valid(r, ch)
    ensures r.boost == c.boost || r.boost == t
    ensures r.boost >= c.boost && r.boost >= t
    ensures r == c.(boost := r.boost)
  { c.(boost := Max(c.boost, t)) }

  function ReleaseDrift(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch)
    ensures r.drift == 0 && r.boost >= c.boost
    ensures r.boost == c.boost || r.boost == TierTicks(Tier(c.drift), ch)
  { GiveBoost(c, ch, TierTicks(Tier(c.drift), ch)).(drift := 0) }

  // ---- shield and attacks (R3) -------------------------------------------
  function SpinTicks(kind: N, ch: N): (t: N)
    ensures 0 <= t <= 60
  { if kind == BUBBLE then (if ch == 5 then 57 else 60)
    else if kind == GRAINS then (if ch == 5 then 45 else 48) else 0 }

  datatype Hit = Hit(car: Car, landed: bool, broke: bool)

  function Attack(c: Car, ch: N, kind: N): (r: Hit)
    requires Valid(c, ch) && 1 <= kind <= 4
    ensures Valid(r.car, ch)
    // a shield absorbs exactly one attack, whatever it is
    ensures c.immune == 0 && c.shield == 1 ==> !r.landed && r.broke && r.car == c.(shield := 0)
    ensures c.immune == 0 && c.shield == 0 ==> r.landed && !r.broke
    // while immune nothing happens and the shield is kept
    ensures c.immune > 0 ==> r.car == c && !r.landed && !r.broke
    ensures r.car.item == c.item && r.car.shield <= c.shield
  {
    if c.immune > 0 then Hit(c, false, false)
    else if c.shield == 1 then Hit(c.(shield := 0), false, true)
    else if kind == CLOUD then Hit(c.(cloud := 180), true, false)
    else if kind == SWAP then Hit(c.(immune := 120), true, false)
    else Hit(c.(spin := SpinTicks(kind, ch), immune := SpinTicks(kind, ch) + 120, boost := 0, drift := 0), true, false)
  }

  lemma SecondAttackLands(c: Car, ch: N, a: N, b: N)
    requires Valid(c, ch) && 1 <= a <= 4 && 1 <= b <= 4 && c.immune == 0 && c.shield == 1
    ensures Attack(Attack(c, ch, a).car, ch, b).landed
  {}

  // walls, other cars and falling off
  function Bump(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch) && r.shield == c.shield && r.item == c.item
  { c.(drift := 0) }

  // ---- using an item (R4) ------------------------------------------------
  // what happens: 0 nothing, 10+item forwards, 20+item backwards
  datatype Use = Use(car: Car, what: N)

  function UseItem(c: Car, ch: N, forward: bool, hasTarget: bool): (r: Use)
    requires Valid(c, ch)
    ensures Valid(r.car, ch)
    ensures r.what == 0 ==> r.car == c                      // nothing wasted
    ensures r.what != 0 && r.what != 14 ==> r.car.item == 0 // used up
    ensures r.what == 14 ==> r.car == c                     // a swap pays when it lands
    ensures forward && !hasTarget && (c.item == CLOUD || c.item == SWAP) ==> r.what == 0
    ensures !forward && c.item == SWAP && c.shield == 1 ==> r.what == 0
    ensures !forward && c.item == SWAP && c.shield == 0 ==> r.what == 24 && r.car.shield == 1
    ensures r.car.shield != c.shield ==> r.what == 24
  {
    if c.item == NONE || c.spin > 0 then Blocked(c, forward)
    else if c.item == BUBBLE then Use(c.(item := 0), if forward then 11 else 21)
    else if c.item == CLOUD then
      if forward then (if hasTarget then Use(c.(item := 0), 12) else Use(c, 0)) else Use(c.(item := 0), 22)
    else if c.item == DASH then
      if forward then Use(GiveBoost(c, ch, DASH_TICKS).(item := 0), 13) else Use(c.(item := 0), 23)
    else ShieldOrSwap(c, forward, hasTarget)
  }

  function ShieldOrSwap(c: Car, forward: bool, hasTarget: bool): Use {
    if forward then (if hasTarget then Use(c, 14) else Use(c, 0))
    else if c.shield == 0 then Use(c.(item := 0, shield := 1), 24) else Use(c, 0)
  }

  // spinning out does not stop you from putting a shield on
  function Blocked(c: Car, forward: bool): Use {
    if c.item == SWAP && !forward then ShieldOrSwap(c, false, false) else Use(c, 0)
  }

  function PickUp(c: Car, ch: N, item: N): (r: Car)
    requires Valid(c, ch) && 1 <= item <= 4
    ensures Valid(r, ch)
    ensures c.item != 0 ==> r == c
    ensures c.item == 0 ==> r == c.(item := item)
  { if c.item == 0 then c.(item := item) else c }

  // the swap candy is paid for at the moment the swap lands
  function SpendSwap(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch) && r.item != SWAP && r.shield == c.shield
    ensures c.item != SWAP ==> r == c
  { if c.item == SWAP then c.(item := NONE) else c }

  // the one who swapped: safe for 2 s and 1.2 s of boost, shield untouched
  function SwapDone(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch) && r.shield == c.shield && r.item == c.item && r.immune >= 120 && r.boost >= SWAP_TICKS
  { GiveBoost(c, ch, SWAP_TICKS).(immune := Max(c.immune, 120)) }

  // a guest's copy of a car the host has already ruled "hit": bare, so the hit lands the same way
  function CalmHit(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch) && r.immune == 0 && r.shield == 0 && r.item == c.item
  { c.(immune := 0, shield := 0) }

  // R6: near the end every swap candy turns into a dash
  function CalmDown(c: Car, ch: N): (r: Car)
    requires Valid(c, ch)
    ensures Valid(r, ch) && r.item != SWAP
  { if c.item == SWAP then c.(item := DASH) else c }

  // ---- what a jar gives (R5, R6) -----------------------------------------
  function Chance(rank: N, late: bool, item: N): (p: N)
    ensures 0 <= p <= 100
    ensures item == SWAP && (rank <= 5 || late) ==> p == 0
  {
    if rank <= 2 then (if item == 1 then 65 else if item == 2 then 20 else if item == 3 then 15 else 0)
    else if rank <= 5 then (if item == 1 then 25 else if item == 2 then 45 else if item == 3 then 30 else 0)
    else if item == 1 then 15 else if item == 2 then 15
    else if item == 3 then (if late then 70 else 35)
    else if item == 4 then (if late then 0 else 35) else 0
  }

  lemma ChancesAddUp(rank: N, late: bool)
    ensures Chance(rank, late, 1) + Chance(rank, late, 2) + Chance(rank, late, 3) + Chance(rank, late, 4) == 100
  {}

  // r is a random number from 0 to 99
  // with fewer cars the last one still draws like an eighth, and the first like a first
  function FieldRank(place: N, field: N): (r: N)
    requires 1 <= place <= 8 && 1 <= field <= 8
    ensures 1 <= r <= 8
    ensures place == 1 ==> r == 1
    ensures field == 8 ==> r == place
    ensures field > 1 && place >= field ==> r == 8
  { if field <= 1 || place == 1 then 1 else if place >= field then 8 else if field == 8 then place else RankStep(place, field) }
  function RankStep(place: N, field: N): (r: N)
    requires 2 <= place < field < 8
    ensures 2 <= r <= 7
  { var up := place + (8 - field); if place * 2 >= field then up else place }

  function Roll(rank: N, late: bool, r: N): (item: N)
    requires 0 <= r < 100
    ensures 1 <= item <= 4
    ensures Chance(rank, late, item) > 0
    ensures (rank <= 5 || late) ==> item != SWAP
    ensures item == 1 <==> r < Chance(rank, late, 1)
    ensures item == 2 <==> Chance(rank, late, 1) <= r < Chance(rank, late, 1) + Chance(rank, late, 2)
    ensures item == 4 <==> 100 - Chance(rank, late, 4) <= r
  {
    if r < Chance(rank, late, 1) then 1
    else if r < Chance(rank, late, 1) + Chance(rank, late, 2) then 2
    else if r < 100 - Chance(rank, late, 4) then 3 else 4
  }

  // ---- catching up (R8), in thousandths of top speed ----------------------
  function CatchUp(gap: N, boosting: bool): (p: N)
    requires 0 <= gap <= 1000000
    ensures 0 <= p <= 50
    ensures boosting ==> p == 0
    ensures gap <= 180 ==> p == 0
    ensures !boosting && gap >= 480 ==> p == 50
  {
    if boosting || gap <= 180 then 0 else if gap >= 480 then 50 else (gap - 180) / 6
  }

  // ---- laps (R9) ---------------------------------------------------------
  // The track is cut into SECTORS pieces. A lap only counts when they are
  // passed one after another.
  const SECTORS: N := 24
  const LAPS: N := 3

  datatype Prog = Prog(lap: N, cp: N, pos: N)

  predicate ValidProg(p: Prog) { 0 <= p.lap <= 1000 && 0 <= p.cp < SECTORS && 0 <= p.pos < 1000 }

  function Total(p: Prog): (t: N)
    requires ValidProg(p)
    ensures 0 <= t <= 24024999
  { (p.lap * SECTORS + p.cp) * 1000 + p.pos }

  function Advance(p: Prog, sector: N, pos: N): (r: Prog)
    requires ValidProg(p) && 0 <= sector < SECTORS && 0 <= pos < 1000
    ensures ValidProg(r)
    ensures r.lap == p.lap || r.lap == p.lap + 1
    ensures r.lap == p.lap + 1 ==> p.cp == SECTORS - 1 && sector == 0
    ensures Total(r) - Total(p) < 2000                          // no jumps ahead
    ensures sector != p.cp && sector != (p.cp + 1) % SECTORS ==> r == p // no shortcuts, no reversing
  {
    if sector == p.cp then p.(pos := pos)
    else if p.cp < SECTORS - 1 && sector == p.cp + 1 then Prog(p.lap, sector, pos)
    else if p.cp == SECTORS - 1 && sector == 0 && p.lap < 1000 then Prog(p.lap + 1, 0, pos)
    else p
  }

  // The leader is in the last tenth of the race
  function Late(leader: Prog): bool
    requires ValidProg(leader)
  { Total(leader) * 10 >= LAPS * SECTORS * 1000 * 9 }

  // ---- lists of eight ----------------------------------------------------
  ghost predicate IsPerm(s: seq<N>) {
    |s| == 8 && (forall i :: 0 <= i < 8 ==> 0 <= s[i] < CARS) &&
    (forall i, j :: 0 <= i < j < 8 ==> s[i] != s[j])
  }

  // a list of 8 different cars names every car
  lemma PermCovers(s: seq<N>, v: N)
    requires IsPerm(s) && 0 <= v < CARS
    ensures v in s
  {
    var all: set<N> := {0, 1, 2, 3, 4, 5, 6, 7};
    var got: set<N> := set i | 0 <= i < 8 :: s[i];
    assert got <= all;
    SetSize(s, 8);
    if v !in s {
      assert got <= all - {v};
      SubsetSize(got, all - {v});
      assert false;
    }
  }

  lemma SetSize(s: seq<N>, n: nat)
    requires IsPerm(s) && n <= 8
    ensures |set i | 0 <= i < n :: s[i]| == n
  {
    if n > 0 {
      SetSize(s, n - 1);
      assert (set i | 0 <= i < n :: s[i]) == (set i | 0 <= i < n - 1 :: s[i]) + {s[n - 1]};
    }
  }

  lemma SubsetSize(a: set<N>, b: set<N>)
    requires a <= b
    ensures |a| <= |b|
  {
    if a != {} {
      var x :| x in a;
      SubsetSize(a - {x}, b - {x});
    }
  }

  // ---- places (R2) -------------------------------------------------------
  // keys[i] says how far car i is; the furthest is first. Every car gets
  // exactly one place. Equal cars keep the lower number in front.
  function Before(keys: seq<N>, a: N, b: N): bool
    requires 0 <= a < CARS && 0 <= b < CARS && |keys| == 8
  { keys[a] > keys[b] || (keys[a] == keys[b] && a <= b) }

  method Places(keys: seq<N>) returns (order: seq<N>)
    requires |keys| == 8
    ensures IsPerm(order)
    ensures forall i, j :: 0 <= i < j < 8 ==> Before(keys, order[i], order[j])
  {
    order := [];
    var n: N := 0;
    while n < CARS
      invariant 0 <= n <= CARS && |order| == n as int
      invariant forall i :: 0 <= i < |order| ==> 0 <= order[i] < n
      invariant forall i, j :: 0 <= i < j < |order| ==> order[i] != order[j]
      invariant forall i, j :: 0 <= i < j < |order| ==> Before(keys, order[i], order[j])
      decreases CARS - n
    {
      var k: N := 0;
      while k < n && Before(keys, order[k], n)
        invariant 0 <= k <= n
        invariant forall i :: 0 <= i < k as int ==> Before(keys, order[i], n)
        decreases n - k
      { k := k + 1; }
      assert forall i :: k as int <= i < |order| ==> Before(keys, n, order[i]) by {
        if k < n { assert Before(keys, n, order[k]); }
      }
      order := order[..k] + [n] + order[k..];
      n := n + 1;
    }
  }

  // swapping two cars' progress loses nobody, doubles nobody, adds no lap
  function SwapProgress(ps: seq<Prog>, a: N, b: N): (r: seq<Prog>)
    requires |ps| == 8 && 0 <= a < CARS && 0 <= b < CARS && a != b
    ensures |r| == 8 && multiset(r) == multiset(ps)
    ensures r[a] == ps[b] && r[b] == ps[a]
    ensures forall i :: 0 <= i < 8 && i != a as int && i != b as int ==> r[i] == ps[i]
  { ps[a := ps[b]][b := ps[a]] }

  // Who a swap candy locks on to: the best placed car that is ahead, at most
  // three seconds away and able to be swapped. -1 when there is none.
  method SwapTarget(order: seq<N>, me: N, gaps: seq<N>, able: seq<bool>, late: bool) returns (t: N)
    requires IsPerm(order) && 0 <= me < CARS && |gaps| == 8 && |able| == 8
    ensures -1 <= t < CARS
    ensures late ==> t == -1 // R6
    ensures t >= 0 ==> t != me && able[t] && 0 <= gaps[t] <= 180 && t in order
    ensures t >= 0 ==> exists i, j :: 0 <= i < j < 8 && order[i] == t && order[j] == me
  {
    t := -1;
    if late { return; }
    var i: N := 0;
    PermCovers(order, me);
    while order[i] != me
      invariant 0 <= i < CARS
      invariant exists j :: i as int <= j < 8 && order[j] == me
      decreases CARS - i
    {
      var c := order[i];
      if able[c] && 0 <= gaps[c] <= 180 {
        var j :| i as int <= j < 8 && order[j] == me;
        assert i as int < j;
        t := c;
        return;
      }
      i := i + 1;
    }
  }

  // ---- the end of a race (R10) -------------------------------------------
  // first is the tick at which the first car finished, or -1
  function RaceOver(first: N, now: N, humansLeft: N): bool
    requires -1 <= first <= now <= 100000000
  { first >= 0 && (humansLeft == 0 || now - first >= 1800) }

  lemma AlwaysEnds(first: N, now: N, humansLeft: N)
    requires 0 <= first <= now <= 100000000 && now >= first + 1800
    ensures RaceOver(first, now, humansLeft)
  {}

  // ---- points and the cup (R11) ------------------------------------------
  const RACES: N := 4

  function Points(place: N): (p: N)
    requires 0 <= place < CARS
    ensures 1 <= p <= 10
  { [10, 8, 6, 5, 4, 3, 2, 1][place] }

  ghost function Sum(s: seq<N>): int { if |s| == 0 then 0 else Sum(s[..|s| - 1]) + s[|s| - 1] as int }

  method AddRace(scores: seq<N>, order: seq<N>) returns (r: seq<N>)
    requires |scores| == 8 && IsPerm(order)
    requires forall i :: 0 <= i < 8 ==> 0 <= scores[i] <= 1000000
    ensures |r| == 8
    ensures forall k: N :: 0 <= k < CARS ==> r[order[k]] == scores[order[k]] + Points(k)
    ensures forall i :: 0 <= i < 8 ==> scores[i] < r[i] <= scores[i] + 10
  {
    r := scores;
    var k: N := 0;
    while k < CARS
      invariant 0 <= k <= CARS && |r| == 8
      invariant forall j: N :: 0 <= j < k ==> r[order[j]] == scores[order[j]] + Points(j)
      invariant forall j: N :: k <= j < CARS ==> r[order[j]] == scores[order[j]]
      decreases CARS - k
    {
      r := r[order[k] := r[order[k]] + Points(k)];
      k := k + 1;
    }
    forall i | 0 <= i < 8 ensures scores[i] < r[i] <= scores[i] + 10 {
      PermCovers(order, i as N);
      var j :| 0 <= j < 8 && order[j] == i as N;
      assert r[order[j as N]] == scores[order[j as N]] + Points(j as N);
    }
  }

  // one champion: the most points, and with equal points the better last race
  method Champion(scores: seq<N>, last: seq<N>) returns (c: N)
    requires |scores| == 8 && IsPerm(last)
    ensures 0 <= c < CARS
    ensures forall i :: 0 <= i < 8 ==> scores[i] <= scores[c]
    ensures exists k :: 0 <= k < 8 && last[k] == c && forall j :: 0 <= j < k ==> scores[last[j]] < scores[c]
  {
    c := last[0];
    var k: N := 1;
    ghost var at := 0;
    while k < CARS
      invariant 1 <= k <= CARS && 0 <= at < k as int && last[at] == c && 0 <= c < CARS
      invariant forall j :: 0 <= j < k as int ==> scores[last[j]] <= scores[c]
      invariant forall j :: 0 <= j < at ==> scores[last[j]] < scores[c]
      decreases CARS - k
    {
      if scores[last[k]] > scores[c] { c := last[k]; at := k as int; }
      k := k + 1;
    }
    forall i | 0 <= i < 8 ensures scores[i] <= scores[c] { PermCovers(last, i as N); }
  }

  // ---- the next grid (R12) -----------------------------------------------
  function NextGrid(order: seq<N>): (g: seq<N>)
    requires IsPerm(order)
    ensures IsPerm(g)
    ensures forall i :: 0 <= i < 8 ==> g[i] == order[7 - i]
  { seq(8, i requires 0 <= i < 8 => order[7 - i]) }

  // ---- characters (R1) ---------------------------------------------------
  // picks[i] is what seat i asked for, or -1. Earlier in `first` wins.
  // Every seat gets a different character, so all eight always race.
  method Assign(picks: seq<N>, first: seq<N>) returns (chars: seq<N>)
    requires |picks| == 8 && IsPerm(first)
    requires forall i :: 0 <= i < 8 ==> -1 <= picks[i] < CARS
    ensures IsPerm(chars)
    ensures picks[first[0]] >= 0 ==> chars[first[0]] == picks[first[0]]
    ensures (forall i, j :: 0 <= i < j < 8 && picks[i] >= 0 ==> picks[i] != picks[j]) ==>
              forall i :: 0 <= i < 8 && picks[i] >= 0 ==> chars[i] == picks[i]
  {
    chars := [-1, -1, -1, -1, -1, -1, -1, -1];
    var k: N := 0;
    // wishes first
    while k < CARS
      invariant 0 <= k <= CARS && |chars| == 8
      invariant forall i :: 0 <= i < 8 ==> -1 <= chars[i] < CARS
      invariant forall i :: 0 <= i < 8 && chars[i] >= 0 ==> chars[i] == picks[i]
      invariant forall i, j :: 0 <= i < j < 8 && chars[i] >= 0 ==> chars[i] != chars[j]
      invariant forall j: N :: k <= j < CARS ==> chars[first[j]] == -1
      invariant k > 0 && picks[first[0]] >= 0 ==> chars[first[0]] == picks[first[0]]
      invariant forall j: N :: 0 <= j < k && picks[first[j]] >= 0 && chars[first[j]] == -1 ==>
                  exists m :: 0 <= m < 8 && m != first[j] as int && picks[m] == picks[first[j]]
      decreases CARS - k
    {
      var s := first[k];
      if k == 0 { assert forall i :: 0 <= i < 8 ==> chars[i] == -1 by { AllBlank(chars, first); } }
      else { assert s != first[0]; }
      if picks[s] >= 0 {
        if picks[s] !in chars {
          chars := chars[s := picks[s]];
        } else {
          var m :| 0 <= m < 8 && chars[m] == picks[s];
          assert m != s as int;
        }
      }
      k := k + 1;
    }
    ghost var wished := chars;
    if forall i, j :: 0 <= i < j < 8 && picks[i] >= 0 ==> picks[i] != picks[j] {
      forall i | 0 <= i < 8 && picks[i] >= 0 ensures chars[i] == picks[i] {
        PermCovers(first, i as N);
        var j :| 0 <= j < 8 && first[j] == i as N;
        assert first[j as N] == i as N;
      }
    }
    // then whoever is left over
    k := 0;
    while k < CARS
      invariant 0 <= k <= CARS && |chars| == 8
      invariant forall i :: 0 <= i < 8 ==> -1 <= chars[i] < CARS
      invariant forall i, j :: 0 <= i < j < 8 && chars[i] >= 0 ==> chars[i] != chars[j]
      invariant forall i :: 0 <= i < k as int ==> chars[i] >= 0
      invariant forall i :: 0 <= i < 8 && wished[i] >= 0 ==> chars[i] == wished[i]
      decreases CARS - k
    {
      if chars[k] == -1 {
        var f := FreeOne(chars, k);
        chars := chars[k := f];
      }
      k := k + 1;
    }
  }

  lemma AllBlank(chars: seq<N>, first: seq<N>)
    requires |chars| == 8 && IsPerm(first)
    requires forall j: N :: 0 <= j < CARS ==> chars[first[j]] == -1
    ensures forall i :: 0 <= i < 8 ==> chars[i] == -1
  {
    forall i | 0 <= i < 8 ensures chars[i] == -1 {
      PermCovers(first, i as N);
      var j :| 0 <= j < 8 && first[j] == i as N;
      assert chars[first[j as N]] == -1;
    }
  }

  method FreeOne(chars: seq<N>, hole: N) returns (f: N)
    requires |chars| == 8 && 0 <= hole < CARS && chars[hole] == -1
    requires forall i :: 0 <= i < 8 ==> -1 <= chars[i] < CARS
    ensures 0 <= f < CARS && f !in chars
  {
    f := 0;
    while f < CARS && f in chars
      invariant 0 <= f <= CARS
      invariant forall v: N :: 0 <= v < f ==> v in chars
      decreases CARS - f
    { f := f + 1; }
    if f == CARS {
      // eight different characters cannot sit in the seven other seats
      var used: set<N> := set i | 0 <= i < 8 && i != hole as int :: chars[i];
      var all: set<N> := {0, 1, 2, 3, 4, 5, 6, 7};
      forall v | v in all ensures v in used { assert v in chars; }
      SubsetSize(all, used);
      var idx: set<int> := set i | 0 <= i < 8 && i != hole as int;
      ImageSize(chars, idx, used);
      assert idx + {hole as int} == set i | 0 <= i < 8;
      RangeSize(8);
      assert false;
    }
  }

  lemma RangeSize(n: nat)
    ensures |set i: int | 0 <= i < n| == n
  {
    if n > 0 {
      RangeSize(n - 1);
      assert (set i: int | 0 <= i < n) == (set i: int | 0 <= i < n - 1) + {n - 1};
    }
  }

  lemma ImageSize(s: seq<N>, idx: set<int>, img: set<N>)
    requires forall i :: i in idx ==> 0 <= i < |s|
    requires img == set i | i in idx :: s[i]
    ensures |img| <= |idx|
  {
    if idx != {} {
      var x :| x in idx;
      var rest := set i | i in idx - {x} :: s[i];
      ImageSize(s, idx - {x}, rest);
      assert img == rest + {s[x]};
    }
  }
}
