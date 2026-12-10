Step 3 – create RULE-DERIVED profile–scheme relevance labels.

For every (synthetic profile, verified scheme) pair we run the eligibility
engine and a documented relevance rubric:

    relevant (label = 1)  iff  no mandatory eligibility condition FAILS
                           and relevance_points >= 3.5

    relevance_points =  2.0 if the user's sector (or its parent sector, see vocab.SECTOR_PARENTS) is targeted by the scheme
                        1.0 if the scheme is open to all sectors
                      + 1.0 if the user's stage is explicitly targeted, 0.5 if the scheme accepts all stages
                      + 1.0 if the funding requirement fits the scheme limit, 0.5 if no limit is specified
                      + 1.0 if the funding purpose matches the scheme type (credit / subsidy / training ...)
                      + 1.0 if the scheme documents an extra benefit for the user's category / gender / location

These labels encode *documented relevance criteria*.  They are NOT real
application outcomes, NOT user feedback and NOT government decisions.  Model
evaluation therefore measures agreement with this rubric, nothing more.

Output: data/training/profile_scheme_labels.csv

Generated: 200 synthetic profiles × 30 schemes = 6000 pairs, 1102 labelled relevant (18.4%).
