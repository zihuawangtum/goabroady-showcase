# Engineering notes

## Product and ownership

GoAbroady helps students discover programmes, assess fit and organise applications. I built the customer-facing web and mobile interfaces, the Flask backend, the assessment integration and the production deployment.

The [product walkthrough](goabroady-walkthrough.mp4) uses captures of the actual GoAbroady interface. Authenticated screens show fixture data. English captions explain each step.

## Production structure

```mermaid
flowchart TD
    Web["React website"] --> Nginx["Nginx · Alibaba Cloud ECS"]
    Mobile["Android · WeChat"] --> Nginx
    Nginx --> API["Flask API · Gunicorn"]
    API --> DB["PostgreSQL"]
    API --> Qwen["Qwen"]
    Jobs["Assessment worker · systemd"] --> DB
    Jobs --> Qwen
```

The Flask API supplies catalogue data, application workflows and assessment results. The assessment worker persists task state independently from a browser tab. Job creation uses a client request ID and a payload hash to catch incompatible reuse of an identifier.

## Catalogue and comparison

The comparison selection and the pagination snapshot solve different problems. The selection retains programme identifiers across navigation. The pagination snapshot restores the loaded pages and sort when a user returns from a detail page. The production-style sample retains the account-scoped behaviour and the expiry logic.

| Failure case | Handling in the sample |
| --- | --- |
| Token refresh | Stable account ownership preserves the selection. |
| Account switch | Ownership prevents another account’s comparison from loading. |
| Storage blocked | In-memory state keeps the current interaction usable. |
| Page fetched twice | The append operation deduplicates entries. |
| Cached catalogue goes stale | The short time-to-live expires stale snapshots. |

## AI recommendations and review

The original assessment component displays official programme links and a source link beside a deadline when present. Its Python normalisation code checks HTTPS, hostname and domain agreement before returning source metadata and deadline rows. These checks cover source provenance at the URL level. A plausible official URL still needs its page content reviewed against the specific programme, applicant group and intake.

For example, a source can state a 30 April deadline for international applicants and a 31 May deadline for domestic applicants. Quoting the second sentence accurately still leaves an incorrect claim if the summary assigns 31 May to international applicants. A useful review checks the claim and its scope against the passage. The [Python sample](source-validation.py) implements the existing URL and domain checks.

## Source samples

- [Catalogue state](catalog-state.ts) comes from GoAbroady’s React catalogue utility. Its [test file](catalog-state.test.mjs) uses a direct TypeScript import for this layout.
- [Source validation](source-validation.py) is an isolated extract of the assessment recommendation normaliser. The extract preserves the URL, domain and deadline functions. [Its tests](source-validation-test.py) use fictional programme sources and Python’s standard library.
- Both samples are runnable without connecting to the production API. The rest of the product is available through the live site and the product walkthrough.

