// GENERATED from rules/Rules.dfy by `npm run rules` - do not edit.
// finished with 82 verified, 0 errors
/* eslint-disable */
import BigNumber from 'bignumber.js';
const __proc = { argv: [], exitCode: 0, stdout: { write() {} } };
// Dafny program Rules.dfy compiled into JavaScript
// Copyright by the contributors to the Dafny Project
// SPDX-License-Identifier: MIT


BigNumber.config({ MODULO_MODE: BigNumber.EUCLID })
let _dafny = (function() {
  let $module = {};
  $module.areEqual = function(a, b) {
    if (typeof a === 'string' && b instanceof _dafny.Seq) {
      // Seq.equals(string) works as expected,
      // and the catch-all else block handles that direction.
      // But the opposite direction doesn't work; handle it here.
      return b.equals(a);
    } else if (typeof a === 'number' && BigNumber.isBigNumber(b)) {
      // This conditional would be correct even without the `typeof a` part,
      // but in most cases it's probably faster to short-circuit on a `typeof`
      // than to call `isBigNumber`. (But it remains to properly test this.)
      return b.isEqualTo(a);
    } else if (typeof a !== 'object' || a === null || b === null) {
      return a === b;
    } else if (BigNumber.isBigNumber(a)) {
      return a.isEqualTo(b);
    } else if (a._tname !== undefined || (Array.isArray(a) && a.constructor.name == "Array")) {
      return a === b;  // pointer equality
    } else {
      return a.equals(b);  // value-type equality
    }
  }
  $module.toString = function(a) {
    if (a === null) {
      return "null";
    } else if (typeof a === "number") {
      return a.toFixed();
    } else if (BigNumber.isBigNumber(a)) {
      return a.toFixed();
    } else if (a._tname !== undefined) {
      return a._tname;
    } else {
      return a.toString();
    }
  }
  $module.escapeCharacter = function(cp) {
    let s = String.fromCodePoint(cp.value)
    switch (s) {
      case '\n': return "\\n";
      case '\r': return "\\r";
      case '\t': return "\\t";
      case '\0': return "\\0";
      case '\'': return "\\'";
      case '\"': return "\\\"";
      case '\\': return "\\\\";
      default: return s;
    };
  }
  $module.NewObject = function() {
    return { _tname: "object" };
  }
  $module.InstanceOfTrait = function(obj, trait) {
    return obj._parentTraits !== undefined && obj._parentTraits().includes(trait);
  }
  $module.Rtd_bool = class {
    static get Default() { return false; }
  }
  $module.Rtd_char = class {
    static get Default() { return 'D'; }  // See CharType.DefaultValue in Dafny source code
  }
  $module.Rtd_codepoint = class {
    static get Default() { return new _dafny.CodePoint('D'.codePointAt(0)); }
  }
  $module.Rtd_int = class {
    static get Default() { return BigNumber(0); }
  }
  $module.Rtd_number = class {
    static get Default() { return 0; }
  }
  $module.Rtd_ref = class {
    static get Default() { return null; }
  }
  $module.Rtd_array = class {
    static get Default() { return []; }
  }
  $module.ZERO = new BigNumber(0);
  $module.ONE = new BigNumber(1);
  $module.NUMBER_LIMIT = new BigNumber(0x20).multipliedBy(0x1000000000000);  // 2^53
  $module.Tuple = class Tuple extends Array {
    constructor(...elems) {
      super(...elems);
    }
    toString() {
      return "(" + arrayElementsToString(this) + ")";
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      for (let i = 0; i < this.length; i++) {
        if (!_dafny.areEqual(this[i], other[i])) {
          return false;
        }
      }
      return true;
    }
    static Default(...values) {
      return Tuple.of(...values);
    }
    static Rtd(...rtdArgs) {
      return {
        Default: Tuple.from(rtdArgs, rtd => rtd.Default)
      };
    }
  }
  $module.Set = class Set extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return Set.Empty;
    }
    toString() {
      return "{" + arrayElementsToString(this) + "}";
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new Set();
      }
      return this._empty;
    }
    static fromElements(...elmts) {
      let s = new Set();
      for (let k of elmts) {
        s.add(k);
      }
      return s;
    }
    contains(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i], k)) {
          return true;
        }
      }
      return false;
    }
    add(k) {  // mutates the Set; use only during construction
      if (!this.contains(k)) {
        this.push(k);
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let e of this) {
        if (!other.contains(e)) {
          return false;
        }
      }
      return true;
    }
    get Elements() {
      return this;
    }
    Union(that) {
      if (this.length === 0) {
        return that;
      } else if (that.length === 0) {
        return this;
      } else {
        let s = Set.of(...this);
        for (let k of that) {
          s.add(k);
        }
        return s;
      }
    }
    Intersect(that) {
      if (this.length === 0) {
        return this;
      } else if (that.length === 0) {
        return that;
      } else {
        let s = new Set();
        for (let k of this) {
          if (that.contains(k)) {
            s.push(k);
          }
        }
        return s;
      }
    }
    Difference(that) {
      if (this.length == 0 || that.length == 0) {
        return this;
      } else {
        let s = new Set();
        for (let k of this) {
          if (!that.contains(k)) {
            s.push(k);
          }
        }
        return s;
      }
    }
    IsDisjointFrom(that) {
      for (let k of this) {
        if (that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    IsSubsetOf(that) {
      if (that.length < this.length) {
        return false;
      }
      for (let k of this) {
        if (!that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    IsProperSubsetOf(that) {
      if (that.length <= this.length) {
        return false;
      }
      for (let k of this) {
        if (!that.contains(k)) {
          return false;
        }
      }
      return true;
    }
    get AllSubsets() {
      return this.AllSubsets_();
    }
    *AllSubsets_() {
      // Start by putting all set elements into a list, but don't include null
      let elmts = Array.of(...this);
      let n = elmts.length;
      let which = new Array(n);
      which.fill(false);
      let a = [];
      while (true) {
        yield Set.of(...a);
        // "add 1" to "which", as if doing a carry chain.  For every digit changed, change the membership of the corresponding element in "a".
        let i = 0;
        for (; i < n && which[i]; i++) {
          which[i] = false;
          // remove elmts[i] from a
          for (let j = 0; j < a.length; j++) {
            if (_dafny.areEqual(a[j], elmts[i])) {
              // move the last element of a into slot j
              a[j] = a[-1];
              a.pop();
              break;
            }
          }
        }
        if (i === n) {
          // we have cycled through all the subsets
          break;
        }
        which[i] = true;
        a.push(elmts[i]);
      }
    }
  }
  $module.MultiSet = class MultiSet extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return MultiSet.Empty;
    }
    toString() {
      let s = "multiset{";
      let sep = "";
      for (let e of this) {
        let [k, n] = e;
        let ks = _dafny.toString(k);
        while (!n.isZero()) {
          n = n.minus(1);
          s += sep + ks;
          sep = ", ";
        }
      }
      s += "}";
      return s;
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new MultiSet();
      }
      return this._empty;
    }
    static fromElements(...elmts) {
      let s = new MultiSet();
      for (let e of elmts) {
        s.add(e, _dafny.ONE);
      }
      return s;
    }
    static FromArray(arr) {
      let s = new MultiSet();
      for (let e of arr) {
        s.add(e, _dafny.ONE);
      }
      return s;
    }
    cardinality() {
      let c = _dafny.ZERO;
      for (let e of this) {
        let [k, n] = e;
        c = c.plus(n);
      }
      return c;
    }
    clone() {
      let s = new MultiSet();
      for (let e of this) {
        let [k, n] = e;
        s.push([k, n]);  // make sure to create a new array [k, n] here
      }
      return s;
    }
    findIndex(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i][0], k)) {
          return i;
        }
      }
      return this.length;
    }
    get(k) {
      let i = this.findIndex(k);
      if (i === this.length) {
        return _dafny.ZERO;
      } else {
        return this[i][1];
      }
    }
    contains(k) {
      return !this.get(k).isZero();
    }
    add(k, n) {
      let i = this.findIndex(k);
      if (i === this.length) {
        this.push([k, n]);
      } else {
        let m = this[i][1];
        this[i] = [k, m.plus(n)];
      }
    }
    update(k, n) {
      let i = this.findIndex(k);
      if (i < this.length && this[i][1].isEqualTo(n)) {
        return this;
      } else if (i === this.length && n.isZero()) {
        return this;
      } else if (i === this.length) {
        let m = this.slice();
        m.push([k, n]);
        return m;
      } else {
        let m = this.slice();
        m[i] = [k, n];
        return m;
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      for (let e of this) {
        let [k, n] = e;
        let m = other.get(k);
        if (!n.isEqualTo(m)) {
          return false;
        }
      }
      return this.cardinality().isEqualTo(other.cardinality());
    }
    get Elements() {
      return this.Elements_();
    }
    *Elements_() {
      for (let i = 0; i < this.length; i++) {
        let [k, n] = this[i];
        while (!n.isZero()) {
          yield k;
          n = n.minus(1);
        }
      }
    }
    get UniqueElements() {
      return this.UniqueElements_();
    }
    *UniqueElements_() {
      for (let e of this) {
        let [k, n] = e;
        if (!n.isZero()) {
          yield k;
        }
      }
    }
    Union(that) {
      if (this.length === 0) {
        return that;
      } else if (that.length === 0) {
        return this;
      } else {
        let s = this.clone();
        for (let e of that) {
          let [k, n] = e;
          s.add(k, n);
        }
        return s;
      }
    }
    Intersect(that) {
      if (this.length === 0) {
        return this;
      } else if (that.length === 0) {
        return that;
      } else {
        let s = new MultiSet();
        for (let e of this) {
          let [k, n] = e;
          let m = that.get(k);
          if (!m.isZero()) {
            s.push([k, m.isLessThan(n) ? m : n]);
          }
        }
        return s;
      }
    }
    Difference(that) {
      if (this.length === 0 || that.length === 0) {
        return this;
      } else {
        let s = new MultiSet();
        for (let e of this) {
          let [k, n] = e;
          let d = n.minus(that.get(k));
          if (d.isGreaterThan(0)) {
            s.push([k, d]);
          }
        }
        return s;
      }
    }
    IsDisjointFrom(that) {
      let intersection = this.Intersect(that);
      return intersection.cardinality().isZero();
    }
    IsSubsetOf(that) {
      for (let e of this) {
        let [k, n] = e;
        let m = that.get(k);
        if (!n.isLessThanOrEqualTo(m)) {
          return false;
        }
      }
      return true;
    }
    IsProperSubsetOf(that) {
      return this.IsSubsetOf(that) && this.cardinality().isLessThan(that.cardinality());
    }
  }
  $module.CodePoint = class CodePoint {
    constructor(value) {
      this.value = value
    }
    equals(other) {
      if (this === other) {
        return true;
      }
      return this.value === other.value
    }
    isLessThan(other) {
      return this.value < other.value
    }
    isLessThanOrEqual(other) {
      return this.value <= other.value
    }
    toString() {
      return "'" + $module.escapeCharacter(this) + "'";
    }
    static isCodePoint(i) {
      return (
        (_dafny.ZERO.isLessThanOrEqualTo(i) && i.isLessThan(new BigNumber(0xD800))) ||
        (new BigNumber(0xE000).isLessThanOrEqualTo(i) && i.isLessThan(new BigNumber(0x11_0000))))
    }
  }
  $module.Seq = class Seq extends Array {
    constructor(...elems) {
      super(...elems);
    }
    static get Default() {
      return Seq.of();
    }
    static Create(n, init) {
      return Seq.from({length: n}, (_, i) => init(new BigNumber(i)));
    }
    static UnicodeFromString(s) {
      return new Seq(...([...s].map(c => new _dafny.CodePoint(c.codePointAt(0)))))
    }
    toString() {
      return "[" + arrayElementsToString(this) + "]";
    }
    toVerbatimString(asLiteral) {
      if (asLiteral) {
        return '"' + this.map(c => _dafny.escapeCharacter(c)).join("") + '"';
      } else {
        return this.map(c => String.fromCodePoint(c.value)).join("");
      }
    }
    static update(s, i, v) {
      if (typeof s === "string") {
        let p = s.slice(0, i);
        let q = s.slice(i.toNumber() + 1);
        return p.concat(v, q);
      } else {
        let t = s.slice();
        t[i] = v;
        return t;
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let i = 0; i < this.length; i++) {
        if (!_dafny.areEqual(this[i], other[i])) {
          return false;
        }
      }
      return true;
    }
    static contains(s, k) {
      if (typeof s === "string") {
        return s.includes(k);
      } else {
        for (let x of s) {
          if (_dafny.areEqual(x, k)) {
            return true;
          }
        }
        return false;
      }
    }
    get Elements() {
      return this;
    }
    get UniqueElements() {
      return _dafny.Set.fromElements(...this);
    }
    static Concat(a, b) {
      if (typeof a === "string" || typeof b === "string") {
        // string concatenation, so make sure both operands are strings before concatenating
        if (typeof a !== "string") {
          // a must be a Seq
          a = a.join("");
        }
        if (typeof b !== "string") {
          // b must be a Seq
          b = b.join("");
        }
        return a + b;
      } else {
        // ordinary concatenation
        let r = Seq.of(...a);
        r.push(...b);
        return r;
      }
    }
    static JoinIfPossible(x) {
      try { return x.join(""); } catch(_error) { return x; }
    }
    static IsPrefixOf(a, b) {
      if (b.length < a.length) {
        return false;
      }
      for (let i = 0; i < a.length; i++) {
        if (!_dafny.areEqual(a[i], b[i])) {
          return false;
        }
      }
      return true;
    }
    static IsProperPrefixOf(a, b) {
      if (b.length <= a.length) {
        return false;
      }
      for (let i = 0; i < a.length; i++) {
        if (!_dafny.areEqual(a[i], b[i])) {
          return false;
        }
      }
      return true;
    }
  }
  $module.Map = class Map extends Array {
    constructor() {
      super();
    }
    static get Default() {
      return Map.of();
    }
    toString() {
      return "map[" + this.map(maplet => _dafny.toString(maplet[0]) + " := " + _dafny.toString(maplet[1])).join(", ") + "]";
    }
    static get Empty() {
      if (this._empty === undefined) {
        this._empty = new Map();
      }
      return this._empty;
    }
    findIndex(k) {
      for (let i = 0; i < this.length; i++) {
        if (_dafny.areEqual(this[i][0], k)) {
          return i;
        }
      }
      return this.length;
    }
    get(k) {
      let i = this.findIndex(k);
      if (i === this.length) {
        return undefined;
      } else {
        return this[i][1];
      }
    }
    contains(k) {
      return this.findIndex(k) < this.length;
    }
    update(k, v) {
      let m = this.slice();
      m.updateUnsafe(k, v);
      return m;
    }
    // Similar to update, but make the modification in-place.
    // Meant to be used in the map constructor.
    updateUnsafe(k, v) {
      let m = this;
      let i = m.findIndex(k);
      m[i] = [k, v];
      return m;
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.length !== other.length) {
        return false;
      }
      for (let e of this) {
        let [k, v] = e;
        let w = other.get(k);
        if (w === undefined || !_dafny.areEqual(v, w)) {
          return false;
        }
      }
      return true;
    }
    get Keys() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.push(k);
      }
      return s;
    }
    get Values() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.add(v);
      }
      return s;
    }
    get Items() {
      let s = new _dafny.Set();
      for (let e of this) {
        let [k, v] = e;
        s.push(_dafny.Tuple.of(k, v));
      }
      return s;
    }
    Merge(that) {
      let m = that.slice();
      for (let e of this) {
        let [k, v] = e;
        let i = m.findIndex(k);
        if (i == m.length) {
          m[i] = [k, v];
        }
      }
      return m;
    }
    Subtract(keys) {
      if (this.length === 0 || keys.length === 0) {
        return this;
      }
      let m = new Map();
      for (let e of this) {
        let [k, v] = e;
        if (!keys.contains(k)) {
          m[m.length] = e;
        }
      }
      return m;
    }
  }
  $module.newArray = function(initValue, ...dims) {
    return { dims: dims, elmts: buildArray(initValue, ...dims) };
  }
  $module.BigOrdinal = class BigOrdinal {
    static get Default() {
      return _dafny.ZERO;
    }
    static IsLimit(ord) {
      return ord.isZero();
    }
    static IsSucc(ord) {
      return ord.isGreaterThan(0);
    }
    static Offset(ord) {
      return ord;
    }
    static IsNat(ord) {
      return true;  // at run time, every ORDINAL is a natural number
    }
  }
  $module.BigRational = class BigRational {
    static get ZERO() {
      if (this._zero === undefined) {
        this._zero = new BigRational(_dafny.ZERO);
      }
      return this._zero;
    }
    constructor (n, d) {
      // requires d === undefined || 1 <= d
      this.num = n;
      this.den = d === undefined ? _dafny.ONE : d;
      // invariant 1 <= den || (num == 0 && den == 0)
    }
    static get Default() {
      return _dafny.BigRational.ZERO;
    }
    // We need to deal with the special case `num == 0 && den == 0`, because
    // that's what C#'s default struct constructor will produce for BigRational. :(
    // To deal with it, we ignore `den` when `num` is 0.
    toString() {
      if (this.num.isZero() || this.den.isEqualTo(1)) {
        return this.num.toFixed() + ".0";
      }
      let answer = this.dividesAPowerOf10(this.den);
      if (answer !== undefined) {
        let n = this.num.multipliedBy(answer[0]);
        let log10 = answer[1];
        let sign, digits;
        if (this.num.isLessThan(0)) {
          sign = "-"; digits = n.negated().toFixed();
        } else {
          sign = ""; digits = n.toFixed();
        }
        if (log10 < digits.length) {
          let digitCount = digits.length - log10;
          return sign + digits.slice(0, digitCount) + "." + digits.slice(digitCount);
        } else {
          return sign + "0." + "0".repeat(log10 - digits.length) + digits;
        }
      } else {
        return "(" + this.num.toFixed() + ".0 / " + this.den.toFixed() + ".0)";
      }
    }
    isPowerOf10(x) {
      if (x.isZero()) {
        return undefined;
      }
      let log10 = 0;
      while (true) {  // invariant: x != 0 && x * 10^log10 == old(x)
        if (x.isEqualTo(1)) {
          return log10;
        } else if (x.mod(10).isZero()) {
          log10++;
          x = x.dividedToIntegerBy(10);
        } else {
          return undefined;
        }
      }
    }
    dividesAPowerOf10(i) {
      let factor = _dafny.ONE;
      let log10 = 0;
      if (i.isLessThanOrEqualTo(_dafny.ZERO)) {
        return undefined;
      }

      // invariant: 1 <= i && i * 10^log10 == factor * old(i)
      while (i.mod(10).isZero()) {
        i = i.dividedToIntegerBy(10);
       log10++;
      }

      while (i.mod(5).isZero()) {
        i = i.dividedToIntegerBy(5);
        factor = factor.multipliedBy(2);
        log10++;
      }
      while (i.mod(2).isZero()) {
        i = i.dividedToIntegerBy(2);
        factor = factor.multipliedBy(5);
        log10++;
      }

      if (i.isEqualTo(_dafny.ONE)) {
        return [factor, log10];
      } else {
        return undefined;
      }
    }
    toBigNumber() {
      if (this.num.isZero() || this.den.isEqualTo(1)) {
        return this.num;
      } else if (this.num.isGreaterThan(0)) {
        return this.num.dividedToIntegerBy(this.den);
      } else {
        return this.num.minus(this.den).plus(1).dividedToIntegerBy(this.den);
      }
    }
    isInteger() {
      return this.equals(new _dafny.BigRational(this.toBigNumber(), _dafny.ONE));
    }
    // Returns values such that aa/dd == a and bb/dd == b.
    normalize(b) {
      let a = this;
      let aa, bb, dd;
      if (a.num.isZero()) {
        aa = a.num;
        bb = b.num;
        dd = b.den;
      } else if (b.num.isZero()) {
        aa = a.num;
        dd = a.den;
        bb = b.num;
      } else {
        let gcd = BigNumberGcd(a.den, b.den);
        let xx = a.den.dividedToIntegerBy(gcd);
        let yy = b.den.dividedToIntegerBy(gcd);
        // We now have a == a.num / (xx * gcd) and b == b.num / (yy * gcd).
        aa = a.num.multipliedBy(yy);
        bb = b.num.multipliedBy(xx);
        dd = a.den.multipliedBy(yy);
      }
      return [aa, bb, dd];
    }
    compareTo(that) {
      // simple things first
      let asign = this.num.isZero() ? 0 : this.num.isLessThan(0) ? -1 : 1;
      let bsign = that.num.isZero() ? 0 : that.num.isLessThan(0) ? -1 : 1;
      if (asign < 0 && 0 <= bsign) {
        return -1;
      } else if (asign <= 0 && 0 < bsign) {
        return -1;
      } else if (bsign < 0 && 0 <= asign) {
        return 1;
      } else if (bsign <= 0 && 0 < asign) {
        return 1;
      }
      let [aa, bb, dd] = this.normalize(that);
      if (aa.isLessThan(bb)) {
        return -1;
      } else if (aa.isEqualTo(bb)){
        return 0;
      } else {
        return 1;
      }
    }
    equals(that) {
      return this.compareTo(that) === 0;
    }
    isLessThan(that) {
      return this.compareTo(that) < 0;
    }
    isAtMost(that) {
      return this.compareTo(that) <= 0;
    }
    plus(b) {
      let [aa, bb, dd] = this.normalize(b);
      return new BigRational(aa.plus(bb), dd);
    }
    minus(b) {
      let [aa, bb, dd] = this.normalize(b);
      return new BigRational(aa.minus(bb), dd);
    }
    negated() {
      return new BigRational(this.num.negated(), this.den);
    }
    multipliedBy(b) {
      return new BigRational(this.num.multipliedBy(b.num), this.den.multipliedBy(b.den));
    }
    dividedBy(b) {
      let a = this;
      // Compute the reciprocal of b
      let bReciprocal;
      if (b.num.isGreaterThan(0)) {
        bReciprocal = new BigRational(b.den, b.num);
      } else {
        // this is the case b.num < 0
        bReciprocal = new BigRational(b.den.negated(), b.num.negated());
      }
      return a.multipliedBy(bReciprocal);
    }
  }
  $module.EuclideanDivisionNumber = function(a, b) {
    if (0 <= a) {
      if (0 <= b) {
        // +a +b: a/b
        return Math.floor(a / b);
      } else {
        // +a -b: -(a/(-b))
        return -Math.floor(a / -b);
      }
    } else {
      if (0 <= b) {
        // -a +b: -((-a-1)/b) - 1
        return -Math.floor((-a-1) / b) - 1;
      } else {
        // -a -b: ((-a-1)/(-b)) + 1
        return Math.floor((-a-1) / -b) + 1;
      }
    }
  }
  $module.EuclideanDivision = function(a, b) {
    if (a.isGreaterThanOrEqualTo(0)) {
      if (b.isGreaterThanOrEqualTo(0)) {
        // +a +b: a/b
        return a.dividedToIntegerBy(b);
      } else {
        // +a -b: -(a/(-b))
        return a.dividedToIntegerBy(b.negated()).negated();
      }
    } else {
      if (b.isGreaterThanOrEqualTo(0)) {
        // -a +b: -((-a-1)/b) - 1
        return a.negated().minus(1).dividedToIntegerBy(b).negated().minus(1);
      } else {
        // -a -b: ((-a-1)/(-b)) + 1
        return a.negated().minus(1).dividedToIntegerBy(b.negated()).plus(1);
      }
    }
  }
  $module.EuclideanModuloNumber = function(a, b) {
    let bp = Math.abs(b);
    if (0 <= a) {
      // +a: a % bp
      return a % bp;
    } else {
      // c = ((-a) % bp)
      // -a: bp - c if c > 0
      // -a: 0 if c == 0
      let c = (-a) % bp;
      return c === 0 ? c : bp - c;
    }
  }
  $module.ShiftLeft = function(b, n) {
    return b.multipliedBy(new BigNumber(2).exponentiatedBy(n));
  }
  $module.ShiftRight = function(b, n) {
    return b.dividedToIntegerBy(new BigNumber(2).exponentiatedBy(n));
  }
  $module.RotateLeft = function(b, n, w) {  // truncate(b << n) | (b >> (w - n))
    let x = _dafny.ShiftLeft(b, n).mod(new BigNumber(2).exponentiatedBy(w));
    let y = _dafny.ShiftRight(b, w - n);
    return x.plus(y);
  }
  $module.RotateRight = function(b, n, w) {  // (b >> n) | truncate(b << (w - n))
    let x = _dafny.ShiftRight(b, n);
    let y = _dafny.ShiftLeft(b, w - n).mod(new BigNumber(2).exponentiatedBy(w));;
    return x.plus(y);
  }
  $module.BitwiseAnd = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 & b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    return r;
  }
  $module.BitwiseOr = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 | b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    r = r.plus(h.multipliedBy(a | b));
    return r;
  }
  $module.BitwiseXor = function(a, b) {
    let r = _dafny.ZERO;
    const m = _dafny.NUMBER_LIMIT;  // 2^53
    let h = _dafny.ONE;
    while (!a.isZero() && !b.isZero()) {
      let a0 = a.mod(m);
      let b0 = b.mod(m);
      r = r.plus(h.multipliedBy(a0 ^ b0));
      a = a.dividedToIntegerBy(m);
      b = b.dividedToIntegerBy(m);
      h = h.multipliedBy(m);
    }
    r = r.plus(h.multipliedBy(a | b));
    return r;
  }
  $module.BitwiseNot = function(a, bits) {
    let r = _dafny.ZERO;
    let h = _dafny.ONE;
    for (let i = 0; i < bits; i++) {
      let bit = a.mod(2);
      if (bit.isZero()) {
        r = r.plus(h);
      }
      a = a.dividedToIntegerBy(2);
      h = h.multipliedBy(2);
    }
    return r;
  }
  $module.Quantifier = function(vals, frall, pred) {
    for (let u of vals) {
      if (pred(u) !== frall) { return !frall; }
    }
    return frall;
  }
  $module.PlusChar = function(a, b) {
    return String.fromCharCode(a.charCodeAt(0) + b.charCodeAt(0));
  }
  $module.UnicodePlusChar = function(a, b) {
    return new _dafny.CodePoint(a.value + b.value);
  }
  $module.MinusChar = function(a, b) {
    return String.fromCharCode(a.charCodeAt(0) - b.charCodeAt(0));
  }
  $module.UnicodeMinusChar = function(a, b) {
    return new _dafny.CodePoint(a.value - b.value);
  }
  $module.AllBooleans = function*() {
    yield false;
    yield true;
  }
  $module.AllChars = function*() {
    for (let i = 0; i < 0x10000; i++) {
      yield String.fromCharCode(i);
    }
  }
  $module.AllUnicodeChars = function*() {
    for (let i = 0; i < 0xD800; i++) {
      yield new _dafny.CodePoint(i);
    }
    for (let i = 0xE0000; i < 0x110000; i++) {
      yield new _dafny.CodePoint(i);
    }
  }
  $module.AllIntegers = function*() {
    yield _dafny.ZERO;
    for (let j = _dafny.ONE;; j = j.plus(1)) {
      yield j;
      yield j.negated();
    }
  }
  $module.IntegerRange = function*(lo, hi) {
    if (lo === null) {
      while (true) {
        hi = hi.minus(1);
        yield hi;
      }
    } else if (hi === null) {
      while (true) {
        yield lo;
        lo = lo.plus(1);
      }
    } else {
      while (lo.isLessThan(hi)) {
        yield lo;
        lo = lo.plus(1);
      }
    }
  }
  $module.SingleValue = function*(v) {
    yield v;
  }
  $module.HaltException = class HaltException extends Error {
    constructor(message) {
      super(message)
    }
  }
  $module.HandleHaltExceptions = function(f) {
    try {
      f()
    } catch (e) {
      if (e instanceof _dafny.HaltException) {
        __proc.stdout.write("[Program halted] " + e.message + "\n")
        __proc.exitCode = 1
      } else {
        throw e
      }
    }
  }
  $module.FromMainArguments = function(args) {
    var a = [...args];
    a.splice(0, 2, args[0] + " " + args[1]);
    return a;
  }
  $module.UnicodeFromMainArguments = function(args) {
    return $module.FromMainArguments(args).map(_dafny.Seq.UnicodeFromString);
  }
  return $module;

  // What follows are routines private to the Dafny runtime
  function buildArray(initValue, ...dims) {
    if (dims.length === 0) {
      return initValue;
    } else {
      let a = Array(dims[0].toNumber());
      let b = Array.from(a, (x) => buildArray(initValue, ...dims.slice(1)));
      return b;
    }
  }
  function arrayElementsToString(a) {
    // like `a.join(", ")`, but calling _dafny.toString(x) on every element x instead of x.toString()
    let s = "";
    let sep = "";
    for (let x of a) {
      s += sep + _dafny.toString(x);
      sep = ", ";
    }
    return s;
  }
  function BigNumberGcd(a, b){  // gcd of two non-negative BigNumber's
    while (true) {
      if (a.isZero()) {
        return b;
      } else if (b.isZero()) {
        return a;
      }
      if (a.isLessThan(b)) {
        b = b.modulo(a);
      } else {
        a = a.modulo(b);
      }
    }
  }
})();
// Dafny program systemModulePopulator.dfy compiled into JavaScript
let _System = (function() {
  let $module = {};

  $module.nat = class nat {
    constructor () {
    }
    static get Default() {
      return _dafny.ZERO;
    }
    static _Is(__source) {
      let _0_x = (__source);
      return (_dafny.ZERO).isLessThanOrEqualTo(_0_x);
    }
  };

  return $module;
})(); // end of module _System
let Rules = (function() {
  let $module = {};

  $module.__default = class __default {
    constructor () {
      this._tname = "Rules._default";
    }
    _parentTraits() {
      return [];
    }
    static IsItem(i) {
      return ((0) <= (i)) && ((i) <= (4));
    };
    static BoostCap(ch) {
      if ((ch) === (7)) {
        return 138;
      } else {
        return 132;
      }
    };
    static Valid(c, ch) {
      return ((((((((0) <= ((c).dtor_shield)) && (((c).dtor_shield) <= (1))) && (Rules.__default.IsItem((c).dtor_item))) && (((0) <= ((c).dtor_boost)) && (((c).dtor_boost) <= (Rules.__default.BoostCap(ch))))) && (((0) <= ((c).dtor_drift)) && (((c).dtor_drift) <= (20000)))) && (((0) <= ((c).dtor_cloud)) && (((c).dtor_cloud) <= (180)))) && (((0) <= ((c).dtor_spin)) && (((c).dtor_spin) <= (60)))) && (((0) <= ((c).dtor_immune)) && (((c).dtor_immune) <= (180)));
    };
    static Fresh() {
      return Rules.Car.create_Car(0, 0, 0, 0, 0, 0, 0);
    };
    static Dec(x) {
      if ((x) > (0)) {
        return (x) - (1);
      } else {
        return 0;
      }
    };
    static Max(a, b) {
      if ((a) >= (b)) {
        return a;
      } else {
        return b;
      }
    };
    static ChargeRate(ch) {
      if ((ch) === (1)) {
        return 105;
      } else if ((ch) === (7)) {
        return 95;
      } else {
        return 100;
      }
    };
    static Tick(c, ch, drifting, turning) {
      let _0_d = ((!(drifting)) ? (0) : (((((turning) && (((c).dtor_cloud) === (0))) && (((c).dtor_spin) === (0))) ? ((((((c).dtor_drift) + (Rules.__default.ChargeRate(ch))) > (20000)) ? (20000) : (((c).dtor_drift) + (Rules.__default.ChargeRate(ch))))) : ((c).dtor_drift))));
      return Rules.Car.create_Car((c).dtor_shield, (c).dtor_item, Rules.__default.Dec((c).dtor_boost), _0_d, Rules.__default.Dec((c).dtor_cloud), Rules.__default.Dec((c).dtor_spin), Rules.__default.Dec((c).dtor_immune));
    };
    static Tier(drift) {
      if ((drift) >= (13200)) {
        return 3;
      } else if ((drift) >= (7800)) {
        return 2;
      } else if ((drift) >= (3600)) {
        return 1;
      } else {
        return 0;
      }
    };
    static TierTicks(t, ch) {
      if ((t) === (3)) {
        return Rules.__default.BoostCap(ch);
      } else if ((t) === (2)) {
        return 72;
      } else if ((t) === (1)) {
        return 30;
      } else {
        return 0;
      }
    };
    static GiveBoost(c, ch, t) {
      let _0_dt__update__tmp_h1 = c;
      let _1_dt__update_hboost_h1 = Rules.__default.Max((c).dtor_boost, t);
      return Rules.Car.create_Car((_0_dt__update__tmp_h1).dtor_shield, (_0_dt__update__tmp_h1).dtor_item, _1_dt__update_hboost_h1, (_0_dt__update__tmp_h1).dtor_drift, (_0_dt__update__tmp_h1).dtor_cloud, (_0_dt__update__tmp_h1).dtor_spin, (_0_dt__update__tmp_h1).dtor_immune);
    };
    static ReleaseDrift(c, ch) {
      let _0_dt__update__tmp_h0 = Rules.__default.GiveBoost(c, ch, Rules.__default.TierTicks(Rules.__default.Tier((c).dtor_drift), ch));
      let _1_dt__update_hdrift_h0 = 0;
      return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, (_0_dt__update__tmp_h0).dtor_item, (_0_dt__update__tmp_h0).dtor_boost, _1_dt__update_hdrift_h0, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
    };
    static SpinTicks(kind, ch) {
      if ((kind) === (Rules.__default.BUBBLE)) {
        if ((ch) === (5)) {
          return 57;
        } else {
          return 60;
        }
      } else if ((kind) === (Rules.__default.GRAINS)) {
        if ((ch) === (5)) {
          return 45;
        } else {
          return 48;
        }
      } else {
        return 0;
      }
    };
    static Attack(c, ch, kind) {
      let _pat_let_tv0 = kind;
      let _pat_let_tv1 = ch;
      let _pat_let_tv2 = kind;
      let _pat_let_tv3 = ch;
      if (((c).dtor_immune) > (0)) {
        return Rules.Hit.create_Hit(c, false, false);
      } else if (((c).dtor_shield) === (1)) {
        return Rules.Hit.create_Hit(function (_pat_let0_0) {
  return function (_0_dt__update__tmp_h1) {
    return function (_pat_let1_0) {
      return function (_1_dt__update_hshield_h1) {
        return Rules.Car.create_Car(_1_dt__update_hshield_h1, (_0_dt__update__tmp_h1).dtor_item, (_0_dt__update__tmp_h1).dtor_boost, (_0_dt__update__tmp_h1).dtor_drift, (_0_dt__update__tmp_h1).dtor_cloud, (_0_dt__update__tmp_h1).dtor_spin, (_0_dt__update__tmp_h1).dtor_immune);
      }(_pat_let1_0);
    }(0);
  }(_pat_let0_0);
}(c), false, true);
      } else if ((kind) === (Rules.__default.CLOUD)) {
        return Rules.Hit.create_Hit(function (_pat_let2_0) {
  return function (_2_dt__update__tmp_h2) {
    return function (_pat_let3_0) {
      return function (_3_dt__update_hcloud_h0) {
        return Rules.Car.create_Car((_2_dt__update__tmp_h2).dtor_shield, (_2_dt__update__tmp_h2).dtor_item, (_2_dt__update__tmp_h2).dtor_boost, (_2_dt__update__tmp_h2).dtor_drift, _3_dt__update_hcloud_h0, (_2_dt__update__tmp_h2).dtor_spin, (_2_dt__update__tmp_h2).dtor_immune);
      }(_pat_let3_0);
    }(180);
  }(_pat_let2_0);
}(c), true, false);
      } else if ((kind) === (Rules.__default.SWAP)) {
        return Rules.Hit.create_Hit(function (_pat_let4_0) {
  return function (_4_dt__update__tmp_h3) {
    return function (_pat_let5_0) {
      return function (_5_dt__update_himmune_h0) {
        return Rules.Car.create_Car((_4_dt__update__tmp_h3).dtor_shield, (_4_dt__update__tmp_h3).dtor_item, (_4_dt__update__tmp_h3).dtor_boost, (_4_dt__update__tmp_h3).dtor_drift, (_4_dt__update__tmp_h3).dtor_cloud, (_4_dt__update__tmp_h3).dtor_spin, _5_dt__update_himmune_h0);
      }(_pat_let5_0);
    }(120);
  }(_pat_let4_0);
}(c), true, false);
      } else {
        return Rules.Hit.create_Hit(function (_pat_let6_0) {
  return function (_6_dt__update__tmp_h4) {
    return function (_pat_let7_0) {
      return function (_7_dt__update_hdrift_h0) {
        return function (_pat_let8_0) {
          return function (_8_dt__update_hboost_h0) {
            return function (_pat_let9_0) {
              return function (_9_dt__update_himmune_h1) {
                return function (_pat_let10_0) {
                  return function (_10_dt__update_hspin_h0) {
                    return Rules.Car.create_Car((_6_dt__update__tmp_h4).dtor_shield, (_6_dt__update__tmp_h4).dtor_item, _8_dt__update_hboost_h0, _7_dt__update_hdrift_h0, (_6_dt__update__tmp_h4).dtor_cloud, _10_dt__update_hspin_h0, _9_dt__update_himmune_h1);
                  }(_pat_let10_0);
                }(Rules.__default.SpinTicks(_pat_let_tv2, _pat_let_tv3));
              }(_pat_let9_0);
            }((Rules.__default.SpinTicks(_pat_let_tv0, _pat_let_tv1)) + (120));
          }(_pat_let8_0);
        }(0);
      }(_pat_let7_0);
    }(0);
  }(_pat_let6_0);
}(c), true, false);
      }
    };
    static Bump(c, ch) {
      let _0_dt__update__tmp_h0 = c;
      let _1_dt__update_hdrift_h0 = 0;
      return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, (_0_dt__update__tmp_h0).dtor_item, (_0_dt__update__tmp_h0).dtor_boost, _1_dt__update_hdrift_h0, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
    };
    static UseItem(c, ch, forward, hasTarget) {
      if ((((c).dtor_item) === (Rules.__default.NONE)) || (((c).dtor_spin) > (0))) {
        return Rules.__default.Blocked(c, forward);
      } else if (((c).dtor_item) === (Rules.__default.BUBBLE)) {
        return Rules.Use.create_Use(function (_pat_let11_0) {
  return function (_0_dt__update__tmp_h0) {
    return function (_pat_let12_0) {
      return function (_1_dt__update_hitem_h0) {
        return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, _1_dt__update_hitem_h0, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
      }(_pat_let12_0);
    }(0);
  }(_pat_let11_0);
}(c), ((forward) ? (11) : (21)));
      } else if (((c).dtor_item) === (Rules.__default.CLOUD)) {
        if (forward) {
          if (hasTarget) {
            return Rules.Use.create_Use(function (_pat_let13_0) {
  return function (_2_dt__update__tmp_h1) {
    return function (_pat_let14_0) {
      return function (_3_dt__update_hitem_h1) {
        return Rules.Car.create_Car((_2_dt__update__tmp_h1).dtor_shield, _3_dt__update_hitem_h1, (_2_dt__update__tmp_h1).dtor_boost, (_2_dt__update__tmp_h1).dtor_drift, (_2_dt__update__tmp_h1).dtor_cloud, (_2_dt__update__tmp_h1).dtor_spin, (_2_dt__update__tmp_h1).dtor_immune);
      }(_pat_let14_0);
    }(0);
  }(_pat_let13_0);
}(c), 12);
          } else {
            return Rules.Use.create_Use(c, 0);
          }
        } else {
          return Rules.Use.create_Use(function (_pat_let15_0) {
  return function (_4_dt__update__tmp_h2) {
    return function (_pat_let16_0) {
      return function (_5_dt__update_hitem_h2) {
        return Rules.Car.create_Car((_4_dt__update__tmp_h2).dtor_shield, _5_dt__update_hitem_h2, (_4_dt__update__tmp_h2).dtor_boost, (_4_dt__update__tmp_h2).dtor_drift, (_4_dt__update__tmp_h2).dtor_cloud, (_4_dt__update__tmp_h2).dtor_spin, (_4_dt__update__tmp_h2).dtor_immune);
      }(_pat_let16_0);
    }(0);
  }(_pat_let15_0);
}(c), 22);
        }
      } else if (((c).dtor_item) === (Rules.__default.DASH)) {
        if (forward) {
          return Rules.Use.create_Use(function (_pat_let17_0) {
  return function (_6_dt__update__tmp_h3) {
    return function (_pat_let18_0) {
      return function (_7_dt__update_hitem_h3) {
        return Rules.Car.create_Car((_6_dt__update__tmp_h3).dtor_shield, _7_dt__update_hitem_h3, (_6_dt__update__tmp_h3).dtor_boost, (_6_dt__update__tmp_h3).dtor_drift, (_6_dt__update__tmp_h3).dtor_cloud, (_6_dt__update__tmp_h3).dtor_spin, (_6_dt__update__tmp_h3).dtor_immune);
      }(_pat_let18_0);
    }(0);
  }(_pat_let17_0);
}(Rules.__default.GiveBoost(c, ch, Rules.__default.DASH__TICKS)), 13);
        } else {
          return Rules.Use.create_Use(function (_pat_let19_0) {
  return function (_8_dt__update__tmp_h4) {
    return function (_pat_let20_0) {
      return function (_9_dt__update_hitem_h4) {
        return Rules.Car.create_Car((_8_dt__update__tmp_h4).dtor_shield, _9_dt__update_hitem_h4, (_8_dt__update__tmp_h4).dtor_boost, (_8_dt__update__tmp_h4).dtor_drift, (_8_dt__update__tmp_h4).dtor_cloud, (_8_dt__update__tmp_h4).dtor_spin, (_8_dt__update__tmp_h4).dtor_immune);
      }(_pat_let20_0);
    }(0);
  }(_pat_let19_0);
}(c), 23);
        }
      } else {
        return Rules.__default.ShieldOrSwap(c, forward, hasTarget);
      }
    };
    static ShieldOrSwap(c, forward, hasTarget) {
      if (forward) {
        if (hasTarget) {
          return Rules.Use.create_Use(c, 14);
        } else {
          return Rules.Use.create_Use(c, 0);
        }
      } else if (((c).dtor_shield) === (0)) {
        return Rules.Use.create_Use(function (_pat_let21_0) {
  return function (_0_dt__update__tmp_h0) {
    return function (_pat_let22_0) {
      return function (_1_dt__update_hshield_h0) {
        return function (_pat_let23_0) {
          return function (_2_dt__update_hitem_h0) {
            return Rules.Car.create_Car(_1_dt__update_hshield_h0, _2_dt__update_hitem_h0, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
          }(_pat_let23_0);
        }(0);
      }(_pat_let22_0);
    }(1);
  }(_pat_let21_0);
}(c), 24);
      } else {
        return Rules.Use.create_Use(c, 0);
      }
    };
    static Blocked(c, forward) {
      if ((((c).dtor_item) === (Rules.__default.SWAP)) && (!(forward))) {
        return Rules.__default.ShieldOrSwap(c, false, false);
      } else {
        return Rules.Use.create_Use(c, 0);
      }
    };
    static PickUp(c, ch, item) {
      if (((c).dtor_item) === (0)) {
        let _0_dt__update__tmp_h1 = c;
        let _1_dt__update_hitem_h1 = item;
        return Rules.Car.create_Car((_0_dt__update__tmp_h1).dtor_shield, _1_dt__update_hitem_h1, (_0_dt__update__tmp_h1).dtor_boost, (_0_dt__update__tmp_h1).dtor_drift, (_0_dt__update__tmp_h1).dtor_cloud, (_0_dt__update__tmp_h1).dtor_spin, (_0_dt__update__tmp_h1).dtor_immune);
      } else {
        return c;
      }
    };
    static SpendSwap(c, ch) {
      if (((c).dtor_item) === (Rules.__default.SWAP)) {
        let _0_dt__update__tmp_h0 = c;
        let _1_dt__update_hitem_h0 = Rules.__default.NONE;
        return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, _1_dt__update_hitem_h0, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
      } else {
        return c;
      }
    };
    static SwapDone(c, ch) {
      let _0_dt__update__tmp_h0 = Rules.__default.GiveBoost(c, ch, Rules.__default.SWAP__TICKS);
      let _1_dt__update_himmune_h0 = Rules.__default.Max((c).dtor_immune, 120);
      return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, (_0_dt__update__tmp_h0).dtor_item, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, _1_dt__update_himmune_h0);
    };
    static CalmHit(c, ch) {
      let _0_dt__update__tmp_h0 = c;
      let _1_dt__update_hshield_h0 = 0;
      let _2_dt__update_himmune_h0 = 0;
      return Rules.Car.create_Car(_1_dt__update_hshield_h0, (_0_dt__update__tmp_h0).dtor_item, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, _2_dt__update_himmune_h0);
    };
    static CalmDown(c, ch) {
      if (((c).dtor_item) === (Rules.__default.SWAP)) {
        let _0_dt__update__tmp_h0 = c;
        let _1_dt__update_hitem_h0 = Rules.__default.DASH;
        return Rules.Car.create_Car((_0_dt__update__tmp_h0).dtor_shield, _1_dt__update_hitem_h0, (_0_dt__update__tmp_h0).dtor_boost, (_0_dt__update__tmp_h0).dtor_drift, (_0_dt__update__tmp_h0).dtor_cloud, (_0_dt__update__tmp_h0).dtor_spin, (_0_dt__update__tmp_h0).dtor_immune);
      } else {
        return c;
      }
    };
    static Chance(rank, late, item) {
      if ((rank) <= (2)) {
        if ((item) === (1)) {
          return 65;
        } else if ((item) === (2)) {
          return 20;
        } else if ((item) === (3)) {
          return 15;
        } else {
          return 0;
        }
      } else if ((rank) <= (5)) {
        if ((item) === (1)) {
          return 25;
        } else if ((item) === (2)) {
          return 45;
        } else if ((item) === (3)) {
          return 30;
        } else {
          return 0;
        }
      } else if ((item) === (1)) {
        return 15;
      } else if ((item) === (2)) {
        return 15;
      } else if ((item) === (3)) {
        if (late) {
          return 70;
        } else {
          return 35;
        }
      } else if ((item) === (4)) {
        if (late) {
          return 0;
        } else {
          return 35;
        }
      } else {
        return 0;
      }
    };
    static FieldRank(place, field) {
      if (((field) <= (1)) || ((place) === (1))) {
        return 1;
      } else if ((place) >= (field)) {
        return 8;
      } else if ((field) === (8)) {
        return place;
      } else {
        return Rules.__default.RankStep(place, field);
      }
    };
    static RankStep(place, field) {
      let _0_up = (place) + ((8) - (field));
      if (((place) * (2)) >= (field)) {
        return _0_up;
      } else {
        return place;
      }
    };
    static Roll(rank, late, r) {
      if ((r) < (Rules.__default.Chance(rank, late, 1))) {
        return 1;
      } else if ((r) < ((Rules.__default.Chance(rank, late, 1)) + (Rules.__default.Chance(rank, late, 2)))) {
        return 2;
      } else if ((r) < ((100) - (Rules.__default.Chance(rank, late, 4)))) {
        return 3;
      } else {
        return 4;
      }
    };
    static CatchUp(gap, boosting) {
      if ((boosting) || ((gap) <= (180))) {
        return 0;
      } else if ((gap) >= (480)) {
        return 50;
      } else {
        return _dafny.EuclideanDivisionNumber((gap) - (180), 6);
      }
    };
    static ValidProg(p) {
      return ((((0) <= ((p).dtor_lap)) && (((p).dtor_lap) <= (1000))) && (((0) <= ((p).dtor_cp)) && (((p).dtor_cp) < (Rules.__default.SECTORS)))) && (((0) <= ((p).dtor_pos)) && (((p).dtor_pos) < (1000)));
    };
    static Total(p) {
      return (((((p).dtor_lap) * (Rules.__default.SECTORS)) + ((p).dtor_cp)) * (1000)) + ((p).dtor_pos);
    };
    static Advance(p, sector, pos) {
      if ((sector) === ((p).dtor_cp)) {
        let _0_dt__update__tmp_h0 = p;
        let _1_dt__update_hpos_h0 = pos;
        return Rules.Prog.create_Prog((_0_dt__update__tmp_h0).dtor_lap, (_0_dt__update__tmp_h0).dtor_cp, _1_dt__update_hpos_h0);
      } else if ((((p).dtor_cp) < ((Rules.__default.SECTORS) - (1))) && ((sector) === (((p).dtor_cp) + (1)))) {
        return Rules.Prog.create_Prog((p).dtor_lap, sector, pos);
      } else if (((((p).dtor_cp) === ((Rules.__default.SECTORS) - (1))) && ((sector) === (0))) && (((p).dtor_lap) < (1000))) {
        return Rules.Prog.create_Prog(((p).dtor_lap) + (1), 0, pos);
      } else {
        return p;
      }
    };
    static Late(leader) {
      return ((Rules.__default.Total(leader)) * (10)) >= ((((Rules.__default.LAPS) * (Rules.__default.SECTORS)) * (1000)) * (9));
    };
    static Before(keys, a, b) {
      return (((keys)[a]) > ((keys)[b])) || ((((keys)[a]) === ((keys)[b])) && ((a) <= (b)));
    };
    static Places(keys) {
      let order = _dafny.Seq.of();
      order = _dafny.Seq.of();
      let _0_n;
      _0_n = 0;
      while ((_0_n) < (Rules.__default.CARS)) {
        let _1_k;
        _1_k = 0;
        while (((_1_k) < (_0_n)) && (Rules.__default.Before(keys, (order)[_1_k], _0_n))) {
          _1_k = (_1_k) + (1);
        }
        order = _dafny.Seq.Concat(_dafny.Seq.Concat((order).slice(0, _1_k), _dafny.Seq.of(_0_n)), (order).slice(_1_k));
        _0_n = (_0_n) + (1);
      }
      return order;
    }
    static SwapProgress(ps, a, b) {
      return _dafny.Seq.update(_dafny.Seq.update(ps, a, (ps)[b]), b, (ps)[a]);
    };
    static SwapTarget(order, me, gaps, able, late) {
      let t = 0;
      t = -1;
      if (late) {
        return t;
      }
      let _0_i;
      _0_i = 0;
      while (((order)[_0_i]) !== (me)) {
        let _1_c;
        _1_c = (order)[_0_i];
        if (((able)[_1_c]) && (((0) <= ((gaps)[_1_c])) && (((gaps)[_1_c]) <= (180)))) {
          let _2_j;
          L_ASSIGN_SUCH_THAT_0: {
            for (const _assign_such_that_0 of _dafny.IntegerRange(new BigNumber(_0_i), new BigNumber(8))) {
              _2_j = _assign_such_that_0;
              if ((((new BigNumber(_0_i)).isLessThanOrEqualTo(_2_j)) && ((_2_j).isLessThan(new BigNumber(8)))) && (((order)[_2_j]) === (me))) {
                break L_ASSIGN_SUCH_THAT_0;
              }
            }
            throw new Error("assign-such-that search produced no value");
          }
          t = _1_c;
          return t;
        }
        _0_i = (_0_i) + (1);
      }
      return t;
    }
    static RaceOver(first, now, humansLeft) {
      return ((first) >= (0)) && (((humansLeft) === (0)) || (((now) - (first)) >= (1800)));
    };
    static Points(place) {
      return (_dafny.Seq.of(10, 8, 6, 5, 4, 3, 2, 1))[place];
    };
    static AddRace(scores, order) {
      let r = _dafny.Seq.of();
      r = scores;
      let _0_k;
      _0_k = 0;
      while ((_0_k) < (Rules.__default.CARS)) {
        r = _dafny.Seq.update(r, (order)[_0_k], ((r)[(order)[_0_k]]) + (Rules.__default.Points(_0_k)));
        _0_k = (_0_k) + (1);
      }
      return r;
    }
    static Champion(scores, last) {
      let c = 0;
      c = (last)[_dafny.ZERO];
      let _0_k;
      _0_k = 1;
      while ((_0_k) < (Rules.__default.CARS)) {
        if (((scores)[(last)[_0_k]]) > ((scores)[c])) {
          c = (last)[_0_k];
        }
        _0_k = (_0_k) + (1);
      }
      return c;
    }
    static NextGrid(order) {
      return _dafny.Seq.Create(new BigNumber(8), ((_0_order) => function (_1_i) {
        return (_0_order)[(new BigNumber(7)).minus(_1_i)];
      })(order));
    };
    static Assign(picks, first) {
      let chars = _dafny.Seq.of();
      chars = _dafny.Seq.of(-1, -1, -1, -1, -1, -1, -1, -1);
      let _0_k;
      _0_k = 0;
      while ((_0_k) < (Rules.__default.CARS)) {
        let _1_s;
        _1_s = (first)[_0_k];
        if (((picks)[_1_s]) >= (0)) {
          if (!_dafny.Seq.contains(chars, (picks)[_1_s])) {
            chars = _dafny.Seq.update(chars, _1_s, (picks)[_1_s]);
          } else {
            let _2_m;
            L_ASSIGN_SUCH_THAT_0: {
              for (const _assign_such_that_0 of _dafny.IntegerRange(_dafny.ZERO, new BigNumber(8))) {
                _2_m = _assign_such_that_0;
                if ((((_dafny.ZERO).isLessThanOrEqualTo(_2_m)) && ((_2_m).isLessThan(new BigNumber(8)))) && (((chars)[_2_m]) === ((picks)[_1_s]))) {
                  break L_ASSIGN_SUCH_THAT_0;
                }
              }
              throw new Error("assign-such-that search produced no value");
            }
          }
        }
        _0_k = (_0_k) + (1);
      }
      _0_k = 0;
      while ((_0_k) < (Rules.__default.CARS)) {
        if (((chars)[_0_k]) === (-1)) {
          let _3_f;
          let _out0;
          _out0 = Rules.__default.FreeOne(chars, _0_k);
          _3_f = _out0;
          chars = _dafny.Seq.update(chars, _0_k, _3_f);
        }
        _0_k = (_0_k) + (1);
      }
      return chars;
    }
    static FreeOne(chars, hole) {
      let f = 0;
      f = 0;
      while (((f) < (Rules.__default.CARS)) && (_dafny.Seq.contains(chars, f))) {
        f = (f) + (1);
      }
      if ((f) === (Rules.__default.CARS)) {
        let _0_used;
        _0_used = function () {
          let _coll0 = new _dafny.Set();
          for (const _compr_0 of _dafny.IntegerRange(_dafny.ZERO, new BigNumber(8))) {
            let _1_i = _compr_0;
            if ((((_dafny.ZERO).isLessThanOrEqualTo(_1_i)) && ((_1_i).isLessThan(new BigNumber(8)))) && (!(_1_i).isEqualTo(new BigNumber(hole)))) {
              _coll0.add((chars)[_1_i]);
            }
          }
          return _coll0;
        }();
        let _2_all;
        _2_all = _dafny.Set.fromElements(0, 1, 2, 3, 4, 5, 6, 7);
        let _3_idx;
        _3_idx = function () {
          let _coll1 = new _dafny.Set();
          for (const _compr_1 of _dafny.IntegerRange(_dafny.ZERO, new BigNumber(8))) {
            let _4_i = _compr_1;
            if ((((_dafny.ZERO).isLessThanOrEqualTo(_4_i)) && ((_4_i).isLessThan(new BigNumber(8)))) && (!(_4_i).isEqualTo(new BigNumber(hole)))) {
              _coll1.add(_4_i);
            }
          }
          return _coll1;
        }();
      }
      return f;
    }
    static get CARS() {
      return 8;
    };
    static get NONE() {
      return 0;
    };
    static get BUBBLE() {
      return 1;
    };
    static get CLOUD() {
      return 2;
    };
    static get DASH() {
      return 3;
    };
    static get SWAP() {
      return 4;
    };
    static get GRAINS() {
      return 3;
    };
    static get SEC() {
      return 60;
    };
    static get DASH__TICKS() {
      return 120;
    };
    static get PAD__TICKS() {
      return 60;
    };
    static get SWAP__TICKS() {
      return 72;
    };
    static get START__TICKS() {
      return 48;
    };
    static get SECTORS() {
      return 24;
    };
    static get LAPS() {
      return 3;
    };
    static get RACES() {
      return 4;
    };
  };

  $module.N = class N {
    constructor () {
    }
    _parentTraits() {
      return [];
    }
    static *IntegerRange(lo, hi) {
      while (lo.isLessThan(hi)) {
        yield lo.toNumber();
        lo = lo.plus(1);
      }
    }
    static get Default() {
      return 0;
    }
    static _Is(__source) {
      let _0_x = new BigNumber(__source);
      return ((new BigNumber(-4000000000000)).isLessThanOrEqualTo(_0_x)) && ((_0_x).isLessThanOrEqualTo(new BigNumber(4000000000000)));
    }
  };

  $module.Car = class Car {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Car(shield, item, boost, drift, cloud, spin, immune) {
      let $dt = new Car(0);
      $dt.shield = shield;
      $dt.item = item;
      $dt.boost = boost;
      $dt.drift = drift;
      $dt.cloud = cloud;
      $dt.spin = spin;
      $dt.immune = immune;
      return $dt;
    }
    get is_Car() { return this.$tag === 0; }
    get dtor_shield() { return this.shield; }
    get dtor_item() { return this.item; }
    get dtor_boost() { return this.boost; }
    get dtor_drift() { return this.drift; }
    get dtor_cloud() { return this.cloud; }
    get dtor_spin() { return this.spin; }
    get dtor_immune() { return this.immune; }
    toString() {
      if (this.$tag === 0) {
        return "Rules.Car.Car" + "(" + _dafny.toString(this.shield) + ", " + _dafny.toString(this.item) + ", " + _dafny.toString(this.boost) + ", " + _dafny.toString(this.drift) + ", " + _dafny.toString(this.cloud) + ", " + _dafny.toString(this.spin) + ", " + _dafny.toString(this.immune) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && this.shield === other.shield && this.item === other.item && this.boost === other.boost && this.drift === other.drift && this.cloud === other.cloud && this.spin === other.spin && this.immune === other.immune;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Rules.Car.create_Car(0, 0, 0, 0, 0, 0, 0);
    }
    static Rtd() {
      return class {
        static get Default() {
          return Car.Default();
        }
      };
    }
  }

  $module.Hit = class Hit {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Hit(car, landed, broke) {
      let $dt = new Hit(0);
      $dt.car = car;
      $dt.landed = landed;
      $dt.broke = broke;
      return $dt;
    }
    get is_Hit() { return this.$tag === 0; }
    get dtor_car() { return this.car; }
    get dtor_landed() { return this.landed; }
    get dtor_broke() { return this.broke; }
    toString() {
      if (this.$tag === 0) {
        return "Rules.Hit.Hit" + "(" + _dafny.toString(this.car) + ", " + _dafny.toString(this.landed) + ", " + _dafny.toString(this.broke) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.car, other.car) && this.landed === other.landed && this.broke === other.broke;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Rules.Hit.create_Hit(Rules.Car.Default(), false, false);
    }
    static Rtd() {
      return class {
        static get Default() {
          return Hit.Default();
        }
      };
    }
  }

  $module.Use = class Use {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Use(car, what) {
      let $dt = new Use(0);
      $dt.car = car;
      $dt.what = what;
      return $dt;
    }
    get is_Use() { return this.$tag === 0; }
    get dtor_car() { return this.car; }
    get dtor_what() { return this.what; }
    toString() {
      if (this.$tag === 0) {
        return "Rules.Use.Use" + "(" + _dafny.toString(this.car) + ", " + _dafny.toString(this.what) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && _dafny.areEqual(this.car, other.car) && this.what === other.what;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Rules.Use.create_Use(Rules.Car.Default(), 0);
    }
    static Rtd() {
      return class {
        static get Default() {
          return Use.Default();
        }
      };
    }
  }

  $module.Prog = class Prog {
    constructor(tag) {
      this.$tag = tag;
    }
    static create_Prog(lap, cp, pos) {
      let $dt = new Prog(0);
      $dt.lap = lap;
      $dt.cp = cp;
      $dt.pos = pos;
      return $dt;
    }
    get is_Prog() { return this.$tag === 0; }
    get dtor_lap() { return this.lap; }
    get dtor_cp() { return this.cp; }
    get dtor_pos() { return this.pos; }
    toString() {
      if (this.$tag === 0) {
        return "Rules.Prog.Prog" + "(" + _dafny.toString(this.lap) + ", " + _dafny.toString(this.cp) + ", " + _dafny.toString(this.pos) + ")";
      } else  {
        return "<unexpected>";
      }
    }
    equals(other) {
      if (this === other) {
        return true;
      } else if (this.$tag === 0) {
        return other.$tag === 0 && this.lap === other.lap && this.cp === other.cp && this.pos === other.pos;
      } else  {
        return false; // unexpected
      }
    }
    static Default() {
      return Rules.Prog.create_Prog(0, 0, 0);
    }
    static Rtd() {
      return class {
        static get Default() {
          return Prog.Default();
        }
      };
    }
  }
  return $module;
})(); // end of module Rules
let _module = (function() {
  let $module = {};

  return $module;
})(); // end of module _module

export { Rules, _dafny };
