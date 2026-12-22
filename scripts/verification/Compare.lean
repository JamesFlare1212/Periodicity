import Std

namespace Periodicity.Compare

abbrev Ids := List Nat

def full (xs : Ids) : Bool := xs.length == 4

def state (chosen capped : Bool) : Bool × Bool :=
  (chosen, capped && !chosen)

def view (xs : Ids) (i : Nat) := state (xs.contains i) (full xs)

def affected (u old new : Ids) : Ids :=
  if full old = full new then
    old.filter (fun i => !new.contains i) ++ new.filter (fun i => !old.contains i)
  else
    u.filter (fun i => !(old.contains i && new.contains i))

theorem exactSet (u old new : Ids) (i : Nat) (hi : i ∈ u) :
    i ∈ affected u old new ↔ view old i ≠ view new i := by
  unfold affected view state
  split
  · rename_i eq
    rw [eq]
    simp only [List.mem_append, List.mem_filter, ← List.contains_iff]
    cases ho : old.contains i <;> cases hn : new.contains i <;> simp_all
  · rename_i ne
    simp only [List.mem_filter, hi, true_and]
    cases f : full old <;> cases g : full new <;>
      cases old.contains i <;> cases new.contains i <;> simp_all

def Correct (u a b writes : Ids) : Prop :=
  ∀ i, i ∈ u → (if i ∈ writes then view b i else view a i) = view b i

theorem sufficient (u a b : Ids) : Correct u a b (affected u a b) := by
  intro i hi
  split
  · rfl
  · rename_i skip
    exact Classical.byContradiction (fun ne => skip ((exactSet u a b i hi).mpr ne))

theorem necessary (u a b writes : Ids) (ok : Correct u a b writes)
    (i : Nat) (hi : i ∈ u) (dirty : i ∈ affected u a b) : i ∈ writes := by
  by_cases hit : i ∈ writes
  · exact hit
  · have stable := ok i hi
    rw [if_neg hit] at stable
    exact False.elim (((exactSet u a b i hi).mp dirty) stable)

def touches (u writes : Ids) : Nat := (u.filter writes.contains).length

theorem touchesMono (u x y : Ids) (h : ∀ i, i ∈ u → i ∈ x → i ∈ y) :
    touches u x ≤ touches u y := by
  unfold touches
  induction u with
  | nil => simp
  | cons a as ih =>
    have tail := ih (fun i hi => h i (by simp [hi]))
    have head := h a (by simp)
    rw [List.filter_cons, List.filter_cons]
    split <;> split <;> simp_all <;> omega

theorem lowerBound (u a b writes : Ids) (ok : Correct u a b writes) :
    touches u (affected u a b) ≤ touches u writes :=
  touchesMono u _ _ (necessary u a b writes ok)

theorem sparseBound (u a b : Ids) (ha : a.length ≤ 4) (hb : b.length ≤ 4)
    (same : full a = full b) : (affected u a b).length ≤ 8 := by
  unfold affected
  rw [if_pos same, List.length_append]
  have ax := List.length_filter_le (fun i => !b.contains i) a
  have bx := List.length_filter_le (fun i => !a.contains i) b
  omega

def allIds := List.range' 1 118

theorem capWitness :
    (affected allIds [6,14,1] [6,14,1,8]).length = 115 := by decide

theorem filterTouches (u : Ids) (p : Nat → Bool) :
    touches u (u.filter p) = (u.filter p).length := by
  unfold touches
  apply congrArg List.length
  apply List.filter_congr
  intro i hi
  exact Bool.eq_iff_iff.mpr (by simp [hi])

theorem mustTouch115 (writes : Ids)
    (ok : Correct allIds [6,14,1] [6,14,1,8] writes) :
    115 ≤ touches allIds writes := by
  have h := lowerBound _ _ _ _ ok
  have flip : full [6,14,1] ≠ full [6,14,1,8] := by decide
  have count := capWitness
  unfold affected at h count
  rw [if_neg flip, filterTouches] at h
  rw [if_neg flip] at count
  rwa [count] at h

theorem reorderWitness :
    affected allIds [6,14] [14,6] = [] := by decide

#print axioms mustTouch115
#print axioms lowerBound
#print axioms sufficient
#print axioms sparseBound

def writes (chosen disabled : Bool) : Nat :=
  (if chosen then 3 else 0) + (if disabled then 2 else 0)

def applyPatch (a b : Bool × Bool) (c d : Bool) : Bool × Bool :=
  (if c then b.1 else a.1, if d then b.2 else a.2)

def minimum (a b : Bool × Bool) := writes (a.1 != b.1) (a.2 != b.2)

theorem fewestAttributes (a b : Bool × Bool) (c d : Bool)
    (ok : applyPatch a b c d = b) :
    minimum a b ≤ writes c d := by
  obtain ⟨u,v⟩ := a
  obtain ⟨x,y⟩ := b
  by_cases hu : u = x <;> by_cases hv : v = y <;> cases c <;> cases d <;>
    simp_all [minimum, writes, applyPatch]

theorem meetsMinimum (a b : Bool × Bool) :
    applyPatch a b (a.1 != b.1) (a.2 != b.2) = b := by
  apply Prod.ext <;> simp [applyPatch] <;> split <;> trivial

theorem dominatesOriginal (a b f g : Bool) :
    minimum (state a f) (state b g) ≤ writes (a != b) (a != b || f != g) := by
  cases a <;> cases b <;> cases f <;> cases g <;> decide

#print axioms fewestAttributes
#print axioms meetsMinimum
#print axioms dominatesOriginal

end Periodicity.Compare
