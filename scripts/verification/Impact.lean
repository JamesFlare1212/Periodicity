import Std

namespace Periodicity.Impact

structure Cost where
  fixed : Nat
  variableCost : Nat
  newCost : Nat

def total (w : Cost) := w.fixed + w.variableCost

def substitute (w : Cost) := w.fixed + w.newCost

theorem lower (work : List Cost) :
    (work.map Cost.fixed).sum ≤ (work.map substitute).sum := by
  induction work with
  | nil => simp
  | cons w work ih =>
    simp only [List.map_cons, List.sum_cons, substitute] at *
    omega

theorem cap (work : List Cost) :
    (work.map total).sum ≤ (work.map substitute).sum +
      (work.map Cost.variableCost).sum := by
  induction work with
  | nil => simp
  | cons w work ih =>
    simp only [List.map_cons, List.sum_cons, total, substitute] at *
    omega

theorem fractionBound (work : List Cost)
    (budget : 1000 * (work.map Cost.variableCost).sum < 75 * (work.map total).sum) :
    925 * (work.map total).sum < 1000 * (work.map substitute).sum := by
  have bound := cap work
  omega

theorem desktop (work : List Cost)
    (all : (work.map total).sum = 9582822)
    (scripts : (work.map Cost.variableCost).sum = 709786) :
    925 * (work.map total).sum < 1000 * (work.map substitute).sum := by
  apply fractionBound
  rw [all, scripts]
  decide

theorem mobile (work : List Cost)
    (all : (work.map total).sum = 10023871)
    (scripts : (work.map Cost.variableCost).sum = 739998) :
    925 * (work.map total).sum < 1000 * (work.map substitute).sum := by
  apply fractionBound
  rw [all, scripts]
  decide

#print axioms cap
#print axioms desktop
#print axioms mobile

end Periodicity.Impact
