/* E-P Engineering Console: the single data file behind docs/pipeline.html.
   Maintain this file, not the HTML. Every number must come from a run (see WORKFLOW.md) or a cited source.
   Status values: done · now · next · todo · open · block                                      */
(function () {
  var P1 = '../phases/phase_1_source_and_task_lock/';
  var S11 = P1 + 'layer_1_contract_and_source_lock/step_1_1_source_lock_and_inventory/';
  var S12 = P1 + 'layer_2_staging_and_first_profile/step_1_2_task_facts/';
  var S13 = P1 + 'layer_2_staging_and_first_profile/step_1_3_stage_and_integrity/';
  var L2 = P1 + 'layer_2_staging_and_first_profile/';
  var L3 = '../phases/phase_2_integrity_and_quality/layer_3_schema_and_quality/';
  var S21 = L3 + 'step_2_1_quality_profile/';
  var P3 = '../phases/phase_3_analytics_and_features/';
  var S31 = P3 + 'layer_5_time_safe_features/step_3_1_features_v1/';
  var S32 = P3 + 'layer_4_eda_and_analytics/step_3_2_activity_eda/';
  var P4 = '../phases/phase_4_models_and_errors/';
  var S41 = P4 + 'layer_6_model_ladder/step_4_1_model_ladder/';
  var S42 = P4 + 'layer_7_error_analysis/step_4_2_error_analysis/';

  window.EP_DATA = {
    meta: {
      title: "E-P Engineering Console",
      project: "ZFRDL · conventional SQL + tabular-ML route",
      db: "RelBench v1 · rel-stack (Cross Validated)",
      task: "user-engagement · 91-day horizon",
      commit: "21d7284d",
      owner: "Pranjal (E-P)",
      updated: "2026-12-12",
      now: "Phase 1 passes on the E-P side · code for layers 3 to 7 written and checked on synthetic fixtures (nothing has run on real data yet) · next: run notebooks 2.1, 3.1, 3.2, 4.1, 4.2 on Colab or Kaggle"
    },

    brief: {
      problem: [
        "Given a user and a date, predict whether that user makes any post, comment or vote in the next 91 days.",
        "The data is a real relational database (Cross Validated: 7 tables, 5.4 M rows). The same task is solved two ways and compared on identical rows: **E-A** (Aditya) with a graph neural network reading the database as linked rows, and **E-P** (this work) with SQL that flattens the tables into a feature table for a tabular model."
      ],
      idea: [
        "The project claims the graph route captures signal the flat route loses, and saves human effort. Published: GNN **90.59** against raw-table LightGBM **63.39** AUROC, a 27-point gap.",
        "That baseline saw only the `users` table, which holds **no behaviour at all**. Nobody has measured what careful SQL recovers on this snapshot.",
        "**Impact:** an honest, measured answer to when a graph model is worth it over good SQL and tabular ML, and what each costs to build, extend and refresh.",
        "E-P wins by being the strongest **honest, leak-free** conventional route, not by the top score. A weak or leaky E-P would make the comparison a straw man.",
        "For Pranjal it is a portfolio of real data and ML engineering: staging, data contracts, point-in-time SQL, evaluation statistics, cost benchmarks."
      ]
    },

    progress: {
      percent: 30,
      note: "About 30%: layers 1 and 2 are run and valid. Code for layers 3 to 7 exists and passes synthetic fixtures, but a layer counts as done only after a valid run on real data. Layer 8 (benchmarks, effort, EP-REF audit) is not written.",
      stages: [["1 Frame", "done"], ["2 Lock", "done"], ["3 Stage and validate", "now"], ["4 Analytics", ""], ["5 Features", ""], ["6 Models", ""], ["7 Evaluate", ""], ["8 Operate", ""]]
    },

    headlineNumbers: [
      { k: "Source rows", v: "5,399,818" }, { k: "Staged rows (cutoff 2021-01-01)", v: "4,247,264" },
      { k: "Labels reproduced", v: "1,446,688 · 0 differences" }, { k: "Run 1.3a", v: "199/199 HARD · 2 min 54 s" },
      { k: "Positives train / val", v: "5.00% / 2.81%" }, { k: "Raw → GNN (gap to study)", v: "63.39 → 90.59" }, { k: "One feature: days since last event (probe, 1 train seed)", v: "AUROC 0.8673" }
    ],

    env: [
      "**Laptop:** author and review only. Nothing heavy runs here.",
      "**Colab:** the compute environment (2 CPUs, 12.7 GB RAM, 107.6 GB disk). **Kaggle** is the fallback for extra compute: the new notebooks detect the platform, take the store from an attached dataset `zfrdl-ep` and the HF token from Kaggle Secrets.",
      "**Drive:** `zfrdl-ep/staging/v1/` (34 MB, immutable, md5 recorded in git); feature tables and models go here later.",
      "**GitHub:** public, inside Aditya's repo `Pranjal-Workspace-Big-Data-`, folder `E-P/`. **Hugging Face:** read-only source at the pinned commit."
    ],

    open: [
      { t: "Run the five new notebooks in order 2.1 → 3.1 → 3.2 → 4.1 → 4.2 (Colab, or Kaggle if Colab is short of compute) and bring back each run zip plus the printed CLAIM mismatches", who: "Pranjal" },
      { t: "Give the E-A handoff brief and contract addendum v1.1 (Docs/E-A) to Aditya or any agent that works for E-A; ask for his GNN val AUROC and his answers to addendum section 4", who: "Pranjal" },
      { t: "Approve PR-002 (step 1.2) and PR-003 (step 1.3, which also closes 1.4)", who: "Pranjal" },
      { t: "Approve ADR-0002 (pins), ADR-0003 (time) and ADR-0004 (staged snapshot); approve WORKFLOW.md v1", who: "Pranjal" },
      { t: "Send Aditya the shared facts in GATE_G0.md: data runs to 2023 (apply the cutoff), 91 days is proven, Community account in the population, #402 rule", who: "Pranjal" },
      { t: "ADR-0001: confirm 91 days and fix the contract wording (v1.1)", who: "Aditya" },
      { t: "JOINT-1 Community account · JOINT-2 attribute-existence rule", who: "Aditya + Pranjal" },
      { t: "Keep the delegated working mode for layer 3, or return to piece-by-piece (asked at gate G0)", who: "Pranjal" }
    ],

    log: [
      { when: "2026-12-12", title: "Probe results read · layers 3 to 7 written as five notebooks · E-A handoff written", items: [
        "**Probes (your Colab, ad hoc, not a run yet):** Q7 is the headline. One feature, days since the user's last own event, gives AUROC **0.8673** on one train seed (2020-07-02). Against the published 63.39 → 90.59 that is about 86% of the gap from a single number, so the question for E-P becomes what the GNN adds beyond recency (residual about 4 points).",
        "**Two predictions refuted:** posts dated before their owner's account are not a one-off migration (2,271 staged posts, present every year 2009 to 2020), and the NULL-owner share of posts falls over time (61% in 2009 to about 1% from 2012). Badge duplicates are 5.45%, below the 10% I predicted.",
        "**Written, parsed, not run on real data:** `sql/features/events.sql` (every event gets `known_at`), `ep.features` (61 features in 6 families), `ep.models` (metrics, bootstrap, ladder, shared prediction schema), `ep.quality`, and notebooks 2.1, 3.1, 3.2, 4.1, 4.2.",
        "**Checked on the laptop with synthetic data only (R18 respected: no dataset, no training):** the 14 instrument fixtures pass on DuckDB 1.3.2; the truncation test (time safety) gives 0 differences and, with a leak injected on purpose, 320, so it can fail; every quality query binds and runs; the model helpers pass unit checks.",
        "**Hardened before handover:** wide feature files are digested row by row (one 1.5 GB string would not fit), probe-derived expectations are CLAIM not HARD, a truncation seed with no rows now raises, and the notebooks run on Colab or Kaggle.",
        "**E-A:** `Docs/E-A/E-A_Handoff_Brief.md` and `E-A_Contract_Addendum_v1.1.md` are self-contained, so any agent can work for E-A. No E-A code was written."
      ] },
      { when: "2026-12-11", title: "Run 1.3a filed and studied · Phase 1 passes on the E-P side", items: [
        "**Run valid:** 249 checks, 199 HARD pass, 48 of 50 CLAIM, 2 min 54 s on a free Colab. All 16 output files equal the SHA-256 in the run's own manifest. Filed under `step_1_3_stage_and_integrity/runs/run_1_3a/`.",
        "**The label is understood exactly:** the manifest SQL at 91 days reproduces all 1,446,688 train and val rows with 0 differences. The same SQL at 730 days differs on 9.1% of rows, all 0 to 1. The test population is rebuilt from keys alone, exactly.",
        "**Structure:** ids are creation ranks in all 7 tables; no orphan foreign keys in the source; a full scan reproduces every footer null count; the cutoff leaves 96 dangling references; vote times are dates only; only bounty-start votes carry a voter.",
        "**Two of my expectations were wrong and are now findings:** voter types (only type 8 exists with a voter, no type 5) and the Community system account, which is `Id 0` and sits in the task population (42 rows, 39 of 40 train rows positive).",
        "**Events precede accounts:** 2,730 posts are dated before their owner's account, up to 10.7 years. This is the mechanism behind relbench#402. The origin of that content is still a hypothesis.",
        "**Written:** `docs/constraints.md` (every constraint known, with evidence and rule), PR-003, `GATE_G0.md`, ADR-0002…0004, the layer 3 study and a draft of `quality_rules.yaml`. All 28 register rows have a verdict. `expectations.yaml` now anchors staging v1 by md5.",
        "**Housekeeping:** one source for status (`data.js`, rendered by this page and by the console); `companion_log.md` frozen; `colab_bootstrap.md` removed (the bootstrap lives in the notebook)."
      ] },
      { when: "2026-12-11", title: "Piece 2 verified (56/56) · one prediction refuted · rest of layer 2 written", items: [
        "The staged snapshot equals the source projection (accounting identity, column types, row digest). 4,247,264 rows, equal to the row count the RelBench paper reports. 34.3 MB.",
        "**My prediction was wrong (F24):** I expected 2–4% of rows after the cutoff, the real figure is 19.7–25.6%. The data runs into 2023.",
        "Pranjal delegated authority for whole layers (POLICIES.md, Current mode). Results-protecting rules stay binding."
      ] },
      { when: "2026-12-11", title: "Step 1.3 piece 1 and the foundation", items: [
        "11 files landed and hashed on Colab: 1,047,713,200 bytes, all pass. Download 15 s, hashing 6 s, so raw data is re-landed every session and never stored.",
        "GitHub: E-P is public inside Aditya's repo, isolated under `E-P/`. Drive folders `zfrdl-ep/{staging, features, models}` created. Token only in Colab Secrets. A token pasted in chat was treated as compromised and must be rotated."
      ] },
      { when: "2026-12-11", title: "Partnership reset · governance in place", items: [
        "Added `RULES.md`, `POLICIES.md`, a steering file so the rules load every session, and a tracker. Environment settled: Colab runs, Drive stores, the laptop authors, Kaggle is the tuning fallback.",
        "Step 1.2 was reviewed and 36 files were re-filed under `phases/` with identical hashes (`docs/migration_2026-12-11.md`)."
      ] },
      { when: "2026-12-11 · step 1.2", title: "Run 1.2a valid · task facts", items: [
        "23/23 HARD. 46 train seeds exactly 91 days apart, population cumulative, positives equal the paper (68,020 and 2,411). Prevalence falls from 34.4% to 3.0% because the population grows while yearly positives stay flat.",
        "One CLAIM mismatch (CLM-17) was my wrong definition: the published 97.39% overlap counts train and val users. Six output-format defects were logged and fixed by a written output contract."
      ] },
      { when: "2026-12-10 · step 1.1", title: "Source locked · positioning accepted", items: [
        "The data is byte-for-byte the pinned commit (run 1.1b, 44/44 HARD). A CRLF hashing bug and a relabelled check in run 1.1a were caught and kept as evidence.",
        "The data overturned the docs: the horizon is 91 days, not 2 years; `test.parquet` contains labels; no behavioural columns exist. Framing accepted: headline metric **gap closed**, objectives O1 to O4."
      ] }
    ],

    positioning: "users has no behavioural columns, so every signal about returning in 91 days lives in the event tables and their timing. That is why this task shows RelBench's largest gap (raw LightGBM 63.39 vs GNN 90.59 test AUROC). E-P measures how much of that gap disciplined, time-safe SQL recovers, which signals do it, what it costs, and keeps the comparison leakage-safe.",

    headline: {
      name: "Gap closed",
      formula: "(AUROC EP-OWN − AUROC EP-RAW) ÷ (AUROC GNN − AUROC EP-RAW)",
      note: "GNN = E-A's measured result on the same examples. The published 90.59 is context, not the denominator."
    },

    objectives: [
      { id: "O1", title: "Conventional frontier", q: "How far do EP-RAW → EP-REF → EP-OWN get on the pinned snapshot?", evidence: "Aligned predictions · ≥ 3 seeds · frozen test · gap-closed ratio", layers: "6–7", status: "todo" },
      { id: "O2", title: "Mechanism", q: "Which relational signals close the gap?", evidence: "Ablation ladder: user-only → recency → frequency → cadence → 2-hop → neighbours", layers: "4–7", status: "todo" },
      { id: "O3", title: "Full cost", q: "What does it cost to build, extend and refresh?", evidence: "Effort on the paper's 5 steps · user-badge as task 2 · cold/warm · snapshot refresh", layers: "all", status: "now" },
      { id: "O4", title: "Leakage & provenance", q: "Is every number trustworthy?", evidence: "Pinned bytes · reproduced labels · strict < audits · test-label guard", layers: "1–5", status: "now" }
    ],

    established: [
      { claim: "GNN ≫ raw-table LightGBM on this task", value: "test 90.59 ± 0.09 vs 63.39 ± 0.26", use: "EP-RAW is a calibration anchor (~63–65)", cls: "published" },
      { claim: "RDL matches or beats an expert on 11 of 15 node tasks", value: "per-task values only in a figure", use: "Our EP-REF / EP-OWN numbers are new evidence", cls: "published" },
      { claim: "Marginal effort 12.3 h → ~0.5 h; 878 → 56 lines", value: "excludes reusable code on both sides", use: "We log platform vs marginal effort", cls: "published" },
      { claim: "Class balance", value: "train 5.0% · val 2.81% positive", use: "AUPRC mandatory; accuracy banned (our run 1.2a reproduces both)", cls: "published" },
      { claim: "Upstream removed every current-state column as leakage", value: "Score, Reputation, ViewCount, AcceptedAnswerId…", use: "Explains why EP-RAW is weak by construction", cls: "upstream" },
      { claim: "Graph gains depend on structure", value: "adaptive sampling −8.3% on post-post-related", use: "We test mechanism, not 'graphs win'", cls: "vendor" }
    ],

    lanes: {
      ep: ["Lock & stage", "Profile & quality", "EDA for the ablation", "Time-safe SQL features", "Model ladder", "Cost & effort"],
      shared: ["Pinned snapshot 21d7284d", "Task rows (user, seed)", "91-day labels", "Official splits", "roc_auc evaluator", "Strict < cutoff"],
      ea: ["Schema registry", "Integrity", "Nodes & edges", "Temporal view", "Sampling + GraphSAGE", "Audit packet"]
    },

    layers: [
      { n: 1, name: "Contract & source lock", status: "done", note: "1.1 done · PR-001 approved" },
      { n: 2, name: "Staging & first profile", status: "now", note: "1.2 and 1.3 run and valid · PR-002 and PR-003 await approval · gate G0 proposed" },
      { n: 3, name: "Schema & quality", status: "next", note: "notebook 2.1 written · run it · gate G1" },
      { n: 4, name: "EDA & analytics", status: "next", note: "notebook 3.2 written, runs after 3.1" },
      { n: 5, name: "Time-safe SQL features", status: "next", note: "notebook 3.1 written · 61 features · gate G2" },
      { n: 6, name: "Model ladder", status: "next", note: "notebook 4.1 written · EP-RAW to EP-OWN + 3 controls (EP-REF pending the upstream SQL audit)" },
      { n: 7, name: "Error analysis", status: "next", note: "notebook 4.2 written · gate G3" },
      { n: 8, name: "Benchmarks & effort", status: "todo", note: "gate G4" }
    ],

    steps: [
      { id: "1.1", layer: 1, title: "Source lock + inventory", status: "done",
        q: "Are the remote files exactly our pinned commit, and what exactly is in the database?",
        why: ["If the bytes differ, every later number describes another dataset, so hashes run first as HARD checks.", "Row counts, columns and types are the base facts everything reconciles to.", "Our documents disagreed; the data settled it."],
        reads: ["HF file listing at the commit (sizes + LFS SHA-256)", "2 manifests + 2 STATS tables, hashed", "Parquet footers of 7 tables + 3 task files (a few MB)"],
        never: ["Row values", "Test labels", "Anything on the laptop"],
        checks: ["44 HARD pass: SRC-01..04, SCH-00..03, TSK-01", "23 CLAIM: 16 pass, 7 mismatch (HYPOTHESIS.MD)"],
        outputs: ["checks · inventories · STATS rows · _SUCCESS.json", "Facts byte-identical across runs 1.1a and 1.1b"],
        feeds: ["ERD + data dictionary v0", "ADR-0001 horizon", "D4 staging evidence"],
        links: [{ t: "PR-001", h: S11 + "PR-001_step-1.1_source-lock-and-inventory.md" }, { t: "Run log", h: S11 + "runs/RUN_LOG.md" }, { t: "Run 1.1b", h: S11 + "runs/run_1_1b/_SUCCESS.json" }, { t: "Figures", h: S11 + "figures/README.md" }, { t: "Notebook", h: S11 + "step_1_1_source_lock_and_inventory.ipynb" }] },
      { id: "1.2", layer: 2, title: "Task file facts", status: "now",
        q: "What is one task row, and what does the population look like over time?",
        why: ["(OwnerUserId, timestamp) is the grain of every feature table and the alignment key with E-A.", "Seed spacing, population growth and the prevalence drift decide validation, metrics and calibration."],
        reads: ["train + val: all 3 columns, downloaded and hash-checked (≈ 4 MB)", "test: OwnerUserId + timestamp only (remote projection)", "users: Id + CreationDate (remote projection)"],
        never: ["test contribution: D3-01 proves it was not loaded"],
        checks: ["23 HARD pass: key unique · no nulls · no orphans · labels 0/1 · split dates", "10 CLAIM: 9 pass · CLM-17 mismatch = our wrong definition (STATS counts train ∪ val)"],
        outputs: ["46 train seeds 91 d apart · population cumulative · prevalence 34.4% → 3.0% (denominator effect)", "Positives = paper (68,020 · 2,411) · #402 rows 1,613 / 13 / 0", "6 output-format defects logged (OD-1…OD-6), fixed by the output contract"],
        feeds: ["Feature grain (layer 5)", "Validation, metric and calibration policy (layer 6)", "Label reproduction (step 1.3)"],
        links: [{ t: "PR-002 (waiting for you)", h: S12 + "PR-002_step-1.2_task-facts.md" }, { t: "Run log", h: S12 + "runs/RUN_LOG.md" }, { t: "Run 1.2a", h: S12 + "runs/run_1_2a/_SUCCESS.json" }, { t: "Notebook", h: S12 + "step_1_2_task_facts.ipynb" }] },
      { id: "1.3", layer: 2, title: "Land, stage, publish, integrity, label reproduction", status: "now",
        q: "Is the data exactly the pinned data, is its structure sound, and do we understand the label exactly?",
        why: ["Every later layer reads the staged snapshot and re-asserts the facts this run writes down.", "A wrong key, join or time assumption here would silently corrupt every feature and score after it.", "The label can only be trusted once the contract SQL reproduces it."],
        reads: ["All 7 tables, train, val and 2 manifests, downloaded and hash-verified (1.05 GB, 21–31 s)", "test: its two key columns, read remotely"],
        never: ["Test labels", "Rows after 2021-01-01 once staging has cut them"],
        checks: ["249 checks: 199 HARD pass, 48 of 50 CLAIM (two wrong expectations of ours, now findings)", "Instruments calibrated on planted defects first (TST-01…11)", "Staging = source projection (accounting identity, types, md5 per table) · Drive copy re-verified"],
        outputs: ["Staged snapshot v1 on Drive (34 MB, md5-anchored in git)", "Keys, time, foreign keys, fan-out, codes, label reproduction, test population (typed CSVs with a definition per column)", "Cost: 2 min 54 s, peak 859 MB"],
        feeds: ["Gate G0", "Layer 3 rules (constraints register)", "Facts for E-A"],
        links: [{ t: "PR-003 (waiting for you)", h: S13 + "PR-003_step-1.3_stage-integrity-labels.md" }, { t: "Run log", h: S13 + "runs/RUN_LOG.md" }, { t: "Run 1.3a", h: S13 + "runs/run_1_3a/_SUCCESS.json" }, { t: "Notebook", h: S13 + "step_1_3_stage_and_integrity.ipynb" }, { t: "Layer 2 study", h: L2 + "LAYER_STUDY.md" }, { t: "Constraints", h: "constraints.md" }] },
      { id: "1.4", layer: 2, title: "Reproduce train/val labels (answered inside run 1.3a)", status: "done",
        q: "Does the manifest SQL with 91 days reproduce the shipped labels?",
        why: ["Confirms ADR-0001 with data and proves we understand the label exactly."],
        reads: ["Staged tables only"], never: ["Test labels"],
        checks: ["LBL-02: 0 differences on 1,446,688 rows", "LBL-04: the 730-day control differs on 9.1% of rows, all 0 to 1", "LBL-05: test population equals the 88,137 staged keys"],
        outputs: ["label_reproduction.csv · test_population.csv"],
        feeds: ["ADR-0001 accepted on the E-P side"],
        links: [{ t: "ADR-0001", h: "adr/0001-task-horizon-91-days.md" }] },
      { id: "G0", layer: 2, title: "Phase 1 gate review", status: "next",
        q: "Is the dataset and task lock complete?",
        why: ["The seven exit items in the phase contract, checked together. All are met on the E-P side."],
        reads: [], never: [], checks: ["Every register row has a verdict (V01–V28)", "ADR-0001 awaits Aditya; ADR-0002…0004 await Pranjal"], outputs: ["GATE_G0.md closes Phase 1"], feeds: ["Layer 3"], links: [{ t: "GATE_G0.md", h: P1 + "GATE_G0.md" }, { t: "Phase 1 contract", h: P1 + "PHASE_CONTRACT.md" }] },
      { id: "L3", layer: 3, title: "Step 2.1 · Quality profile: constraints become measured rules", status: "next",
        q: "Which anomalies are real, how big, and what rule does each one get?",
        why: ["Each constraint from layers 1 and 2 gets a number from the staged data and a rule (quality_rules.yaml). The data itself is never edited.", "Facts first seen in your probes are re-derived here as EXP-q checks, so they become run evidence instead of chat.", "Population, label and time rules are JOINT with E-A; representation rules stay route-local."],
        reads: ["Staged snapshot v1 from the store", "Remote, projected to the needed columns and cut at the cutoff: AccountId NULLs, display-name fallbacks, Title and Tags by post type"], never: ["DROP DUPLICATES to hide a join bug", "Test labels"],
        checks: ["EXP-q1b (2,271 staged pre-account posts) is HARD; the probe numbers (q1, q2, q4, q5, q6) are CLAIM", "Q-POP: the gap of 27 between event users and test keys equals the 27 orphan post owners (predicted)", "PRF-01: 33 columns profiled"],
        outputs: ["pre_account_events · community_posts · heavy_users · natural_duplicates · null_owner_by_year · population_check · column_profile · three source audits"], feeds: ["Gate G1", "Feature SQL known_at rule", "quality_rules.yaml status updates"],
        links: [{ t: "Notebook 2.1", h: S21 + "step_2_1_quality_profile.ipynb" }, { t: "Layer 3 study", h: L3 + "LAYER_STUDY.md" }, { t: "Rules (draft)", h: "../configs/quality_rules.yaml" }, { t: "Constraints", h: "constraints.md" }] },
      { id: "L4", layer: 4, title: "Step 3.2 · Activity EDA built for the ablation", status: "next",
        q: "What does activity look like, with the right denominators, and which signals deserve a feature family?",
        why: ["Charts exist to choose and justify feature families, not to decorate.", "Reads the features table of step 3.1, so it runs after it."], reads: ["features v1 from the store", "staged snapshot v1"], never: ["Charts without a denominator", "Test labels"],
        checks: ["Unit, window, denominator and censoring stated on every chart"], outputs: ["univariate signal per feature · retention and recency curves · figures drawn by the notebook"], feeds: ["Reading of the ladder in 4.1", "Feature ideas for v2"],
        links: [{ t: "Notebook 3.2", h: S32 + "step_3_2_activity_eda.ipynb" }] },
      { id: "L5", layer: 5, title: "Step 3.1 · Point-in-time features v1 (61 features, 6 families)", status: "next",
        q: "One row per (user, seed), built only from what was knowable before the seed, and proven so.",
        why: ["Every event carries known_at, the latest time of the rows it depends on. A post is known only once its author's account exists (2,271 staged posts are dated before it), so the account-after-seed flag cannot leak into a feature.", "Families are the rungs of the ablation ladder: user row, recency, shape, feedback, neighbours, context.", "Counts are 0 when nothing happened, days since is NULL when never. Zero and never are different facts."],
        reads: ["Staged snapshot v1 only"], never: ["Labels inside features", "Anything dated at or after the seed", "meta flags as features"],
        checks: ["FEAT-04 truncation: tables cut at the seed give identical features, at 4 seeds (proven able to fail: a deliberate leak gave 320 differences)", "FEAT-01 keys equal the shipped task keys · FEAT-05 recency reproduces the probe 0.8673 within 0.01"],
        outputs: ["features_train/val/test + features_meta on the store (md5 manifest) · feature register · profile"], feeds: ["Gate G2", "Step 4.1"],
        links: [{ t: "Notebook 3.1", h: S31 + "step_3_1_features_v1.ipynb" }, { t: "Event SQL", h: "../sql/features/events.sql" }] },
      { id: "L6", layer: 6, title: "Step 4.1 · Model ladder on the validation seed", status: "next",
        q: "How much of the gap does SQL recover, rung by rung?",
        why: ["Rungs are cumulative: EP-RAW, + recency, + shape, + feedback, + neighbours, EP-OWN. Controls: Dummy, recency-only (one scalar, no model), Logistic.", "Because one feature already gives about 86% of the published gap, the honest headline is also reported beyond recency.", "Early stopping on an inner temporal hold-out, then a refit. Validation is evaluated once. Test is only scored."],
        reads: ["features v1 from the store"], never: ["Test labels", "Tuning on validation more than the protocol allows"],
        checks: ["SAN-01: shuffled labels score 0.50 ± 0.02", "MOD-01..03: two AUROC implementations agree", "LAD-01..04 are CLAIMs written before the run", "PRD-01..03: shared prediction schema, no test labels"],
        outputs: ["ladder_metrics · paired_differences · gap_closed_provisional · calibration · importance · predictions on the store"], feeds: ["Step 4.2", "Gap-closed ratio (provisional until E-A supplies its GNN)"],
        links: [{ t: "Notebook 4.1", h: S41 + "step_4_1_model_ladder.ipynb" }] },
      { id: "L7", layer: 7, title: "Step 4.2 · Error analysis", status: "next",
        q: "Where does the model fail, and for whom?",
        why: ["Slices: tenure, activity, Community account, the 1,613 #402 rows, heavy users. Group sizes are shown on every slice."], reads: ["predictions and features from the store"], never: ["Causal language for importances"],
        checks: ["Group sizes shown · slices defined before looking"], outputs: ["error tables and figures"], feeds: ["Gate G3"],
        links: [{ t: "Notebook 4.2", h: S42 + "step_4_2_error_analysis.ipynb" }] },
      { id: "L8", layer: 8, title: "Benchmarks & effort", status: "todo",
        q: "What does the conventional route cost, end to end?", why: ["Stage timings, cold vs warm, EXPLAIN ANALYZE, peak RAM, effort log, user-badge reuse, snapshot refresh."], reads: [], never: ["Vendor numbers as our evidence"], checks: ["Growth curves measured, not extrapolated"], outputs: ["Benchmark report"], feeds: ["Gate G4"], links: [] }
    ],

    decisions: [
      { id: "D1", text: "Pin commit 21d7284d", status: "done", note: "Verified by runs 1.1b and 1.3a (bytes hashed by us)" },
      { id: "D2", text: "Horizon = 91 days", status: "open", note: "ADR-0001 accepted on the E-P side: exact reproduction + failing 730-day control. Aditya to confirm; contract wording v1.1" },
      { id: "D3", text: "Never read test labels", status: "done", note: "HARD checks D3-01, D3-02: the staged test file has two columns" },
      { id: "D4", text: "How Colab reads the data", status: "done", note: "Land raw each session (21–31 s), stage once to Drive, read the staged copy (ADR-0004). Remote column reads rejected" },
      { id: "D5", text: "Where code and evidence live", status: "done", note: "Public GitHub (Aditya's repo, folder E-P/); evidence zips into runs/; staging on Drive" },
      { id: "OBJ", text: "Objectives & positioning v1", status: "done", note: "Accepted 2026-12-10" },
      { id: "MODE", text: "Delegated authority for whole layers", status: "done", note: "Granted 2026-12-11; results-protecting rules stay. Asked again at each gate" },
      { id: "ADR-0001", text: "Task horizon 91 days (JOINT)", status: "open", note: "Accepted on the E-P side; Aditya to confirm" },
      { id: "ADR-0002", text: "Pin duckdb 1.3.2 + huggingface_hub 1.33.0", status: "open", note: "In use since run 1.2a, asserted by ENV-01/02" },
      { id: "ADR-0003", text: "Times are naive, read as UTC, never converted (JOINT)", status: "open", note: "Proposed 2026-12-11" },
      { id: "ADR-0004", text: "Staged snapshot: cutoff applied, immutable, md5-anchored", status: "open", note: "Proposed 2026-12-11" },
      { id: "WF", text: "WORKFLOW.md v1: phase, layer, step pattern and output contract", status: "open", note: "In use; awaiting approval" },
      { id: "JOINT-1", text: "Community account in the task population: keep and flag", status: "open", note: "42 rows; metrics reported with and without" },
      { id: "JOINT-2", text: "An entity attribute is usable at t only if the entity existed at t", status: "open", note: "For the 1,626 rows from accounts created after their seed" }
    ],

    findings: [
      { id: "F1", text: "The horizon is 91 days; '2 years' in our docs and the upstream README is stale", status: "open", tag: "ADR-0001 · contract v1.1" },
      { id: "F2", text: "HYPOTHESIS.MD is wrong on all 7 row counts", status: "done", tag: "1.1" },
      { id: "F3", text: "relbench#402: the population SQL does not check the account creation date. Size F19, cause F34", status: "done", tag: "1.3" },
      { id: "F4", text: "No Score, ViewCount, Reputation or AcceptedAnswerId in this snapshot (cause F23)", status: "done", tag: "1.1" },
      { id: "F5", text: "votes.UserId is 99.6% null: engagement is posts + comments (mechanism F32)", status: "done", tag: "1.3" },
      { id: "F6", text: "test.parquet physically contains the labels", status: "done", tag: "guard" },
      { id: "F7", text: "All timestamps are naive (no timezone)", status: "done", tag: "ADR-0003" },
      { id: "F8", text: "A NULL foreign key means 'parent absent' (0 orphans in the source: F30)", status: "done", tag: "1.3" },
      { id: "F9", text: "Vote times are dates only (every vote at midnight)", status: "done", tag: "1.3 · F32" },
      { id: "F10", text: "Text is 92.4% of bytes; the structural snapshot is 34 MB", status: "done", tag: "ADR-0004" },
      { id: "F11", text: "No behavioural numeric columns: EP-RAW is capped by construction", status: "done", tag: "O1" },
      { id: "F12", text: "About 74% of all accounts never enter the task population (88,137 of 333,784 at the test seed)", status: "done", tag: "1.3" },
      { id: "F13", text: "Site is Cross Validated (paper: 'stats-exchange')", status: "done", tag: "paper" },
      { id: "F14", text: "Upstream dropped all-NaN users.ProfileImageUrl (4ad3eaf); labels only reordered since", status: "done", tag: "git" },
      { id: "F15", text: "Task split sizes and positives equal the paper's exactly", status: "done", tag: "paper" },
      { id: "F16", text: "The population is cumulative: train ⊆ val ⊆ test users", status: "done", tag: "1.2" },
      { id: "F17", text: "Prevalence 34.4% → 3.0% is a denominator effect: positives flat at 2,353–2,742 per seed since 2017", status: "done", tag: "layer 4" },
      { id: "F18", text: "Seeds = val − k·91 d, k = 1…46, exactly as upstream code generates them", status: "done", tag: "1.3 LBL-01" },
      { id: "F19", text: "#402 rows: train 1,613 (306 users), val 13, test 0 by construction", status: "done", tag: "1.3" },
      { id: "F20", text: "STATS overlap 97.39% = train ∪ val; train only = 94.774%", status: "done", tag: "1.2" },
      { id: "F21", text: "Repeated measures: 16.3 rows per train user; resample users, split by time", status: "done", tag: "layer 6" },
      { id: "F22", text: "Prevalence shift (train 5.00% vs val 2.81%): calibrate and pick thresholds on val", status: "done", tag: "layer 6" },
      { id: "F23", text: "Upstream removed every current-state column as 'time leakage' (provenance/stack.py)", status: "done", tag: "upstream" },
      { id: "F24", text: "The files hold data to 2023-09-03: 19.7–25.6% of every table is after the cutoff (prediction was 2–4%). A loader that skips the cutoff leaks ~2 years. Tell E-A", status: "done", tag: "S2" },
      { id: "F25", text: "Accounts start 2010-07-19; content starts 2009-02-02 (17.5 months earlier). Cause of #402 and of the 6–10-user early seeds", status: "done", tag: "T5" },
      { id: "F26", text: "Vote times: first and last exactly midnight; all 1,673,836 votes are dates", status: "done", tag: "T2" },
      { id: "F27", text: "Staged structure is 34 MB; the whole of layer 2 runs in under 3 minutes. Compute is not the constraint", status: "done", tag: "P1" },
      { id: "F28", text: "Staged total 4,247,264 rows = the paper's row count: our cutoff reproduces RelBench's database", status: "done", tag: "S4" },
      { id: "F29", text: "Id is a creation rank in all 7 tables (row position = time order = 0..n-1 after staging). A tenure proxy for existing entities", status: "done", tag: "K1" },
      { id: "F30", text: "No orphans in the source for all 11 foreign keys", status: "done", tag: "K4" },
      { id: "F31", text: "The cutoff leaves 96 dangling references (comments.PostId 5, posts.OwnerUserId 27, votes.PostId 64); RelBench's loader nulls them, staging keeps them", status: "done", tag: "K5" },
      { id: "F32", text: "Only bounty-start votes carry a voter (5,182 staged); vote type 5 does not exist", status: "done", tag: "L3" },
      { id: "F33", text: "The Community account (Id 0) is in the task population: 42 rows, 39 of 40 train rows positive; the manifest filter id != -1 matches nobody", status: "open", tag: "JOINT-1" },
      { id: "F34", text: "Events precede accounts: 2,730 source posts (2,271 staged), up to 10.7 years, 5,159 postHistory rows, 219 comments. Not a one-off migration: it happens every year 2009 to 2020 (F43). Likely posts made before registration and attached later [hypothesis]", status: "open", tag: "layer 3" },
      { id: "F35", text: "The 91-day horizon is proven by exact reproduction and a failing 730-day control", status: "done", tag: "L2" },
      { id: "F36", text: "The test population is reproduced exactly from keys, with no test label window computed", status: "done", tag: "L5" },
      { id: "F37", text: "Fan-out has heavy tails: one user holds 40,851 comments (6.7% of all attributable comments), one 69,917 postHistory rows", status: "done", tag: "K7" },
      { id: "F38", text: "The first postHistory revisions duplicate post creation (type 2 count = staged posts)", status: "done", tag: "G2" },
      { id: "F39", text: "'Votes dated before their post' (28.7%) is a midnight artefact: the largest gap is 0 days", status: "done", tag: "T2" },
      { id: "F40", text: "Footer statistics are exact: a full scan reproduces all 33 null counts", status: "done", tag: "1.3" },
      { id: "F41", text: "The notebook's runtime guess (10–15 min) was 4× too high: 2 min 54 s", status: "done", tag: "P1" },
      { id: "F42", text: "One feature, days since the user's last own event, gives AUROC 0.8673 on one train seed (probe, ad hoc). About 86% of the published raw-to-GNN gap [63.39 → 90.59, different seeds and split]. Reframes the study: what the GNN adds beyond recency. Step 3.1 FEAT-05 re-measures it", status: "open", tag: "probe Q7 · provisional" },
      { id: "F43", text: "2,271 staged posts are dated before their owner's account, in every year 2009 to 2020 (7 in 2009, 621 in 2012, 192 in 2020; mean gap 12 to 222 days, 970 in 2009). My prediction 'mostly pre-launch' was refuted", status: "done", tag: "probe Q1 · step 2.1 EXP-q1" },
      { id: "F44", text: "The Community account has 396 posts: 358 tag wikis (type 5), 27 type 4, 6 type 3, 5 type 7, spread over 2011 to 2020. Prediction confirmed", status: "done", tag: "probe Q2 · step 2.1 EXP-q2" },
      { id: "F45", text: "Heavy users: the NULL group is a deleted-accounts bucket (3,824 active days), user 0 has 3,323 active days and up to 11,465 events in a day (the 69,917 postHistory rows: a system account), user 668 averages 17 events a day over 3,502 days. Others are human (4.5 to 13 a day)", status: "done", tag: "probe Q3" },
      { id: "F46", text: "Natural duplicates: 25,258 badges (5.45%) share (user, time), below the 10% I predicted; 579,573 postHistory rows (49.31%) share (post, user, time). Edits are counted once per (post, user, time)", status: "done", tag: "probe Q4 · EXP-q4" },
      { id: "F47", text: "Event users number 88,164 against 88,137 test keys; the gap of 27 equals the 27 orphan post owners (inferred, step 2.1 Q-POP verifies it)", status: "open", tag: "probe Q5" },
      { id: "F48", text: "The NULL-owner share of posts falls over time: 61.1% (2009), 11.1% (2010), 3.9% (2011), then 1.0 to 1.8% from 2012. My prediction 'rises' was refuted", status: "done", tag: "probe Q6 · EXP-q6" }
    ],

    anomalies: [
      { id: "A1", obs: "users.AccountId is DOUBLE with 16 NULLs", hyp: "an integer id became float because of NULLs; are the 16 the special accounts?", step: "layer 3" },
      { id: "A6", obs: "Title and Tags are NULL on the same 206,192 posts", hyp: "both exist only on questions (needs the text columns)", step: "layer 3 audit" },
      { id: "A9", obs: "12,782 commenter names vs 12,775 NULL UserId", hyp: "the name is the fallback for deleted users; why 7 more?", step: "layer 3 audit" },
      { id: "A10", obs: "92,119 postHistory rows with no user", hyp: "system or Community events; how many also have no name?", step: "layer 3 audit" },
      { id: "A13", obs: "repeated exact timestamps in postHistory and badges", hyp: "MEASURED: 49.31% of postHistory rows and 5.45% of badges share a timestamp; edits are deduplicated per (post, user, time)", step: "done (probe Q4)" },
      { id: "A20", obs: "the Community account is in the task population", hyp: "RESOLVED (what): its 396 posts are 358 tag wikis and 38 other system posts; flag it, report with and without", step: "done (probe Q2)" },
      { id: "A21", obs: "who are the 306 train users whose posts predate their account", hyp: "REFUTED: not pre-launch only, it recurs every year to 2020; probably posts made before registration and attached later", step: "step 2.1" },
      { id: "A22", obs: "one user holds 40,851 comments, another 69,917 postHistory rows", hyp: "RESOLVED: the 69,917 belong to user 0 (system account, up to 11,465 events a day)", step: "done (probe Q3)" },
      { id: "A3", obs: "votes.UserId 99.6% null", hyp: "RESOLVED: only bounty-start votes carry a voter", step: "done (1.3a)" },
      { id: "A4", obs: "votes.PostId 8.6% null", hyp: "RESOLVED: 0 orphans, so NULL = parent absent", step: "done (1.3a)" },
      { id: "A12", obs: "votes.CreationDate 0.034 bytes/row", hyp: "RESOLVED: every vote is at midnight", step: "done (1.3a)" },
      { id: "A14", obs: "users file lacks pandas metadata", hyp: "RESOLVED: rewritten in commit 4ad3eaf", step: "done" },
      { id: "A17", obs: "data starts 2009-02-02; accounts start 2010-07-19", hyp: "RESOLVED (cause): content predates the first account", step: "done (1.3a)" },
      { id: "A18", obs: "users.Id 333,784 distinct, non-null", hyp: "RESOLVED: ids are creation ranks, no user -1", step: "done (1.3a)" },
      { id: "A19", obs: "1,626 task rows from accounts created after their seed", hyp: "RESOLVED (mechanism): events dated before the account", step: "done (1.3a)" }
    ],

    register: [
      ["V01", "Pinned commit resolves", "done"], ["V02", "10 parquet hashes", "done"], ["V03", "Manifest hashes", "done"], ["V04", "Licence, site, metric", "done"],
      ["V05", "7 manifest tables", "done"], ["V06", "Declared keys exist", "done"], ["V07", "50 columns", "done"], ["V08", "Exact row counts", "done"],
      ["V09", "Types & timezone", "done"], ["V10", "Null counts: scan = footer (33 columns)", "done"], ["V11", "PK unique and non-null (7 tables)", "done"], ["V12", "FK orphans & fan-out", "done"],
      ["V13", "User -1, Id origin (Community = Id 0)", "done"], ["V14", "votes.UserId by type (only type 8)", "done"], ["V15", "Code values", "done"], ["V16", "ParentId only on answers", "done"],
      ["V17", "Time ranges (to 2023-09-03)", "done"], ["V18", "Events before account", "done"], ["V19", "Task columns", "done"], ["V20", "Seeds & spacing", "done"],
      ["V21", "Key uniqueness", "done"], ["V22", "Task users exist", "done"], ["V23", "Split dates", "done"], ["V24", "Label rate train/val", "done"],
      ["V25", "Label reproduction (exact at 91 d)", "done"], ["V26", "#402 size", "done"], ["V27", "Date-only votes", "done"], ["V28", "Null FK meaning", "done"]
    ],

    runs: [
      { id: "1.3a", when: "2026-12-11 17:44 UTC", status: "done", summary: "VALID · 199/199 HARD · 48/50 CLAIM · 2 min 54 s · all 16 files equal the manifest hashes · labels reproduced exactly · staging v1 published", path: S13 + "runs/RUN_LOG.md" },
      { id: "1.2a", when: "2026-12-10 18:23 UTC", status: "done", summary: "VALID · 23/23 HARD · 1 min 29 s · DuckDB 1.3.2 pinned · CLM-17 was our definition · 6 format defects logged", path: S12 + "runs/RUN_LOG.md" },
      { id: "1.1b", when: "2026-12-10 16:18 UTC", status: "done", summary: "VALID · 44/44 HARD · 4 min 20 s · DuckDB 1.3.2 · facts identical to 1.1a", path: S11 + "runs/RUN_LOG.md" },
      { id: "1.1a", when: "2026-12-10 15:50 UTC", status: "block", summary: "INVALID: SRC-03 relabelled after our CRLF hashing error; kept as evidence", path: S11 + "runs/run_1_1a__audit_invalid/" }
    ],

    docs: [
      { t: "Workflow standard v1", h: "../WORKFLOW.md", g: "Direction" },
      { t: "Lifecycle and phase plans", h: "../LIFECYCLE.md", g: "Direction" },
      { t: "Rules (hard lines)", h: "../RULES.md", g: "Direction" },
      { t: "Policies (how we work, current mode)", h: "../POLICIES.md", g: "Direction" },
      { t: "Objectives & positioning v1", h: "ep_objectives_positioning_v1.md", g: "Direction" },
      { t: "Phase 1 contract", h: P1 + "PHASE_CONTRACT.md", g: "Direction" },
      { t: "Gate G0 (Phase 1 close)", h: P1 + "GATE_G0.md", g: "Direction" },
      { t: "Constraints register", h: "constraints.md", g: "Knowledge" },
      { t: "Database understanding", h: "database_understanding.md", g: "Knowledge" },
      { t: "Data dictionary", h: "data_dictionary_v0.csv", g: "Knowledge" },
      { t: "Verification register", h: "verification_register.md", g: "Knowledge" },
      { t: "Layer 2 study", h: L2 + "LAYER_STUDY.md", g: "Knowledge" },
      { t: "Layer 3 study", h: L3 + "LAYER_STUDY.md", g: "Knowledge" },
      { t: "E-A handoff brief (any agent)", h: "../../Docs/E-A/E-A_Handoff_Brief.md", g: "Direction" },
      { t: "E-A contract addendum v1.1", h: "../../Docs/E-A/E-A_Contract_Addendum_v1.1.md", g: "Direction" },
      { t: "PR-001 · step 1.1", h: S11 + "PR-001_step-1.1_source-lock-and-inventory.md", g: "Evidence" },
      { t: "PR-002 · step 1.2", h: S12 + "PR-002_step-1.2_task-facts.md", g: "Evidence" },
      { t: "PR-003 · step 1.3", h: S13 + "PR-003_step-1.3_stage-integrity-labels.md", g: "Evidence" },
      { t: "Run log · step 1.1", h: S11 + "runs/RUN_LOG.md", g: "Evidence" },
      { t: "Run log · step 1.2", h: S12 + "runs/RUN_LOG.md", g: "Evidence" },
      { t: "Run log · step 1.3", h: S13 + "runs/RUN_LOG.md", g: "Evidence" },
      { t: "ADR-0001 · horizon (JOINT)", h: "adr/0001-task-horizon-91-days.md", g: "Decisions" },
      { t: "ADR-0002 · version pins", h: "adr/0002-engine-version-pins.md", g: "Decisions" },
      { t: "ADR-0003 · time convention (JOINT)", h: "adr/0003-time-convention.md", g: "Decisions" },
      { t: "ADR-0004 · staged snapshot", h: "adr/0004-staged-snapshot.md", g: "Decisions" },
      { t: "Migration 2026-12-11", h: "migration_2026-12-11.md", g: "Decisions" },
      { t: "Dataset pin", h: "../configs/dataset.yaml", g: "Config" },
      { t: "Expectations (regression facts)", h: "../configs/expectations.yaml", g: "Config" },
      { t: "Quality rules (draft)", h: "../configs/quality_rules.yaml", g: "Config" },
      { t: "Shared CONTRACT.md", h: "../../Docs/CONTRACT/CONTRACT.md", g: "Config" }
    ],

    figures: [
      { t: "1.1 · ER diagram", src: S11 + "figures/fig_01_erd_verified.svg", w: 1280, h: 990, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Null profile", src: S11 + "figures/fig_02_null_profile.svg", w: 960, h: 720, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Storage map", src: S11 + "figures/fig_03_storage_map.svg", w: 960, h: 560, cap: "Hand-drawn from run 1.1b values. Hover for counts." },
      { t: "1.1 · Task timeline", src: S11 + "figures/fig_04_task_timeline.svg", w: 960, h: 430, cap: "Hand-drawn from run 1.1b values and the manifests." },
      { t: "1.2 · Population per seed", src: S12 + "runs/run_1_2a/figures/fig_01_population_per_seed.svg", w: 792, h: 302, cap: "Drawn by the run 1.2a notebook from seeds.csv: users carried from the previous seed vs new." },
      { t: "1.3 · Rows per year, kept vs cut", src: S13 + "runs/run_1_3a/figures/fig_01_rows_per_year.svg", w: 936, h: 403, cap: "Drawn by run 1.3a from rows_per_year.csv: blue is staged, orange is after the 2021-01-01 cutoff." },
      { t: "1.3 · Fan-out per foreign key", src: S13 + "runs/run_1_3a/figures/fig_02_fanout.svg", w: 612, h: 360, cap: "Drawn by run 1.3a from fanout.csv, log scale: p50, p95, p99 and max children per parent." },
      { t: "1.2 · Prevalence per seed", src: S12 + "runs/run_1_2a/figures/fig_02_prevalence_per_seed.svg", w: 792, h: 274, cap: "Drawn by the run 1.2a notebook. Test is withheld by rule D3." }
    ],

    step11: {
      kpis: [
        { k: "Tables", v: "7" }, { k: "Columns", v: "50" }, { k: "Rows", v: "5,399,818" },
        { k: "Storage", v: "995.3 MB" }, { k: "HARD checks", v: "44 / 44" }, { k: "Task rows", v: "1,360,850 · 85,838 · 88,137" }
      ],
      tables: [
        { name: "users", grain: "one account", rows: 333784, cols: 7, mb: 19.5, fks: "—", time: "CreationDate" },
        { name: "posts", grain: "one question, answer or other post", rows: 415913, cols: 10, mb: 296.7, fks: "OwnerUserId→users · ParentId→posts", time: "CreationDate" },
        { name: "comments", grain: "one comment on a post", rows: 794597, cols: 7, mb: 121.3, fks: "PostId→posts · UserId→users", time: "CreationDate" },
        { name: "votes", grain: "one vote on a post", rows: 1673836, cols: 5, mb: 13.0, fks: "PostId→posts · UserId→users", time: "CreationDate" },
        { name: "badges", grain: "one badge award", rows: 590833, cols: 6, mb: 9.1, fks: "UserId→users", time: "Date" },
        { name: "postLinks", grain: "one post-to-post link", rows: 103969, cols: 5, mb: 2.2, fks: "PostId→posts · RelatedPostId→posts", time: "CreationDate" },
        { name: "postHistory", grain: "one revision row or post event", rows: 1486886, cols: 10, mb: 533.6, fks: "PostId→posts · UserId→users", time: "CreationDate" }
      ],
      fks: [
        { rel: "comments.PostId → posts", nulls: 0, pct: 0 }, { rel: "badges.UserId → users", nulls: 0, pct: 0 }, { rel: "postHistory.PostId → posts", nulls: 0, pct: 0 },
        { rel: "posts.OwnerUserId → users", nulls: 6014, pct: 1.446 }, { rel: "comments.UserId → users", nulls: 12775, pct: 1.608 }, { rel: "postLinks.RelatedPostId → posts", nulls: 2314, pct: 2.226 },
        { rel: "postHistory.UserId → users", nulls: 92119, pct: 6.195 }, { rel: "votes.PostId → posts", nulls: 144022, pct: 8.604 }, { rel: "postLinks.PostId → posts", nulls: 20524, pct: 19.740 },
        { rel: "posts.ParentId → posts", nulls: 212669, pct: 51.133 }, { rel: "votes.UserId → users", nulls: 1667079, pct: 99.596 }
      ],
      nullable: [
        ["votes.UserId", 1667079, 99.596, "anonymised"], ["comments.UserDisplayName", 781815, 98.391, "fallback copy"], ["postHistory.UserDisplayName", 1457683, 98.036, "fallback copy"],
        ["posts.OwnerDisplayName", 405711, 97.547, "fallback copy"], ["users.WebsiteUrl", 300714, 90.092, "not provided"], ["users.AboutMe", 273176, 81.842, "not provided"],
        ["users.Location", 247326, 74.098, "not provided"], ["postHistory.Comment", 915262, 61.556, "optional payload"], ["posts.ParentId", 212669, 51.133, "structural"],
        ["posts.Title", 206192, 49.576, "structural"], ["posts.Tags", 206192, 49.576, "structural"], ["postLinks.PostId", 20524, 19.740, "parent absent?"],
        ["postHistory.Text", 154966, 10.422, "optional payload"], ["postHistory.ContentLicense", 154467, 10.389, "optional payload"], ["votes.PostId", 144022, 8.604, "parent absent?"],
        ["postHistory.UserId", 92119, 6.195, "parent absent?"], ["postLinks.RelatedPostId", 2314, 2.226, "parent absent?"], ["comments.UserId", 12775, 1.608, "parent absent?"],
        ["posts.OwnerUserId", 6014, 1.446, "parent absent?"], ["posts.Body", 536, 0.129, "unexplained"], ["users.DisplayName", 23, 0.007, "unexplained"], ["users.AccountId", 16, 0.005, "unexplained"]
      ]
    },

    /* run 1.3a. Every number below is copied from the CSVs in runs/run_1_3a/ (source_keys, fk_integrity, fanout, label_reproduction). */
    step13: {
      kpis: [
        { k: "HARD checks", v: "199 / 199" }, { k: "CLAIM checks", v: "48 / 50" }, { k: "Staged rows", v: "4,247,264" },
        { k: "Labels reproduced", v: "1,446,688 · 0 diffs" }, { k: "Run time", v: "2 min 54 s" }, { k: "Staged size", v: "34 MB" }
      ],
      staging: [
        { table: "users", raw: 333784, kept: 255360, after: 78424, pct: 23.50 }, { table: "posts", raw: 415913, kept: 333893, after: 82020, pct: 19.72 },
        { table: "comments", raw: 794597, kept: 623967, after: 170630, pct: 21.47 }, { table: "votes", raw: 1673836, kept: 1317876, after: 355960, pct: 21.27 },
        { table: "badges", raw: 590833, kept: 463463, after: 127370, pct: 21.56 }, { table: "postLinks", raw: 103969, kept: 77337, after: 26632, pct: 25.62 },
        { table: "postHistory", raw: 1486886, kept: 1175368, after: 311518, pct: 20.95 }
      ],
      before_parent: [
        { fk: "posts.OwnerUserId → users", n: 2730, rate: 0.666, parents: 2583, days: 3914 }, { fk: "postHistory.UserId → users", n: 5159, rate: 0.370, parents: 1845, days: 2633 },
        { fk: "comments.UserId → users", n: 219, rate: 0.028, parents: 111, days: 870 }, { fk: "votes.UserId → users", n: 26, rate: 0.385, parents: 25, days: 682 },
        { fk: "comments.PostId → posts", n: 180, rate: 0.023, parents: 71, days: 2014 }, { fk: "posts.ParentId → posts", n: 31, rate: 0.015, parents: 25, days: 954 },
        { fk: "badges.UserId → users", n: 10, rate: 0.002, parents: 10, days: 746 }, { fk: "votes.PostId → posts", n: 439624, rate: 28.737, parents: 219839, days: 0 }
      ],
      fanout: [
        { fk: "comments.UserId", p50: 2, p95: 21, p99: 102, max: 40851 }, { fk: "postHistory.UserId", p50: 3, p95: 29, p99: 107, max: 69917 },
        { fk: "posts.OwnerUserId", p50: 1, p95: 9, p99: 38, max: 4672 }, { fk: "badges.UserId", p50: 2, p95: 10, p99: 25, max: 1578 },
        { fk: "votes.PostId", p50: 2, p95: 13, p99: 35, max: 1561 }, { fk: "posts.ParentId", p50: 1, p95: 3, p99: 5, max: 151 },
        { fk: "postLinks.RelatedPostId", p50: 1, p95: 9, p99: 30, max: 392 }, { fk: "comments.PostId", p50: 2, p95: 9, p99: 14, max: 66 },
        { fk: "postHistory.PostId", p50: 3, p95: 8, p99: 13, max: 76 }, { fk: "postLinks.PostId", p50: 1, p95: 4, p99: 6, max: 25 },
        { fk: "votes.UserId", p50: 1, p95: 5, p99: 14, max: 168 }
      ],
      labels: [
        { what: "Manifest SQL, 91 days, 47 seeds (train + val)", rows: 1446688, positives: 70431, diffs: 0, note: "exact" },
        { what: "Same SQL, 730 days, 4 control seeds", rows: 125182, positives: 18078, diffs: 11396, note: "shipped positives 6,682; every difference is 0 → 1" },
        { what: "Population rule at the test seed (keys only)", rows: 88137, positives: null, diffs: 0, note: "equals the staged test keys; no label computed" }
      ]
    },

    /* run 1.2a · seeds.csv. Row: [seed, split, users, new at this seed, positives (null = withheld by D3)].
       The first seed's new-user count is blank in the CSV (defect OD-3); every user is new there, so it is 6. */
    step12: {
      kpis: [
        { k: "HARD checks", v: "23 / 23" }, { k: "Train rows", v: "1,360,850" }, { k: "Train users", v: "83,531" },
        { k: "Seeds", v: "46 + val + test · 91 d" }, { k: "Positives", v: "68,020 · 2,411" }, { k: "#402 rows", v: "1,613 · 13 · 0" }
      ],
      seeds: [
        ["2009-04-16", "train", 6, 6, 0], ["2009-07-16", "train", 6, 0, 0], ["2009-10-15", "train", 6, 0, 0], ["2010-01-14", "train", 7, 1, 0],
        ["2010-04-15", "train", 7, 0, 0], ["2010-07-15", "train", 10, 3, 4], ["2010-10-14", "train", 517, 507, 178], ["2011-01-13", "train", 839, 322, 249],
        ["2011-04-14", "train", 1329, 490, 356], ["2011-07-14", "train", 1908, 579, 414], ["2011-10-13", "train", 2575, 667, 442], ["2012-01-12", "train", 3364, 789, 578],
        ["2012-04-12", "train", 4388, 1024, 645], ["2012-07-12", "train", 5367, 979, 700], ["2012-10-11", "train", 6518, 1151, 764], ["2013-01-10", "train", 7808, 1290, 887],
        ["2013-04-11", "train", 9415, 1607, 919], ["2013-07-11", "train", 11050, 1635, 1037], ["2013-10-10", "train", 12654, 1604, 1046], ["2014-01-09", "train", 14256, 1602, 1357],
        ["2014-04-10", "train", 16408, 2152, 1464], ["2014-07-10", "train", 18543, 2135, 1479], ["2014-10-09", "train", 20657, 2114, 1548], ["2015-01-08", "train", 22805, 2148, 1807],
        ["2015-04-09", "train", 25233, 2428, 1856], ["2015-07-09", "train", 27883, 2650, 1845], ["2015-10-08", "train", 30543, 2660, 1921], ["2016-01-07", "train", 33071, 2528, 2081],
        ["2016-04-07", "train", 35800, 2729, 2114], ["2016-07-07", "train", 38564, 2764, 2190], ["2016-10-06", "train", 41417, 2853, 2338], ["2017-01-05", "train", 44629, 3212, 2597],
        ["2017-04-06", "train", 47849, 3220, 2531], ["2017-07-06", "train", 50989, 3140, 2516], ["2017-10-05", "train", 53785, 2796, 2397], ["2018-01-04", "train", 56461, 2676, 2541],
        ["2018-04-05", "train", 59250, 2789, 2698], ["2018-07-05", "train", 62236, 2986, 2466], ["2018-10-04", "train", 64782, 2546, 2438], ["2019-01-03", "train", 67270, 2488, 2663],
        ["2019-04-04", "train", 70351, 3081, 2390], ["2019-07-04", "train", 73077, 2726, 2390], ["2019-10-03", "train", 75412, 2335, 2353], ["2020-01-02", "train", 77850, 2438, 2544],
        ["2020-04-02", "train", 80424, 2574, 2742], ["2020-07-02", "train", 83531, 3107, 2535], ["2020-10-01", "val", 85838, 2307, 2411], ["2021-01-01", "test", 88137, 2299, null]
      ]
    }
  };
})();
