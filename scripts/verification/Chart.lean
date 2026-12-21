import Std

namespace Periodicity.Chart

def choose (d : Nat → Nat) (best i : Nat) : Nat :=
  if d i < d best then i else best

def scan (d : Nat → Nat) (a n : Nat) : Nat :=
  (List.range' (a + 1) n).foldl (choose d) a

theorem scanStep (d : Nat → Nat) (a n : Nat) :
    scan d a (n + 1) = choose d (scan d a n) (a + (n + 1)) := by
  unfold scan
  rw [List.range'_1_concat, List.foldl_append, show a + 1 + n = a + (n + 1) by omega]
  rfl

theorem scanBounds (d : Nat → Nat) (a n : Nat) :
    a ≤ scan d a n ∧ scan d a n ≤ a + n := by
  induction n with
  | zero => simp [scan]
  | succ n ih =>
    rw [scanStep]
    unfold choose
    split <;> omega

theorem firstMinimum (d : Nat → Nat) (a n k : Nat)
    (lo : a ≤ k) (hi : k ≤ a + n)
    (left : ∀ i, a ≤ i → i < k → d k < d i)
    (right : ∀ i, k < i → i ≤ a + n → d k ≤ d i) :
    scan d a n = k := by
  induction n with
  | zero => simp [scan]; omega
  | succ n ih =>
    rw [scanStep]
    by_cases h : k ≤ a + n
    · rw [ih h (fun i lt le => right i lt (by omega))]
      exact if_neg (Nat.not_lt.mpr (right _ (by omega) (by omega)))
    · have bounds := scanBounds d a n
      have eq : a + (n + 1) = k := by omega
      rw [eq]
      exact if_pos (left _ bounds.1 (by omega))

abbrev scale : Nat := 4503599627370496

def nearest (t : Nat) : Nat :=
  t / scale + if t % scale > 2251799813685248 then 1 else 0

def distance (t i : Nat) : Nat := (i * scale - t) + (t - i * scale)

def Accurate (d : Nat → Nat) (t a n : Nat) : Prop :=
  ∀ i, a ≤ i → i ≤ a + n → min (d i) scale = min (distance t i) scale

theorem roundBounds (t : Nat) :
    nearest t * scale < t + 2251799813685248 ∧
    t ≤ nearest t * scale + 2251799813685248 := by
  unfold nearest scale
  split <;> omega

theorem nearestCorrect (d : Nat → Nat) (t a n : Nat)
    (lo : a * scale ≤ t) (hi : t ≤ (a + n) * scale)
    (acc : Accurate d t a n) :
    scan d a n = nearest t ∧ nearest t - a ≤ n := by
  have h := roundBounds t
  unfold scale at lo hi h
  have kl : a ≤ nearest t := by omega
  have kh : nearest t ≤ a + n := by omega
  have dk := acc _ kl kh
  unfold distance scale at dk
  refine ⟨firstMinimum d a n _ kl kh ?_ ?_, by omega⟩
  · intro i il ik
    have di := acc i il (by omega)
    unfold distance scale at di
    omega
  · intro i ki ih
    have di := acc i (by omega) ih
    unfold distance scale at di
    omega

def measuredScan (d : Nat → Nat) (a n : Nat) : Nat × Nat :=
  (List.range' (a + 1) n).foldl
    (fun result i => (choose d result.1 i, result.2 + 1)) (a, 0)

theorem measured (d : Nat → Nat) (a n : Nat) :
    measuredScan d a n = (scan d a n, n) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    unfold measuredScan at *
    rw [List.range'_1_concat, List.foldl_append, ih, scanStep,
      show a + 1 + n = a + (n + 1) by omega]
    rfl

theorem denseCost (d : Nat → Nat) (t a n : Nat)
    (lo : a * scale ≤ t) (hi : t ≤ (a + n) * scale)
    (acc : Accurate d t a n) (atLeastThree : 1 < n) :
    (measuredScan d a n).1 = nearest t ∧ 1 < (measuredScan d a n).2 := by
  rw [measured]
  exact ⟨(nearestCorrect d t a n lo hi acc).1, atLeastThree⟩

theorem tie : nearest (6 * scale + 2251799813685248) = 6 := by decide

#print axioms nearestCorrect
#print axioms denseCost

def gap (x y : Nat) : Nat := (x - y) + (y - x)

def Representable (m : Nat) : Prop :=
  ∃ significand shift : Nat, significand < 2 * scale ∧ shift ≤ 6 ∧
    m = significand * 2 ^ shift

def Rounds (round : Nat → Nat) : Prop :=
  ∀ t m, t ≤ 118 * scale → Representable m →
    gap t (round t) ≤ gap t m

theorem smallExact (round : Nat → Nat) (h : Rounds round) (t : Nat) (ht : t ≤ scale) :
    round t = t := by
  have hm : Representable t := ⟨t, 0, by unfold scale at *; omega, by decide, by simp⟩
  have x := h t t (by unfold scale at *; omega) hm
  unfold gap at x
  omega

theorem clipped (round : Nat → Nat) (h : Rounds round) (t : Nat)
    (ht : t ≤ 118 * scale) : min (round t) scale = min t scale := by
  by_cases hx : t ≤ scale
  · rw [smallExact round h t hx]
  · have hm : Representable scale := ⟨scale, 0, by decide, by decide, by simp⟩
    have x := h t scale ht hm
    unfold gap at x
    omega

def direct (round : Nat → Nat) (t : Nat) : Nat :=
  t / scale + if round (t - (t / scale) * scale) > 2251799813685248 then 1 else 0

theorem binarySelection (round : Nat → Nat) (h : Rounds round) (t a n : Nat)
    (maxId : a + n ≤ 118) (lo : a * scale ≤ t) (hi : t ≤ (a + n) * scale) :
    scan (fun i => round (distance t i)) a n = direct round t ∧
    direct round t - a ≤ n := by
  have directEq : direct round t = nearest t := by
    have rem : t - (t / scale) * scale = t % scale := by unfold scale; omega
    unfold direct nearest
    rw [rem, smallExact round h _ (Nat.le_of_lt (Nat.mod_lt _ (by decide)))]
  rw [directEq]
  apply nearestCorrect _ _ _ _ lo hi
  intro i il ir
  apply clipped round h
  unfold distance
  unfold scale at lo hi ⊢
  omega

#print axioms binarySelection

end Periodicity.Chart
