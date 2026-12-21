import Std

namespace Periodicity.QuickMass

structure Inventory where
  order : List String
  count : String → Nat

def empty : Inventory := ⟨[], fun _ => 0⟩

def add (s : Inventory) (x : String) : Inventory :=
  ⟨if s.count x = 0 then s.order ++ [x] else s.order,
    fun y => if y = x then s.count x + 1 else s.count y⟩

def undo (s : Inventory) (x : String) : Inventory :=
  ⟨if s.count x = 1 then s.order.erase x else s.order,
    fun y => if y = x then s.count x - 1 else s.count y⟩

def rebuild (latestFirst : List String) := latestFirst.reverse.foldl add empty

theorem rebuildCons (x : String) (xs : List String) :
    rebuild (x :: xs) = add (rebuild xs) x := by
  simp [rebuild, List.foldl_append]

theorem multiplicity (xs : List String) (x : String) :
    (rebuild xs).count x = xs.count x := by
  induction xs with
  | nil => rfl
  | cons a xs ih =>
    by_cases h : x = a
    · subst a
      simp [rebuildCons, add, ih]
    · simp [rebuildCons, add, ih, List.count_cons, h, Ne.symm h]

theorem membership (xs : List String) (x : String) :
    x ∈ (rebuild xs).order ↔ x ∈ xs := by
  induction xs with
  | nil => simp [rebuild, empty]
  | cons a xs ih =>
    simp only [rebuildCons, add, multiplicity, List.count_eq_zero]
    split
    · simp [ih, or_comm]
    · rename_i h
      simp only [ih, List.mem_cons]
      have ha : a ∈ xs := Classical.byContradiction h
      exact ⟨Or.inr, fun alt => alt.elim (fun eq => eq.symm ▸ ha) id⟩

theorem cancelLast (xs : List String) (x : String) :
    undo (add (rebuild xs) x) x = rebuild xs := by
  have ord : (undo (add (rebuild xs) x) x).order = (rebuild xs).order := by
    by_cases h : (rebuild xs).count x = 0
    · have noKey : x ∉ (rebuild xs).order := by
        rw [membership]
        exact List.count_eq_zero.mp ((multiplicity xs x).symm.trans h)
      simp [undo, add, h, List.erase_append_right _ noKey]
    · simp [undo, add, h]
  have cnt : (undo (add (rebuild xs) x) x).count = (rebuild xs).count := by
    funext y
    by_cases h : y = x <;> simp [undo, add, h]
  generalize undo (add (rebuild xs) x) x = left at *
  generalize rebuild xs = right at *
  cases left; cases right; simp_all

inductive Action where
  | push (key : String)
  | pop
  | clear

abbrev State := List String × Inventory

def advance (s : State) : Action → State
  | .push key => (key :: s.1, add s.2 key)
  | .pop => match s.1 with
    | [] => ([], empty)
    | key :: xs => (xs, undo s.2 key)
  | .clear => ([], empty)

def valid (s : State) : Prop := s.2 = rebuild s.1

theorem step (s : State) (h : valid s) (a : Action) : valid (advance s a) := by
  obtain ⟨xs, counts⟩ := s
  change counts = rebuild xs at h
  subst counts
  cases a with
  | push x => exact (rebuildCons x xs).symm
  | pop =>
    cases xs with
    | nil => rfl
    | cons x xs =>
      change undo (rebuild (x :: xs)) x = rebuild xs
      rw [rebuildCons, cancelLast]
  | clear => rfl

theorem invariant (actions : List Action) (s : State) (h : valid s) :
    valid (actions.foldl advance s) := by
  induction actions generalizing s with
  | nil => exact h
  | cons a rest ih => exact ih _ (step s h a)

theorem everyTrace (actions : List Action) :
    valid (actions.foldl advance ([], empty)) :=
  invariant actions _ rfl

theorem repeatedKey (n : Nat) (x : String) :
    (rebuild (List.replicate (n+1) x)).order = [x] := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [List.replicate_succ, rebuildCons]
    simp [add, multiplicity, ih]

def scanned : Nat → Nat
  | 0 => 0
  | n + 1 => scanned n + (n + 1)

theorem quadratic (n : Nat) : 2 * scanned n = n * (n + 1) := by
  induction n with
  | zero => rfl
  | succ n ih =>
    rw [scanned, Nat.mul_add, ih, Nat.succ_mul n (n + 1 + 1), Nat.mul_succ n (n + 1)]
    omega

#print axioms everyTrace
#print axioms membership
#print axioms multiplicity
#print axioms quadratic
#print axioms repeatedKey

variable {α β : Type}

def rows (db : String → α) (items : List String) : String → Option α :=
  items.foldl (fun f x y => if y = x then some (db x) else f y) (fun _ => none)

theorem lookup (db : String → α) (items : List String) (k : String) :
    rows db items k = if k ∈ items then some (db k) else none := by
  suffices ∀ xs : List String, rows db xs.reverse k =
      if k ∈ xs then some (db k) else none by
    simpa using this items.reverse
  intro xs
  induction xs with
  | nil => simp [rows]
  | cons x xs ih =>
    unfold rows at *
    by_cases h : k = x <;> simp [List.foldl_append, h, ih, -List.foldl_reverse]

theorem deduplicate (db : String → α) (xs : List String) :
    rows db xs.reverse = rows db (rebuild xs).order := by
  funext k
  simp [lookup, membership]

theorem observed (db : String → α) (xs : List String) (s : Inventory)
    (ok : valid (xs,s)) (evaluate : Inventory → (String → Option α) → β) :
    evaluate s (rows db s.order) = evaluate (rebuild xs) (rows db xs.reverse) := by
  change s = rebuild xs at ok
  rw [ok, deduplicate]

#print axioms observed

end Periodicity.QuickMass
