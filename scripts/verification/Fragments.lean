import Std

namespace Periodicity.Fragments

inductive Token where
  | literal (text : String)
  | ref (i : Nat)

def encode (lookup : String → Option Nat) (s : String) : Token :=
  match lookup s with
  | none => .literal s
  | some i => .ref i

def decode (dict : List String) : Token → Option String
  | .literal s => some s
  | .ref i => dict[i]?

def Valid (dict : List String) (lookup : String → Option Nat) : Prop :=
  ∀ s i, lookup s = some i → dict[i]? = some s

theorem oneToken (dict : List String) (lookup : String → Option Nat)
    (valid : Valid dict lookup) (s : String) :
    decode dict (encode lookup s) = some s := by
  cases h : lookup s with
  | none => simp [encode, h, decode]
  | some i => simpa [encode, h, decode] using valid s i h

theorem roundTrip (dict : List String) (lookup : String → Option Nat)
    (valid : Valid dict lookup) (xs : List String) :
    (xs.map (encode lookup)).mapM (decode dict) = some xs := by
  induction xs with
  | nil => rfl
  | cons x xs ih => simp [List.mapM_cons, ih, oneToken dict lookup valid]

theorem sameText (dict : List String) (lookup : String → Option Nat)
    (valid : Valid dict lookup) (xs : List String) (body : String)
    (lossless : String.join xs = body) :
    ((xs.map (encode lookup)).mapM (decode dict)).map String.join = some body := by
  rw [roundTrip _ _ valid, ← lossless]
  rfl

theorem savings (xs : List (Nat × Nat)) (margin : Nat)
    (h : ∀ row ∈ xs, row.2 + margin ≤ row.1) :
    (xs.map Prod.snd).sum + xs.length * margin ≤ (xs.map Prod.fst).sum := by
  induction xs with
  | nil => simp
  | cons row xs ih =>
    have sh := h row (by simp)
    have st := ih (fun x hx => h x (by simp [hx]))
    simp only [List.map_cons, List.sum_cons, List.length_cons, Nat.succ_mul]
    omega

theorem breakEven (xs : List (Nat × Nat)) (margin fixed : Nat)
    (h : ∀ row ∈ xs, row.2 + margin ≤ row.1)
    (enough : fixed < xs.length * margin) :
    fixed + (xs.map Prod.snd).sum < (xs.map Prod.fst).sum := by
  have total := savings xs margin h
  omega

theorem payback (xs : List (Nat × Nat)) (seed original extra client margin : Nat)
    (first : seed ≤ original + extra)
    (later : ∀ row ∈ xs, row.2 + margin ≤ row.1)
    (enough : extra + client < xs.length * margin) :
    client + seed + (xs.map Prod.snd).sum < original + (xs.map Prod.fst).sum := by
  have saving := savings xs margin later
  omega

#print axioms payback
#print axioms sameText
#print axioms breakEven

theorem mix (extra saved total two : Nat) (valid : two ≤ total) :
    (total - two) * extra < two * saved ↔ total * extra < two * (extra + saved) := by
  rw [Nat.mul_add, Nat.sub_mul]
  have h := Nat.mul_le_mul_right extra valid
  omega

#print axioms mix

end Periodicity.Fragments
