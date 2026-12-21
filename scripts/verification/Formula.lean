import Std

namespace Periodicity.Formula

variable {α β γ : Type}

abbrev Catalog (α : Type) := List (String × α)
abbrev Index (α : Type) := String → Option α
abbrev Keys := String → Bool

def insertKey (f : Keys) (pair : String × α) : Keys :=
  fun s => if s = pair.1 then true else f s

def insertRow (f : Index α) (pair : String × α) : Index α :=
  fun s => if s = pair.1 then some pair.2 else f s

def domain (f : Index α) : Keys := fun s => (f s).isSome

theorem indexInvariant (db : Catalog α) (rows : Index α) :
    db.foldl insertKey (domain rows) = domain (db.foldl insertRow rows) := by
  induction db generalizing rows with
  | nil => rfl
  | cons e rest ih =>
    have step : insertKey (domain rows) e = domain (insertRow rows e) := by
      funext s
      by_cases h : s = e.1 <;> simp [insertKey, insertRow, domain, h]
    simpa only [List.foldl_cons, step] using ih (insertRow rows e)

def original (db : Catalog α) (parse : Keys → β) (finish : β → Index α → γ) : γ :=
  finish (parse (db.foldl insertKey (fun _ => false))) (db.foldl insertRow (fun _ => none))

def shared (db : Catalog α) (parse : Keys → β) (finish : β → Index α → γ) : γ :=
  let rows := db.foldl insertRow (fun _ => none)
  finish (parse (domain rows)) rows

theorem indexFusion (db : Catalog α) (parse : Keys → β) (finish : β → Index α → γ) :
    original db parse finish = shared db parse finish := by
  simp only [original, shared]
  rw [← indexInvariant]
  rfl

theorem repeatedVisits (n successes failures : Nat) (hn : 0 < n) (hs : 0 < successes) :
    n < n * (successes + failures) + n * successes := by
  have h1 := Nat.mul_le_mul_left n (show 1 ≤ successes + failures by omega)
  have h2 := Nat.mul_le_mul_left n hs
  omega

structure Counts where
  atKey : String → Nat
  order : List String

abbrev Result := Except Nat Counts

def put (a : Counts) (key : String) (amount pos : Nat) : Result :=
  let old := a.atKey key
  let next := old + amount
  if 9007199254740991 < next then .error pos
  else .ok ⟨fun k => if k = key then next else a.atKey k,
    if old = 0 then a.order ++ [key] else a.order⟩

def merge (xs : Catalog Nat) (multiplier pos : Nat) (a : Counts) : Result :=
  xs.foldl (fun result entry =>
    result.bind (fun counts => put counts entry.1 (entry.2 * multiplier) pos)) (.ok a)

inductive Instruction where
  | atom (key : String) (amount pos : Nat)
  | group (entries : Catalog Nat) (multiplier pos : Nat)
  | reject (pos : Nat)

def step (fast : Bool) (a : Counts) (op : Instruction) : Result :=
  match op with
  | .atom s n pos => if fast then put a s n pos else merge [(s,n)] 1 pos a
  | .group xs k pos => merge xs k pos a
  | .reject pos => .error pos

theorem directAtom (a : Counts) (op : Instruction) :
    step false a op = step true a op := by
  cases op with
  | atom s n p =>
    change put a s (n * 1) p = put a s n p
    rw [Nat.mul_one]
  | _ => rfl

def run (fast : Bool) (a : Counts) (ops : List Instruction) : Result :=
  ops.foldl (fun result op => result.bind (fun counts => step fast counts op)) (.ok a)

theorem sameExecution (a : Counts) (ops : List Instruction) :
    run false a ops = run true a ops := by
  have h : step false = step true := by
    funext c op
    exact directAtom c op
  unfold run
  rw [h]

def charge (fast : Bool) (input : Result) (op : Instruction) : Nat :=
  match fast, input, op with
  | false, .ok _, .atom .. => 1
  | _, _, _ => 0

def counted (fast : Bool) (r : Result) : List Instruction → Result × Nat
  | [] => (r, 0)
  | op :: rest =>
    let tail := counted fast (r.bind (fun a => step fast a op)) rest
    (tail.1, charge fast r op + tail.2)

theorem countedResult (fast : Bool) (r : Result) (ops : List Instruction) :
    (counted fast r ops).1 =
    ops.foldl (fun result op => result.bind (fun a => step fast a op)) r := by
  induction ops generalizing r with
  | nil => rfl
  | cons op rest ih => exact ih _

theorem zeroCost (r : Result) (ops : List Instruction) :
    (counted true r ops).2 = 0 := by
  induction ops generalizing r with
  | nil => rfl
  | cons op rest ih => simp [counted, charge, ih]

theorem afterError (fast : Bool) (pos : Nat) (ops : List Instruction) :
    counted fast (.error pos) ops = (.error pos, 0) := by
  induction ops with
  | nil => rfl
  | cons op rest ih => cases fast <;> simp [counted, charge, Except.bind, ih]

theorem strictSaving (a : Counts) (rest : List Instruction) (s : String) (n pos : Nat) :
    let trace := .atom s n pos :: rest
    (counted true (.ok a) trace).1 = (counted false (.ok a) trace).1 ∧
    (counted true (.ok a) trace).2 < (counted false (.ok a) trace).2 := by
  dsimp only
  constructor
  · rw [countedResult, countedResult]
    exact (sameExecution a _).symm
  · rw [zeroCost, counted]
    simp [charge]
    omega

#print axioms afterError
#print axioms indexFusion
#print axioms repeatedVisits
#print axioms sameExecution
#print axioms strictSaving

abbrev cutoff : Nat := 9007199254740992

def gap (x y : Nat) := (x - y) + (y - x)

def Rounds (r : Nat → Nat) : Prop :=
  ∀ n m, m ≤ cutoff → gap n (r n) ≤ gap n m

theorem clip (r : Nat → Nat) (h : Rounds r) (n : Nat) :
    min (r n) cutoff = min n cutoff := by
  by_cases small : n ≤ cutoff
  · have eq := h n n small
    unfold gap at eq
    omega
  · have bound := h n cutoff (Nat.le_refl _)
    unfold gap at bound
    omega

def guarded (x : Nat) : Option Nat :=
  if x < cutoff then some x else none

theorem safeUpdate (r : Nat → Nat) (h : Rounds r) (old amount multiplier : Nat) :
    guarded (r (old + r (amount * multiplier))) =
    guarded (old + amount * multiplier) := by
  have product := clip r h (amount * multiplier)
  have total := clip r h (old + r (amount * multiplier))
  unfold guarded
  split <;> split <;> first | rfl | congr 1 <;> omega | omega

#print axioms safeUpdate

end Periodicity.Formula
