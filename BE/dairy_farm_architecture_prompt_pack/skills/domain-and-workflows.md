# Skill: Domain Modelling and Workflow Analysis

## Purpose
Translate the store-manager use case into a coherent domain model before selecting databases or microservices.

## Candidate concepts to investigate
- SKU and SKU attribute definitions
- Category and subcategory taxonomy
- Brand
- Keyword/tag
- Market
- Store, store group and store network
- Business objective
- Manager/user and authorization scope
- Draft, submission, approval, publication and effective period
- Import batch, validation issue, audit record and change set

These are candidates, not a mandated entity list. Confirm their business meaning with stakeholders.

## Modelling rules
1. Define identity separately from descriptive attributes. SKU codes may be unique only within a supplier, market, company or source system; establish the actual scope.
2. Treat taxonomy as governed reference data if category structures change or require history.
3. Model many-to-many links explicitly when the relationship has its own attributes, effective dates, status or audit needs.
4. Distinguish a store from a store group/network and define membership history.
5. Define whether a business objective is a label, instruction, measurable target, policy, campaign or workflow. Do not collapse these meanings.
6. Define ownership and source of truth for every field.
7. Record effective-from/effective-to dates where business meaning changes over time.
8. Keep user-entered values separate from canonical reference values when matching or normalization is uncertain.
9. Define validation invariants in the domain, not only in the UI.
10. Keep audit history sufficient to answer who changed what, when, why, and under which authorization.

## Workflow questions
- Is a manager creating a new SKU or selecting an existing master SKU?
- Can one SKU belong to multiple markets, categories, brands or store networks?
- Are changes immediately active or reviewed/approved?
- Can managers edit only their assigned stores/markets?
- Is bulk upload required? What file formats, sizes and validation feedback?
- What is the desired behaviour when two managers edit the same record?
- Are drafts visible to other managers?
- Are business objectives attached to a SKU, group, store, market, or effective-dated plan?
- Are downstream systems notified immediately or on publication?
- Must old values remain queryable for audit or historical analysis?

## Data ownership table
For each data element record:
- Business owner
- System of record
- Create/update authority
- Read consumers
- Validation owner
- Lifecycle/retention
- Sensitivity/classification
- Change notification mechanism

## Domain outputs
Produce:
- Glossary
- Capability map
- Context map
- Entity relationship diagram
- Aggregate boundaries and invariants
- Workflow state machines
- Data ownership matrix
- Open business-rule decisions

## Anti-patterns
- One service per table/entity
- One universal "metadata" JSON field for all domain concepts
- Shared database writes from multiple services
- Duplicating master data without ownership or reconciliation
- Treating tags, categories, markets and objectives as interchangeable strings
- Assuming SKU is globally unique without confirmation
