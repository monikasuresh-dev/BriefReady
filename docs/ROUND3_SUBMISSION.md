# Round 3 Submission

- **Live link:** `https://monikasuresh-dev.github.io/BriefReady/`
- **Repository:** `https://github.com/monikasuresh-dev/BriefReady`
- **Improvements completed:**
  1. Browser extension (Manifest V3 side panel, `activeTab` + `scripting` + `sidePanel` only)
  2. Client clarification link (`#c=`, `BR1.` + `lz-string` + SHA-256) with 648-combination live style chooser and verified reply merge
  3. Scope-change guard with immutable Version 1 lock, contradiction detector, and Version 2 history
  
- **Team roles and contributions:**
  1. **Mohammed Aadhil (Role A — Product & Research Lead):** Refined the application's user-facing content and explanations, reviewed the client clarification workflow, prepared realistic sample scenarios, and contributed to product documentation and the final demonstration flow.

  2. **S. Mirthula Fernando (Role B — Analysis Engine Lead):** Extended the analysis engine with the Scope Change Guard, implemented comparison of follow-up client messages against the approved Version 1 brief, developed contradiction detection using evidence-based comparisons, and implemented the version history and change-approval logic.

  3. **Ligitha S (Role C — Front-End Lead):** Improved the application interface and integrated the Round 3 features into the main workspace, including the Scope Change Guard interface, client-facing interactions, visual feedback, and responsive UI components.

  4. **Monika S (Role D — Extension & Delivery Lead):** Developed and integrated the Manifest V3 browser extension with a side panel for reviewing selected or webpage text, handled restricted-page fallbacks and browser permissions, and maintained the CI pipeline and deployment workflow.

  5. **Shunmathi M (Role E — Rules & QA Lead):** Extended the rule and testing coverage for Round 3 features, prepared scope-change contradiction test cases, validated the analysis engine's behaviour, and contributed to regression, accessibility, and quality-assurance testing.

  6. **Thuyilan VJ (Role F — Client Link & Style Chooser Lead):** Implemented the client clarification link using URL-fragment encoding, compression and SHA-256 verification, developed the step-by-step client questionnaire, and integrated the 648-combination visual style chooser and verified client reply workflow.