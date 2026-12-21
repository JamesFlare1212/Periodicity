import Std

namespace Periodicity.Search

variable {α : Type}

def first (p : α → Bool) : Nat → List α → List α
  | 0, _ => []
  | _ + 1, [] => []
  | n + 1, x :: xs =>
    if p x then x :: first p n xs else first p (n + 1) xs

def visits (p : α → Bool) : Nat → List α → Nat
  | 0, _ => 0
  | _ + 1, [] => 0
  | n + 1, x :: xs =>
    1 + if p x then visits p n xs else visits p (n + 1) xs

theorem prefixCorrect (p : α → Bool) (xs : List α) (k : Nat) :
    first p k xs = (xs.filter p).take k := by
  induction xs generalizing k with
  | nil => cases k <;> simp [first]
  | cons a xs ih =>
    cases k with
    | zero => simp [first]
    | succ n => cases h : p a <;> simp [first, h, ih]

theorem bounded (p : α → Bool) (xs : List α) (k : Nat) :
    visits p k xs ≤ xs.length := by
  induction xs generalizing k with
  | nil => cases k <;> simp [visits]
  | cons x xs ih =>
    cases k with
    | zero => simp [visits]
    | succ n =>
      rw [visits, List.length_cons]
      split
      · have h := ih n; omega
      · have h := ih (n + 1); omega

variable [DecidableEq α]

def baseline (p : α → Bool) (xs : List α) (hit : Option α) (k : Nat) :=
  match hit with
  | none => (xs.filter p).take k
  | some h => (h :: (xs.filter p).filter (fun x => x != h)).take k

def limited (p : α → Bool) (xs : List α) (hit : Option α) (k : Nat) :=
  match hit, k with
  | none, _ => first p k xs
  | some _, 0 => []
  | some h, n + 1 => h :: first (fun x => x != h && p x) n xs

theorem rankedCorrect (p : α → Bool) (xs : List α) (hit : Option α) (k : Nat) :
    limited p xs hit k = baseline p xs hit k := by
  cases hit <;> cases k <;>
    simp [baseline, limited, prefixCorrect, List.filter_filter]

omit [DecidableEq α] in
theorem worstCase (xs : List α) (k : Nat) :
    visits (fun _ => false) (k + 1) xs = xs.length := by
  induction xs with
  | nil => rfl
  | cons a xs ih => simp [visits, ih, Nat.add_comm]

theorem earlyStop :
    visits (fun _ => true) 6 (List.range 118) = 6 := by decide

#print axioms rankedCorrect
#print axioms bounded
#print axioms worstCase

theorem noMatchLowerBound (xs reads : List α) (k : Nat)
    (indistinguishable : ∀ q : α → Bool, (∀ x ∈ reads, q x = false) →
      (xs.filter q).take (k + 1) = []) (x : α) (member : x ∈ xs) : x ∈ reads := by
  by_cases hit : x ∈ reads
  · exact hit
  · let q : α → Bool := fun y => y == x
    have included : x ∈ xs.filter q := by simp [q, member]
    have observed : ∀ y ∈ reads, q y = false := by
      intro y hy
      have ne : y ≠ x := by
        intro eq
        exact hit (eq ▸ hy)
      simp [q, ne]
    have no := indistinguishable q observed
    cases h : xs.filter q with
    | nil => simp [h] at included
    | cons a rest => simp [h] at no

#print axioms noMatchLowerBound

end Periodicity.Search
