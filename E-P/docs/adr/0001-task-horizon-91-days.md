# ADR-0001: The user-engagement horizon is 91 days
Status: proposed · JOINT · Date: 2026-12-10 · Owner: Pranjal (E-P) · E-A review needed: yes (Aditya)
Context: CONTRACT.md §2.1, the E-P spec §2 and the E-A spec §3 say "next two years" (finding F1); the pinned task manifest says `timedelta: 91 days`.
Options tested: A) 91 days, as in the manifest. B) 2 years, as in our documents.
Evidence: manifest `timedelta: 91 days` (bytes verified, SRC-03, run 1.1b); STATS `timedelta` 91 days; RelBench paper task list "next 3 months"; commit `ebdd557` (2026-10-05) "Fix rel-stack task descriptions to match 91-day window"; task split sizes identical to the paper's (1,360,850 / 85,838 / 88,137); val→test gap 92 days.
Decision: both routes use 91 days; step 1.4 confirms by reproducing the train/val labels.
Why: only the window that generated the shipped labels can be evaluated. "2 years" is stale description text, still present in `rel-stack/README.md` and the STATS description.
Consequences: CONTRACT.md §2.1, the E-P spec §2 and the E-A spec §3 get a versioned correction (contract v1.1); feature windows and EDA use 91 days.
Rejected: 2 years, because it contradicts the label-generating parameter and the split geometry.
Revisit when: step 1.4 cannot reproduce the labels with 91 days.
