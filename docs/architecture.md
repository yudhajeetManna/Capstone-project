# UdyamSetu 2.0 – Technical documentation

This document contains the system diagrams (Mermaid). Render them on GitHub, in VS Code with a Mermaid extension, or at https://mermaid.live.

## 1. System architecture

```mermaid
flowchart LR
    subgraph Client["Frontend – React + Vite + Tailwind"]
        UI[Pages & components]
        AX[Axios API client]
        UI --> AX
    end
    subgraph API["Backend – FastAPI"]
        AUTH[Auth module<br/>JWT · bcrypt]
        PROF[Profile API]
        SCH[Scheme API]
        REC[Recommendation API]
        SAVE[Saved schemes · Feedback]
        ADM[Admin / statistics API]
    end
    subgraph Core["Domain services"]
        ELIG[Eligibility engine<br/>rule classes → PASS / FAIL / UNKNOWN / N-A]
        TFIDF[Model 1<br/>TF-IDF + cosine]
        LR[Model 2<br/>Logistic Regression]
        HYB[Model 3<br/>Hybrid weighted score]
        EXP[Explanation builder]
    end
    subgraph Data["Persistence"]
        DB[(SQLite / PostgreSQL<br/>SQLAlchemy ORM)]
        MODELS[(saved_models/*.joblib)]
        REPORTS[(reports/evaluation_results.json)]
    end
    AX -->|/api/*| AUTH & PROF & SCH & REC & SAVE & ADM
    REC --> ELIG --> HYB
    REC --> TFIDF --> HYB
    REC --> LR --> HYB
    HYB --> EXP --> REC
    TFIDF -.load.-> MODELS
    LR -.load.-> MODELS
    ADM -.read.-> REPORTS
    AUTH & PROF & SCH & REC & SAVE & ADM <--> DB
```

## 2. Data-flow diagram (recommendation request)

```mermaid
flowchart TD
    A[User submits / saves profile] --> B[POST /api/recommendations]
    B --> C{Profile in body?}
    C -->|yes| D[Validate with Pydantic]
    C -->|no| E[Load saved profile from DB]
    D & E --> F[Load all schemes from DB]
    F --> G[Eligibility engine:<br/>every rule for every scheme]
    G --> H{Any mandatory FAIL?}
    H -->|yes| I[Not-eligible list<br/>with failed conditions]
    H -->|no| J[Candidate list<br/>ELIGIBLE or INFORMATION_REQUIRED]
    J --> K[TF-IDF cosine similarity]
    J --> L[Structured features + match score]
    K & L --> M[Logistic Regression probability]
    K & L & M --> N[Hybrid score<br/>0.45·tfidf + 0.35·clf + 0.20·struct]
    N --> O[Sort candidates, assign ranks]
    O --> P[Build feature-based explanations]
    I --> P
    P --> Q[Store run in recommendations table]
    Q --> R[JSON response → React results page]
```

## 3. Use-case diagram

```mermaid
flowchart LR
    E((Entrepreneur))
    A((Administrator))
    E --> UC1[Register / Login]
    E --> UC2[Create or update profile]
    E --> UC3[Get ranked recommendations]
    E --> UC4[View eligibility explanation]
    E --> UC5[View scheme details & official links]
    E --> UC6[Save / unsave scheme]
    E --> UC7[View recommendation history]
    E --> UC8[Give feedback]
    A --> UC1
    A --> UC9[View platform statistics]
    A --> UC10[View model performance metrics]
    UC3 -.includes.-> UC11[Rule-based eligibility check]
    UC3 -.includes.-> UC12[Hybrid ML ranking]
```

## 4. Database ER diagram

```mermaid
erDiagram
    USERS ||--o| ENTREPRENEUR_PROFILES : has
    USERS ||--o{ RECOMMENDATIONS : runs
    USERS ||--o{ SAVED_SCHEMES : saves
    USERS ||--o{ FEEDBACK : gives
    ENTREPRENEUR_PROFILES ||--o{ RECOMMENDATIONS : "used in"
    SCHEMES ||--o{ SAVED_SCHEMES : "saved as"
    SCHEMES ||--o{ FEEDBACK : "about"

    USERS {
        int id PK
        string full_name
        string email UK
        string hashed_password
        string role
        datetime created_at
    }
    ENTREPRENEUR_PROFILES {
        int id PK
        int user_id FK,UK
        string full_name
        int age
        string gender
        string state
        string district
        string social_category
        float annual_family_income
        bool disability_status
        string business_sector
        string business_type
        string registration_status
        bool dpiit_recognised
        string business_stage
        string business_location
        float years_of_operation
        int number_of_employees
        float annual_turnover
        float funding_requirement
        string funding_purpose
        datetime created_at
        datetime updated_at
    }
    SCHEMES {
        int id PK
        string scheme_code UK
        string scheme_name
        text description
        string ministry
        string scheme_category
        json eligible_sectors
        json eligible_business_stages
        int min_age
        int max_age
        int max_annual_family_income_inr
        json social_category_conditions
        string gender_conditions
        json state_restrictions
        bool requires_udyam_registration
        bool requires_dpiit_recognition
        json eligibility_conditions
        text funding_details
        string application_url
        string official_source_url
        date last_verified_date
        string scheme_status
        text tfidf_document
    }
    RECOMMENDATIONS {
        int id PK
        int user_id FK
        int profile_id FK
        datetime created_at
        string model_version
        json weights
        json profile_snapshot
        int eligible_count
        int info_required_count
        int not_eligible_count
        json recommended_schemes
        json not_eligible_schemes
    }
    SAVED_SCHEMES {
        int id PK
        int user_id FK
        int scheme_id FK
        datetime saved_at
    }
    FEEDBACK {
        int id PK
        int user_id FK
        int scheme_id FK
        string feedback_type
        text comment
        datetime created_at
    }
```

## 5. ML recommendation workflow

```mermaid
flowchart LR
    subgraph Offline["Offline (ml/ scripts, reproducible)"]
        R[data/raw/batch_*.json<br/>verified scheme records] --> P[preprocess_schemes.py]
        P --> S[data/processed/schemes.json]
        G[generate_profiles.py<br/>200 SYNTHETIC profiles] --> L[generate_labels.py<br/>rule-derived rubric]
        S --> L
        L --> T[train.py<br/>grouped 60/20/20 split by profile]
        S --> T
        T --> M1[(tfidf_model.joblib)]
        T --> M2[(logistic_regression.joblib)]
        T --> EV[evaluate.py<br/>P@K R@K F1@K MAP@K NDCG@K]
        EV --> REP[(reports/)]
    end
    subgraph Online["Online (per request)"]
        PR[profile] --> TX[profile_to_text]
        TX --> COS[cosine vs scheme TF-IDF matrix]
        PR --> FE[structured features<br/>from rule outcomes]
        COS --> FE
        FE --> CLF[LR probability]
        COS & CLF & FE --> H[hybrid score]
        H --> RANK[rank eligible candidates]
    end
    M1 -.-> COS
    M2 -.-> CLF
```

## 6. Eligibility assessment workflow

```mermaid
flowchart TD
    S[For each scheme] --> R[For each registered rule]
    R --> Q1{Scheme imposes<br/>this condition?}
    Q1 -->|no| NA[NOT_APPLICABLE]
    Q1 -->|yes| Q2{Profile has the<br/>needed value?}
    Q2 -->|no| UNK[UNKNOWN /<br/>INFORMATION REQUIRED]
    Q2 -->|yes| Q3{Value satisfies<br/>condition?}
    Q3 -->|yes| PASS[PASS]
    Q3 -->|no| FAIL[FAIL<br/>remediable flag if fixable]
    NA & UNK & PASS & FAIL --> AGG[Aggregate mandatory rules]
    AGG --> O1{Any mandatory FAIL?}
    O1 -->|yes| NE[NOT_ELIGIBLE → 'may not qualify' list]
    O1 -->|no| O2{Any mandatory UNKNOWN?}
    O2 -->|yes| IR[INFORMATION_REQUIRED → ranked, flagged]
    O2 -->|no| EL[ELIGIBLE → ranked]
```

Rules implemented (`backend/app/eligibility/rules.py`): scheme status, age, state, income ceiling, sector, business stage, social category, gender, disability, urban/rural, Udyam registration, DPIIT recognition, enterprise age, turnover ceiling (all mandatory) and funding-fit, funding-purpose (advisory). New rules are added by sub-classing `Rule` and registering in `DEFAULT_RULES`.
