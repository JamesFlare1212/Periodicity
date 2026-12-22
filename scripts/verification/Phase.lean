import Std

namespace Periodicity.Phase

inductive Phase where
  | gas | liquid | solid | unknown
  deriving DecidableEq, Repr

structure Entry where
  melt : Option Nat
  boil : Option Nat
  reference : Phase

def reached (edge : Option Nat) (t : Nat) : Bool :=
  edge.any (fun v => v ≤ t)

def classify (special : Nat → Bool) (e : Entry) (t : Nat) : Phase :=
  if reached e.boil t then .gas
  else if e.melt.isSome && !reached e.melt t then .solid
  else if e.melt.isSome && e.boil.isSome then .liquid
  else if special t then e.reference
  else .unknown

def crossing (edge : Option Nat) (a b : Nat) : Bool :=
  edge.any (fun v => min a b < v && v ≤ max a b)

theorem crossingIff (edge : Option Nat) (a b : Nat) :
    crossing edge a b = true ↔ reached edge a ≠ reached edge b := by
  cases edge with
  | none => simp [reached, crossing]
  | some v =>
    simp [reached, crossing, Option.any]
    omega

variable (special : Nat → Bool)

def candidate (a b : Nat) (e : Entry) : Bool :=
  (special a != special b) || crossing e.melt a b || crossing e.boil a b

theorem unchanged (a b : Nat) (e : Entry) (h : candidate special a b e = false) :
    classify special e a = classify special e b := by
  simp only [candidate, Bool.or_eq_false_iff, bne_eq_false_iff_eq] at h
  have stable (v : Option Nat) (no : crossing v a b = false) : reached v a = reached v b := by
    apply Classical.byContradiction
    intro ne
    have yes := (crossingIff v a b).mpr ne
    simp [no] at yes
  unfold classify
  rw [stable _ h.1.2, stable _ h.2, h.1.1]

def changed (a b : Nat) (e : Entry) : Bool :=
  decide (classify special e a ≠ classify special e b)

theorem sameChanges (xs : List Entry) (a b : Nat) :
    (xs.filter (candidate special a b)).filter (changed special a b) =
    xs.filter (changed special a b) := by
  rw [List.filter_filter]
  congr 1
  funext e
  cases h : candidate special a b e with
  | false => simp [changed, unchanged special a b e h]
  | true => simp

def unitAt (q : Phase) (t : Nat) (e : Entry) : Int :=
  if classify special e t = q then 1 else 0

def total (q : Phase) (t : Nat) (xs : List Entry) : Int :=
  (xs.map (unitAt special q t)).sum

def adjust (q : Phase) (a b : Nat) (n : Int) (e : Entry) : Int :=
  n - unitAt special q a e + unitAt special q b e

theorem foldChange (q : Phase) (a b : Nat) (xs : List Entry) (n : Int) :
    (xs.filter (candidate special a b)).foldl (adjust special q a b) n =
    n - total special q a xs + total special q b xs := by
  induction xs generalizing n with
  | nil => simp [total]
  | cons e xs ih =>
    rw [List.filter_cons]
    cases h : candidate special a b e with
    | true =>
      simp only [if_true, List.foldl_cons, ih, total, List.map_cons, List.sum_cons, adjust]
      omega
    | false =>
      have he : unitAt special q a e = unitAt special q b e := by
        simp [unitAt, unchanged special a b e h]
      simp only [Bool.false_eq_true, if_false, ih, total, List.map_cons, List.sum_cons, he]
      omega

theorem totalsCorrect (q : Phase) (a b : Nat) (xs : List Entry) :
    (xs.filter (candidate special a b)).foldl (adjust special q a b) (total special q a xs) =
    total special q b xs := by
  rw [foldChange]
  omega

theorem totalsInAnyOrder (q : Phase) (a b : Nat) (xs hits : List Entry)
    (h : hits.Perm (xs.filter (candidate special a b))) :
    hits.foldl (adjust special q a b) (total special q a xs) = total special q b xs := by
  have comm : ∀ x ∈ hits, ∀ y ∈ hits, ∀ z,
      adjust special q a b (adjust special q a b z x) y =
      adjust special q a b (adjust special q a b z y) x := by
    intro x _ y _ z
    unfold adjust
    omega
  rw [h.foldl_eq' (f := adjust special q a b) comm, totalsCorrect]

def advance (state : Nat × (Entry → Phase)) (b : Nat) : Nat × (Entry → Phase) :=
  (b, fun e => if candidate special state.1 b e then classify special e b else state.2 e)

theorem anySequence (steps : List Nat) (state : Nat × (Entry → Phase))
    (ok : ∀ e, state.2 e = classify special e state.1) :
    let final := steps.foldl (advance special) state
    ∀ e, final.2 e = classify special e final.1 := by
  induction steps generalizing state with
  | nil => exact ok
  | cons b steps ih =>
    apply ih
    intro e
    simp only [advance]
    cases h : candidate special state.1 b e with
    | true => rfl
    | false => exact (ok e).trans (unchanged special state.1 b e h)

theorem callBound (a b : Nat) (xs : List Entry) (k : Nat) (nonempty : 0 < xs.length) :
    (xs.filter (candidate special a b)).length + k < 2 * xs.length + k := by
  have h := List.length_filter_le (candidate special a b) xs
  omega

theorem endpointWitness :
    let e : Entry := ⟨none, none, .solid⟩
    let s := fun t : Nat => t == 7
    crossing e.boil 6 7 = false ∧ crossing e.melt 6 7 = false ∧
      classify s e 6 ≠ classify s e 7 := by decide

#print axioms sameChanges
#print axioms totalsCorrect
#print axioms callBound
#print axioms totalsInAnyOrder
#print axioms anySequence

def upper (v : Nat → Nat) (t lo hi : Nat) : Nat :=
  if lo < hi then
    if v ((lo + hi) / 2) ≤ t then upper v t ((lo + hi) / 2 + 1) hi
    else upper v t lo ((lo + hi) / 2)
  else lo
termination_by hi - lo
decreasing_by all_goals omega

theorem upperSpec (v : Nat → Nat) (sorted : ∀ i j, i ≤ j → v i ≤ v j)
    (t lo hi : Nat) (valid : lo ≤ hi) :
    lo ≤ upper v t lo hi ∧ upper v t lo hi ≤ hi ∧
    ∀ i, lo ≤ i → i < hi → (i < upper v t lo hi ↔ v i ≤ t) := by
  rw [upper]
  split
  · split
    · have result := upperSpec v sorted t ((lo + hi) / 2 + 1) hi (by omega)
      obtain ⟨l, r, ih⟩ := result
      refine ⟨by omega, by omega, ?_⟩
      intro i il ir
      by_cases le : i ≤ (lo + hi) / 2
      · have vm := sorted _ _ le
        omega
      · exact ih i (by omega) ir
    · have result := upperSpec v sorted t lo ((lo + hi) / 2) (by omega)
      obtain ⟨l, r, ih⟩ := result
      refine ⟨by omega, by omega, ?_⟩
      intro i il ir
      by_cases ge : (lo + hi) / 2 ≤ i
      · have vm := sorted _ _ ge
        omega
      · exact ih i il (by omega)
  · exact ⟨by omega, by omega, fun i il ir => by omega⟩
termination_by hi - lo
decreasing_by all_goals omega

theorem window (v : Nat → Nat) (sorted : ∀ i j, i ≤ j → v i ≤ v j)
    (n i a b : Nat) (hi : i < n) :
    (upper v (min a b) 0 n ≤ i ∧ i < upper v (max a b) 0 n) ↔
    crossing (some (v i)) a b = true := by
  have p := (upperSpec v sorted (min a b) 0 n (by omega)).2.2 i (by omega) hi
  have q := (upperSpec v sorted (max a b) 0 n (by omega)).2.2 i (by omega) hi
  simp [crossing, Option.any]
  omega

#print axioms window

theorem crossingExists (edge : Option Nat) (a b : Nat) :
    crossing edge a b = true ↔ ∃ x, edge = some x ∧ min a b < x ∧ x ≤ max a b := by
  cases edge <;> simp [crossing, Option.any]

def IndexOf (e : Entry) (v : Nat → Nat) (belongs : Nat → Prop) (n : Nat) : Prop :=
  ∀ x, (∃ i, i < n ∧ belongs i ∧ v i = x) ↔ (e.melt = some x ∨ e.boil = some x)

def Hit (v : Nat → Nat) (belongs : Nat → Prop) (n a b : Nat) : Prop :=
  special a ≠ special b ∨ ∃ i, i < n ∧ belongs i ∧
    upper v (min a b) 0 n ≤ i ∧ i < upper v (max a b) 0 n

theorem indexCorrect (e : Entry) (v : Nat → Nat) (belongs : Nat → Prop)
    (n a b : Nat) (ordered : ∀ i j, i ≤ j → v i ≤ v j) (ok : IndexOf e v belongs n) :
    Hit special v belongs n a b ↔ candidate special a b e = true := by
  unfold Hit candidate
  simp only [Bool.or_eq_true, bne_iff_ne, crossingExists]
  have found (x : Nat) (rel : e.melt = some x ∨ e.boil = some x)
      (hx : min a b < x ∧ x ≤ max a b) :
      ∃ i, i < n ∧ belongs i ∧ upper v (min a b) 0 n ≤ i ∧ i < upper v (max a b) 0 n := by
    obtain ⟨i, hi, he, val⟩ := (ok x).mpr rel
    exact ⟨i, hi, he, (window v ordered n i a b hi).mpr
      ((crossingExists _ a b).mpr ⟨x, congrArg some val, hx⟩)⟩
  constructor
  · rintro (s | ⟨i, hi, he, bounds⟩)
    · exact Or.inl (Or.inl s)
    · have cross := (window v ordered n i a b hi).mp bounds
      obtain ⟨x, ex, hx⟩ := (crossingExists _ a b).mp cross
      cases (ok x).mp ⟨i, hi, he, Option.some.inj ex⟩ with
      | inl melt => exact Or.inl (Or.inr ⟨x, melt, hx⟩)
      | inr boil => exact Or.inr ⟨x, boil, hx⟩
  · rintro ((s | ⟨x, melt, hx⟩) | ⟨x, boil, hx⟩)
    · exact Or.inl s
    · exact Or.inr (found x (Or.inl melt) hx)
    · exact Or.inr (found x (Or.inr boil) hx)

#print axioms indexCorrect

end Periodicity.Phase
