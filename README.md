# GoAbroady

I built and deployed GoAbroady, a study-abroad planning product that takes students from finding programmes to preparing an application. I owned the interface, APIs, AI integration, data layer, and production deployment.

[Live product](https://goabroady.com/) · [Programme catalogue](https://goabroady.com/programs) · [AI assessment](https://goabroady.com/assessment) · [English walkthrough (MP4)](goabroady-walkthrough.mp4)

## A student’s path through the product

| Discover | Compare | Assess | Apply |
| --- | --- | --- | --- |
| <img src="catalogue.png" width="210" alt="Programme catalogue with search and country filters"> | <img src="compare.png" width="210" alt="Programme comparison with tuition and requirements"> | <img src="assessment.png" width="210" alt="AI assessment overview with an estimate and confidence range"> | <img src="application.png" width="210" alt="Application workspace with stages and blockers"> |
| Browse programmes, filter by country and save a shortlist. | Compare duration, tuition and application requirements side by side. | Review an assessment with its estimated range, risks and next steps. | Track stages, missing documents and the next action. |

The screenshots are from the existing GoAbroady interface. The catalogue capture shows public programme listings. The comparison, assessment and application screens use test data. The assessment figures in the screenshot are sample values.

## Where to review the code

| Product behaviour | Implementation | Test |
| --- | --- | --- |
| Shortlist state survives token refresh, stays scoped to an account and restores loaded catalogue pages. | [TypeScript catalogue state](catalog-state.ts) | [Catalogue regression tests](catalog-state.test.mjs) |
| The assessment backend filters recommendation links and deadline sources against the programme domain. | [Python source and deadline checks](source-validation.py) | [Source validation tests](source-validation-test.py) |

Run the samples on Node.js 22.18+ and Python 3.10+.

```sh
node --test catalog-state.test.mjs
python source-validation-test.py
```

The samples run against local data and require no credentials.

## From interface to deployment

I built the React web application, the React and Capacitor Android client and the WeChat mini programme. The Flask API serves the catalogue and application workflows, PostgreSQL stores the application data, and Qwen powers AI features. I deployed the web and API on Alibaba Cloud ECS with Nginx, Gunicorn and systemd.

The assessment UI exposes the official programme page and the basis for deadlines. The backend checks source URLs and domains. Assessing whether a sentence actually supports a generated claim requires a separate content check. See [engineering notes](engineering-notes.md) for what the checks cover and where human review is needed.

