<img src="mark.svg" width="56" alt="STR Ops mark">

# STR Ops CRM

**Find the deal you forgot to follow up on.** A local-first CRM for people who sell, deliver the work and still have to remember who to call on Friday.

**[Try the live demo](https://nick12889.github.io/str-ops-crm/)** · **[Download the interactive demo](https://github.com/nick12889/str-ops-crm/raw/refs/heads/main/docs/index.html)** · [Quick start](#quick-start) · [Connect a model](#connect-a-model) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

![Fourteen-second walkthrough of finding an overdue deal, updating its stage, reviewing a draft and exporting a backup](docs/walkthrough.gif)

## The 60-second follow-up challenge

1. Open the [live demo](https://nick12889.github.io/str-ops-crm/) or download the ZIP and open **docs/index.html** in a browser. No sign-in or installation.
2. Open **Follow-ups**. Find the overdue opportunity at Harbour Goods.
3. Move it to **Demo** and give it a next action for tomorrow. Watch the due count drop.
4. Open **AI drafts**, choose Harbour Goods and see exactly which fields a model would receive.
5. Export the fictional workspace if you want to inspect the JSON format.

This demo runs in memory. Refresh to reset it. Use fictional information only. The downloadable demo makes no network requests and uses templates.

## Quick start

For a persistent sales desk, install [Node.js 24 LTS](https://nodejs.org/) and run these commands from the extracted repository.

```sh
node --version
npm start
```

Open [the local desk](http://127.0.0.1:3210). No package installation, account, hosted database or AI subscription is required. Start empty or load sample records. Stop the server with Ctrl+C.

| What you can do | Community edition 0.1 |
| --- | --- |
| Track the next step | Search, switch between board and list, set stages and review overdue tasks |
| Keep a sales record | One contact per opportunity, referral source, EUR values, notes and activity history |
| Put a contact on hold | Clear follow-ups and disable drafts for that record |
| Keep a portable backup | Export JSON, restore a validated backup and detect stale tabs |
| Prepare a follow-up | Local template or optional model with a request preview. No sending |

### Data and limits

This release is for one trusted user on a private machine. It binds to the loopback interface and has no authentication. Do not expose it through a proxy, tunnel or public server. It is not a shared team service. Use a protected device and account. The SQLite database and exported backups are plain data. Keep them out of source control. The local database is **data/desk.sqlite** by default. Set **STR_DATA_DIR** to use an absolute directory outside the checkout.

Use **Data & backup** before updating. Restore replaces the entire desk including contact holds. A hold is per record, not a global suppression list. History is editable through backups and is not an immutable audit log. The limits are 2,000 opportunities, 500 history entries per record and approximately 4 MiB per workspace. No telephony, automatic outreach, multi-user isolation or cloud sync is included.

## Connect a model

AI is optional. The local server supports an OpenAI-compatible chat completions endpoint. Set the following variables in your own process environment before starting the server. Keep credentials outside the repository. Never enter them in the browser or a GitHub issue.

| Variable | Purpose |
| --- | --- |
| LLM_BASE_URL | HTTPS provider base ending in /v1, or a local endpoint such as http://127.0.0.1:11434/v1 |
| LLM_MODEL | A chat model offered by that endpoint |
| LLM_API_KEY | Optional server-side provider credential |

The draft screen shows the stage and a fixed goal. After you confirm, those two fields and the standard writing prompt go to your selected endpoint. Contact details and notes are excluded. Your provider may charge for use. Drafts are never sent to customers. The local template works with AI disabled.

To experiment with a different agent, start at **draftInput** in [the model](src/model.mjs) and **makeDraft** in [the local server](server.mjs). Keep new tools opt-in and test them against fictional records.

## Build and test

```sh
npm run build
npm test
```

The build produces a self-contained HTML demo. Tests run on local fixtures with a mocked AI service. [Read the contribution guide](CONTRIBUTING.md) for starter tasks and release checks.

## Where to go next

STR Ops stands for Strategic Operations. The free CRM works independently. There are no tracking scripts or product integrations in this release.

| If your next task is to… | Explore |
| --- | --- |
| Turn an idea into a working business | [AI Venture Forge](https://aiventureforge.com/) |
| Develop an outreach plan | [Quiet Sales AI](https://quietsalesai.com/) |
| Plan content and partnerships | [Media Foundry AI](https://mediafoundryai.com/) |
| Improve search visibility | [Visibility Foundry AI](https://visibilityfoundryai.com/) |

These are separate products. Availability and access may differ. No CRM data is shared when you use STR Ops.

## Licence

[MIT](LICENSE). You can build a commercial fork. Keep the licence and copyright notice with substantial copies. If this desk helped you, a star or a small improvement helps another founder discover it.
