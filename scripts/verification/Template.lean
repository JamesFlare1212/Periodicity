import Std

namespace Periodicity.Template

abbrev Page := List (String × String)

def full : Page → List String
  | [] => []
  | (s,t) :: xs => s :: t :: full xs

def frame : List String → List String
  | _ :: b :: rest => b :: frame rest
  | _ => []

def unpack : List String → List String → Option (List String)
  | [], [] => some []
  | s :: values, t :: blocks => (unpack values blocks).map (fun tail => s :: t :: tail)
  | _, _ => none

theorem extract (page : Page) :
    frame (full page) = page.map Prod.snd := by
  induction page with
  | nil => rfl
  | cons pair rest ih =>
    cases pair
    simp [full, frame, ih]

theorem reassemble (page : Page) :
    unpack (page.map Prod.fst) (page.map Prod.snd) = some (full page) := by
  induction page with
  | nil => rfl
  | cons pair rest ih =>
    cases pair
    simp [full, unpack, ih]

theorem crossPage (seed target : Page) (same : seed.map Prod.snd = target.map Prod.snd) :
    (unpack (target.map Prod.fst) (frame (full seed))).map String.join =
      some (String.join (full target)) := by
  rw [extract, same, reassemble]
  rfl

abbrev Cache := Option (List String)

def read (cache : Cache) (page : Page) : Option String × Cache :=
  match cache with
  | none => (some (String.join (full page)), some (frame (full page)))
  | some chunks => ((unpack (page.map Prod.fst) chunks).map String.join, cache)

def render (cache : Cache) : List Page → List (Option String)
  | [] => []
  | page :: rest =>
    let pair := read cache page
    pair.1 :: render pair.2 rest

theorem session (chunks : List String) (pages : List Page) (cache : Cache)
    (aligned : ∀ page ∈ pages, page.map Prod.snd = chunks)
    (valid : cache = none ∨ cache = some chunks) :
    render cache pages = pages.map (fun page => some (String.join (full page))) := by
  induction pages generalizing cache with
  | nil => rfl
  | cons page rest ih =>
    have head := aligned page (by simp)
    have tail := ih (some chunks) (fun p hp => aligned p (by simp [hp])) (Or.inr rfl)
    rcases valid with h | h <;> subst cache
    · simp only [render, read, extract, head, tail, List.map_cons]
    · have eq : unpack (page.map Prod.fst) chunks = some (full page) := by
        rw [← head, reassemble]
      simp [render, read, eq, tail]

#print axioms crossPage
#print axioms session

end Periodicity.Template
