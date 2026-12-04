# Decisions: backend

The conventions live in [backend/docs/ARCHITECTURE.md](../../backend/docs/ARCHITECTURE.md) and the
common wire shapes in [docs/API.md](../API.md); this file keeps the decisions and what was refused.

## Use cases, validation and results

### Decision

- **CQRS with our own dispatcher**, in `Admin.SharedKernel`: it resolves the command's or query's
  handler and runs the validator first. Vertical slices organize the Application, inside the layers
  Domain → Application → Infrastructure → Api.
- **Expected failures are values.** The domain returns `DomainResult`; the Application, `Result`. Only
  the unexpected throws.

Command binding, one handler per operation, shape-only validators, `404`/`409` conflicts, error keys
and untracked reads are conventions of the [backend guide](../../backend/docs/ARCHITECTURE.md), §2 to
§6.

### Why

Proportional abstraction: the whole dispatcher fits in about a hundred lines, and the code reads as
explicit orchestration. The investment goes into the domain (aggregates, value objects, named
errors).

### Rejected

- **MediatR.** From version 13 it requires a commercial license above a revenue threshold; what is
  needed fits in our own dispatcher.
- **Validators with a repository for cross-aggregate rules**, with an anemic domain. It was tried and
  reverted: it hid I/O in validation and took the invariants out of the domain.
- **A loader shared between handlers.** It becomes an orchestration
  layer each feature tends to fatten; the repository already is that boundary.
- **Business exceptions and monadic helpers over `Result`.**
- **Messages derived from the database constraint's name.** The specific answer comes from the
  handler's pre-checks; a retry goes through them.
- **`<Feature>RuleBuilderExtensions` for shared rules.** It required deciding case by case what to
  extract; the domain's constants and codes already align the copies.
- **`GetForUpdateAsync` on the port.** It ties the Application to EF's loading strategy.
- **Navigations between aggregates** to ease responses: they couple two consistency boundaries.
- **Generic CRUD, a base handler, builder/factory classes and mapping libraries.** Structure without a
  problem asking for it; mapping is a `From<Entity>` method.
- **Performance mechanisms without a measured need.**
- **A registry of usage providers for tag deletion, or just a checklist.** A registry can be
  forgotten too and a checklist does not detect the forgotten relationship;
  `TagDeletionUsageCoverageTests` compares each foreign key to `Tag` with a deletion scenario.

## Domain modeling and API contracts

### Decision

- **A rich domain per aggregate.** Behavior with intent, children created only by their root,
  aggregates that reference each other by id, value objects for whatever has a format or a rule,
  soft delete as the only deletion and uniqueness decided by the database index. The rules are in
  the [backend guide](../../backend/docs/ARCHITECTURE.md), §3, §5 and §6.
- **An edit (`PUT`) replaces the whole record, children included.**
- **The Domain is organised by aggregate context, not by technical type.** Modules are named by the concept (`Tags`, `Services`, `Clients`, `Clients/Contacts`), as in Evans (modules by conceptual cohesion) and Vernon (modules named by the ubiquitous language), and mirror the Application features. A namespace per context keeps one import per context.

### Rejected

- **Root `Entities/` and `ValueObjects/` folders, and `Inputs/` or `Enums/` subfolders.** Grouping by technical type hides which types belong together, and folders for one or two files only add depth.
- **A `Deleted` status beside the soft delete.** Two sources of truth, and the status alone did not
  hide the row.
- **A contacts table with a discriminator.** Nullable columns that apply to only one kind.
- **Reserving a CPF forever**, even for deleted people. A product decision: deleting frees it.
- **Syncing children by id on edit.** It reconciles technical identity when the request already
  carries the whole desired state.
- **A value object for a set of options**, a converter registered per enum, `[JsonConverter]` in the
  domain and flag enums. Forgetting a registration failed silently, and flags accepted combinations.
- **A shared paging validator or a generic specification in the repository.** Each list has its own
  filters, and the port receives plain values.
- **A non-paged list mode**, refused by the owner.
- **Age on the wire.** It ties the answer to the day it was computed.
- **Masking the CPF**, the owner's decision.
- **`409` for a repeated action.** A second click would turn the state the user wanted into an error.
- **Tags as `uuid[]` in the people table.** PostgreSQL has no foreign key on an array element, and
  tenant ownership would live only in the application.
- **A direct navigation between `Client` or `Service` and `Tag` or `Category`.** It would load
  another root inside the aggregate. The listing loads the categories and the tags of the whole
  page in one query each and hands every service its own to the response.

## Service time, pricing and vocabulary

### Decision

- **Two value objects, named after what the owner says.** `ServiceDuration` is the "duração do
  atendimento" the patient sees (minimum, default and maximum); `ScheduleBuffer` is the "tempo de
  preparo" (`BeforeMinutes`) and the "intervalo" (`AfterMinutes`), which only block the
  professional's schedule. Both are object value objects, persisted as complex types, so the wire
  keeps them apart (`duration`, `scheduleBuffer`) and a patient-facing answer omits the second one.
- **One value object for pricing.** `Pricing` holds the price and the largest discount the owner
  allows ("precificação"), because what matters about them crosses both: the minimum price and
  whether a discount is allowed. It lives in `Admin.SharedKernel.ValueObjects` because any context
  that sells something needs the same rule; its messages name no entity. Its `Create` owns the scale
  (two decimals), the price ceiling and the 0 to 100 range; `MinimumPrice` rounds to whole centavos,
  away from zero, so no consumer picks its own rounding.
- **The rule that crosses them lives in `Service`**: the maximum duration plus both buffers does not
  exceed one day, with the named error `Service.BlockedTimeTooLong`. No value object holds a rule
  about another one.
- **`PatientGuidance` groups what the patient does before and after the procedure.** It is an
  object value object with two optional plain-text parts, `Before` and `After`, mirroring
  `ScheduleBuffer`; its `Create` owns the trim, the blank-as-null and the 1000-character limit of
  each part, so the rule exists once. An absent guidance is `PatientGuidance.None`.
- **`ReturnSuggestionDays` stays flat on `Service`.** It is a number with its own range and,
  later, its own use (a reminder); it does not belong to the text guidance.
- **A value object's column facets live in a mapping, in Infrastructure.** An object value
  object's parts are in an `IObjectValueObjectMapping<T>` (length, precision) and a string one's
  length is an `IStringValueObjectMapping<T>`. The kernel applies it wherever the value object is
  declared, so a new entity cannot forget it and the Domain stays free of persistence attributes.
- **A missing optional part on an edit clears it**, as in the rest of the API: `PUT` replaces the
  record.
- **Identifiers are English, one per concept, with no synonyms**: preço mínimo is
  `Pricing.MinimumPrice`, desconto máximo is `MaxDiscountPercentage`, preparo is `BeforeMinutes`,
  intervalo is `AfterMinutes`, "indisponível para agendamento" is `Status.Inactive`, orientações
  ao paciente is `PatientGuidance`, with `Before` (antes do procedimento) and `After` (depois), retorno
  sugerido is `ReturnSuggestionDays`.

### Rejected

- **One value object with the five times (`ServiceTiming`).** It keeps the cross rule in one place,
  but mixes what the patient sees with what only the agenda needs, so every public answer would
  have to project it.
- **Grouping instructions and return as "acompanhamento pós-atendimento".** It invented a concept
  to save parameters; no rule links the two.
- **Two loose text fields (`PreProcedureInstructions`, `PostProcedureInstructions`).** The same
  trim, blank and length rule would repeat in the entity and in both validators.
- **`[MaxLength]` or a precision attribute on the parts.** It puts a column detail in the Domain.
- **A mapping method each entity must call.** Nothing fails when an entity forgets it; the column
  silently loses its limit.
- **A structured list of recommendations (fasting, rest, and so on).** No consumer exists yet, and
  there is no scheduling to use the items.
- **`AgendaBuffer`.** In English "agenda" is a meeting's topic list, not a calendar: a false
  cognate. The word is `Schedule`.
- **`Money` and `Percentage` as separate value objects.** Neither has a rule worth a type on its
  own here, the kernel has no scalar decimal value object, and an object one would wrap a bare number
  (`price: { amount }`).
- **Keeping `DurationRange` as an unpersisted argument.** The entity broke it into three integers
  and lost the value; it was renamed because it is a duration, not only a range.

## Tenant-scoped sequential codes

### Decision

Sequence keys are the entity CLR type's simple name, scoped to the current tenant and the owning
service's schema. Renaming an entity must migrate its persisted sequence key to preserve continuity;
mapped entity types that need independent sequences must have distinct simple names. The increment
and the entity's save share a transaction, so a rejected creation does not consume a code.

## Dates and time zones

### Decision

- **A calendar date sent as an instant keeps the written day.** A date value object accepts
  `2015-03-10T23:59:59-03:00` as March 10, ignoring time and offset. The rest stays with the
  framework.
- **In the frontend, the order and format of typed and displayed dates follow the browser's
  language**; text and numbers follow pt-BR.

A rule that depends on the business's local day needs a new decision.

### Rejected

- **Converting the date in the frontend repository** and keeping the contract strict. The owner
  preferred relaxing the backend to changing the type generator.
- **Using the UTC day of the received instant.** The owner asked for the date as written.
- **Fixing the date order to pt-BR.** A user with the browser in another language reads and types in
  their own order.

## Appointments

### Decision
- **Booking never blocks on overlap.** `GET /appointments/overlaps` is the warning; the owner decides.
  `EndsAt` (`StartsAt` plus the service default duration; its min/max range is not kept) is stored;
  the blocked window (preparation and interval included) is computed from `StartsAt`, `EndsAt` and the
  frozen buffer, not stored, and compared half-open.
  compared half-open.
- **Booking and deletion are not serialized.** A person or service can be deleted after a booking
  read it and before the booking commits, leaving an appointment for a hidden record: its GET answers
  NotFound and the overlap check skips it. Deletion is rare and already refused when appointments
  exist, so the window is accepted as known debt. If it starts to matter, give `Client` a `Version`
  mapped to `xmin` (as `Service` has) and touch both rows on booking.

### Rejected

- **A row lock per booking and deletion** (`FOR SHARE` / `FOR UPDATE`): proven against the race, but
  manual SQL and a port for a case the owner judged too rare to carry.
