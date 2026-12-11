# ADR-0001: The user-engagement horizon is 91 days
Status: accepted on the E-P side (2026-12-11, evidence from run 1.3a) · JOINT: confirmation by E-A pending · Date: 2026-12-10 · Owner: Pranjal (E-P) · E-A review needed: yes (Aditya)
Context: CONTRACT.md §2.1, the E-P spec §2 and the E-A spec §3 say "next two years" (finding F1); the pinned task manifest says `timedelta: 91 days`.
Options tested: A) 91 days, as in the manifest. B) 2 years, as in our documents. Tested directly in run 1.3a by running the manifest SQL with each window against the shipped labels.
Evidence: (1) the manifest SQL, run verbatim at 91 days on the staged data, reproduces all 1,446,688 shipped train and val rows and labels with 0 differences (LBL-02). (2) The same SQL at 730 days on 4 seeds whose window fits the data differs on 11,396 of 125,182 rows (9.1%); regenerated positives exceed shipped ones by exactly that number, so every difference is a 0→1 flip (LBL-04). (3) Also: STATS `timedelta` 91 days; the paper's "next 3 months"; commit `ebdd557` "Fix rel-stack task descriptions to match 91-day window"; the val→test gap of 92 days; seed spacing of exactly 91 days (run 1.2a).
Decision: both routes use 91 days.
Why: only the window that generated the shipped labels can be evaluated, and run 1.3a proves that window by reproducing every label.
Consequences: CONTRACT.md §2.1, the E-P spec §2 and the E-A spec §3 get a versioned correction (contract v1.1); feature windows and EDA use 91 days. The "2 years" text still in `rel-stack/README.md` and the STATS description is stale.
Rejected: 2 years: it contradicts the label-generating parameter and the split geometry, and it fails the reproduction control.
Revisit when: the pinned commit changes, or a run fails to reproduce the labels at 91 days.
