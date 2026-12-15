# AKILI STORE — Master Decision Register

15 Desemba 2026 | 20 approved groups | 405 recorded selections (including UI-01 model choice).

Source: explicit owner choices in conversation; UI-01 and UI-02 interpreted using retained prior summary. Raw key/value is authoritative, not a claim of implementation. UI-01 uses normalized key model. UI-02 uses original letter selections. Each row is approved for design, pending implementation and validation. See Master Blueprint for meaning and implementation context.

## UI-01 — Platform Identity

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-01.01 | model | C | Hybrid Experience — reader-first digital bookstore, Author Business OS kwa waandishi, Admin management. |

Raw selection:
```json
{
  "model": "C"
}
```

## UI-02 — Design System

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-02.01 | palette | A | Red #D92332, navy #08152F, white #FFFFFF, light gray #F5F6F8 |
| UI-02.02 | background | A | White/light gray |
| UI-02.03 | font | A | DM Sans |
| UI-02.04 | style | C | Minimal Editorial storefront + Professional SaaS |
| UI-02.05 | radius | B | 8–12px |
| UI-02.06 | density | C | Adaptive spacing |
| UI-02.07 | icons | A | Outline |
| UI-02.08 | theme | C | Light default, Dark na System |
| UI-02.09 | buttons | A | Primary, secondary na destructive |
| UI-02.10 | motion | B | Animations nyingi; respect reduced motion |

Raw selection:
```json
{
  "palette": "A",
  "background": "A",
  "font": "A",
  "style": "C",
  "radius": "B",
  "density": "C",
  "icons": "A",
  "theme": "C",
  "buttons": "A",
  "motion": "B"
}
```

## UI-03 — Navigation & Menu

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-03.01 | public | minimal | See blueprint |
| UI-03.02 | mobile | bottom | See blueprint |
| UI-03.03 | book | focused | See blueprint |
| UI-03.04 | account | switcher | See blueprint |
| UI-03.05 | author | sidebar | See blueprint |
| UI-03.06 | admin | grouped | See blueprint |
| UI-03.07 | affiliate | separate | See blueprint |
| UI-03.08 | notifications | global | See blueprint |
| UI-03.09 | search | global | See blueprint |
| UI-03.10 | labels | sw | See blueprint |

Raw selection:
```json
{
  "public": "minimal",
  "mobile": "bottom",
  "book": "focused",
  "account": "switcher",
  "author": "sidebar",
  "admin": "grouped",
  "affiliate": "separate",
  "notifications": "global",
  "search": "global",
  "labels": "sw"
}
```

## UI-04 — Homepage

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-04.01 | layout | hybrid | See blueprint |
| UI-04.02 | hero | none | See blueprint |
| UI-04.03 | carousel | none | See blueprint |
| UI-04.04 | catalog | all | See blueprint |
| UI-04.05 | categories | chips | See blueprint |
| UI-04.06 | featured | optional | See blueprint |
| UI-04.07 | authors | yes | See blueprint |
| UI-04.08 | personalization | adaptive | See blueprint |
| UI-04.09 | cta | buy | See blueprint |
| UI-04.10 | signup | optional | See blueprint |
| UI-04.11 | footer | minimal | See blueprint |

Raw selection:
```json
{
  "layout": "hybrid",
  "hero": "none",
  "carousel": "none",
  "catalog": "all",
  "categories": "chips",
  "featured": "optional",
  "authors": "yes",
  "personalization": "adaptive",
  "cta": "buy",
  "signup": "optional",
  "footer": "minimal"
}
```

## UI-05 — Book Catalog

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-05.01 | layout | grid | See blueprint |
| UI-05.02 | columns | responsive | See blueprint |
| UI-05.03 | search | instant | See blueprint |
| UI-05.04 | scope | extended | See blueprint |
| UI-05.05 | categories | hybrid | See blueprint |
| UI-05.06 | filters | extended | See blueprint |
| UI-05.07 | mobileFilters | inline | See blueprint |
| UI-05.08 | sort | adaptive | See blueprint |
| UI-05.09 | pagination | infinite | See blueprint |
| UI-05.10 | state | preserve | See blueprint |
| UI-05.11 | results | show | See blueprint |
| UI-05.12 | empty | helpful | See blueprint |

Raw selection:
```json
{
  "layout": "grid",
  "columns": "responsive",
  "search": "instant",
  "scope": "extended",
  "categories": "hybrid",
  "filters": "extended",
  "mobileFilters": "inline",
  "sort": "adaptive",
  "pagination": "infinite",
  "state": "preserve",
  "results": "show",
  "empty": "helpful"
}
```

## UI-06 — Book Cards

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-06.01 | style | editorial | See blueprint |
| UI-06.02 | cover | portrait | See blueprint |
| UI-06.03 | fit | contain | See blueprint |
| UI-06.04 | title | full | See blueprint |
| UI-06.05 | author | plain | See blueprint |
| UI-06.06 | category | show | See blueprint |
| UI-06.07 | price | prominent | See blueprint |
| UI-06.08 | rating | verified | See blueprint |
| UI-06.09 | cta | full | See blueprint |
| UI-06.10 | preview | conditional | See blueprint |
| UI-06.11 | wishlist | none | See blueprint |
| UI-06.12 | badges | conditional | See blueprint |
| UI-06.13 | interaction | details | See blueprint |
| UI-06.14 | height | equal | See blueprint |
| UI-06.15 | loading | skeleton | See blueprint |

Raw selection:
```json
{
  "style": "editorial",
  "cover": "portrait",
  "fit": "contain",
  "title": "full",
  "author": "plain",
  "category": "show",
  "price": "prominent",
  "rating": "verified",
  "cta": "full",
  "preview": "conditional",
  "wishlist": "none",
  "badges": "conditional",
  "interaction": "details",
  "height": "equal",
  "loading": "skeleton"
}
```

## UI-07 — Book Details

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-07.01 | layout | hybrid | See blueprint |
| UI-07.02 | header | minimal | See blueprint |
| UI-07.03 | cover | adaptive | See blueprint |
| UI-07.04 | headline | custom | See blueprint |
| UI-07.05 | description | rich | See blueprint |
| UI-07.06 | benefits | optional | See blueprint |
| UI-07.07 | contents | optional | See blueprint |
| UI-07.08 | preview | adaptive | See blueprint |
| UI-07.09 | metadata | full | See blueprint |
| UI-07.10 | author | profile | See blueprint |
| UI-07.11 | reviews | buyers | See blueprint |
| UI-07.12 | faq | hybrid | See blueprint |
| UI-07.13 | cta | sticky | See blueprint |
| UI-07.14 | checkout | page | See blueprint |
| UI-07.15 | owned | both | See blueprint |
| UI-07.16 | share | social | See blueprint |
| UI-07.17 | related | both | See blueprint |
| UI-07.18 | sections | hybrid | See blueprint |
| UI-07.19 | editor | hybrid | See blueprint |

Raw selection:
```json
{
  "layout": "hybrid",
  "header": "minimal",
  "cover": "adaptive",
  "headline": "custom",
  "description": "rich",
  "benefits": "optional",
  "contents": "optional",
  "preview": "adaptive",
  "metadata": "full",
  "author": "profile",
  "reviews": "buyers",
  "faq": "hybrid",
  "cta": "sticky",
  "checkout": "page",
  "owned": "both",
  "share": "social",
  "related": "both",
  "sections": "hybrid",
  "editor": "hybrid"
}
```

## UI-08 — Author Storefront

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-08.01 | model | brand | See blueprint |
| UI-08.02 | url | slug | See blueprint |
| UI-08.03 | branding | custom | See blueprint |
| UI-08.04 | banner | optional | See blueprint |
| UI-08.05 | profile | adaptive | See blueprint |
| UI-08.06 | verification | admin | See blueprint |
| UI-08.07 | navigation | adaptive | See blueprint |
| UI-08.08 | catalog | all | See blueprint |
| UI-08.09 | featured | manual | See blueprint |
| UI-08.10 | search | adaptive | See blueprint |
| UI-08.11 | contact | none | See blueprint |
| UI-08.12 | statistics | books | See blueprint |
| UI-08.13 | offers | optional | See blueprint |
| UI-08.14 | seo | hybrid | See blueprint |
| UI-08.15 | sharing | qr | See blueprint |
| UI-08.16 | tracking | both | See blueprint |
| UI-08.17 | editing | hybrid | See blueprint |
| UI-08.18 | approval | risk | See blueprint |
| UI-08.19 | footer | powered | See blueprint |
| UI-08.20 | unavailable | adaptive | See blueprint |

Raw selection:
```json
{
  "model": "brand",
  "url": "slug",
  "branding": "custom",
  "banner": "optional",
  "profile": "adaptive",
  "verification": "admin",
  "navigation": "adaptive",
  "catalog": "all",
  "featured": "manual",
  "search": "adaptive",
  "contact": "none",
  "statistics": "books",
  "offers": "optional",
  "seo": "hybrid",
  "sharing": "qr",
  "tracking": "both",
  "editing": "hybrid",
  "approval": "risk",
  "footer": "powered",
  "unavailable": "adaptive"
}
```

## UI-09 — Checkout & Payments

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-09.01 | layout | steps | See blueprint |
| UI-09.02 | account | both | See blueprint |
| UI-09.03 | identity | adaptive | See blueprint |
| UI-09.04 | fields | adaptive | See blueprint |
| UI-09.05 | methods | mobile | See blueprint |
| UI-09.06 | provider | fallback | See blueprint |
| UI-09.07 | network | auto | See blueprint |
| UI-09.08 | summary | full | See blueprint |
| UI-09.09 | discount | none | See blueprint |
| UI-09.10 | button | amount | See blueprint |
| UI-09.11 | pending | adaptive | See blueprint |
| UI-09.12 | resume | resume | See blueprint |
| UI-09.13 | retry | both | See blueprint |
| UI-09.14 | success | reader | See blueprint |
| UI-09.15 | receipt | both | See blueprint |
| UI-09.16 | notifications | adaptive | See blueprint |
| UI-09.17 | support | both | See blueprint |
| UI-09.18 | consent | explicit | See blueprint |
| UI-09.19 | navigation | focused | See blueprint |
| UI-09.20 | tracking | both | See blueprint |

Raw selection:
```json
{
  "layout": "steps",
  "account": "both",
  "identity": "adaptive",
  "fields": "adaptive",
  "methods": "mobile",
  "provider": "fallback",
  "network": "auto",
  "summary": "full",
  "discount": "none",
  "button": "amount",
  "pending": "adaptive",
  "resume": "resume",
  "retry": "both",
  "success": "reader",
  "receipt": "both",
  "notifications": "adaptive",
  "support": "both",
  "consent": "explicit",
  "navigation": "focused",
  "tracking": "both"
}
```

## UI-10 — My Library

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-10.01 | layout | hybrid | See blueprint |
| UI-10.02 | view | switchable | See blueprint |
| UI-10.03 | continue | single | See blueprint |
| UI-10.04 | progress | both | See blueprint |
| UI-10.05 | sync | hybrid | See blueprint |
| UI-10.06 | filters | status | See blueprint |
| UI-10.07 | search | adaptive | See blueprint |
| UI-10.08 | sort | adaptive | See blueprint |
| UI-10.09 | card | reading | See blueprint |
| UI-10.10 | cta | adaptive | See blueprint |
| UI-10.11 | download | menu | See blueprint |
| UI-10.12 | offline | download | See blueprint |
| UI-10.13 | bookmarks | reader | See blueprint |
| UI-10.14 | collections | none | See blueprint |
| UI-10.15 | archive | archive | See blueprint |
| UI-10.16 | history | both | See blueprint |
| UI-10.17 | statistics | minimal | See blueprint |
| UI-10.18 | completion | hybrid | See blueprint |
| UI-10.19 | updates | both | See blueprint |
| UI-10.20 | guest | both | See blueprint |
| UI-10.21 | empty | both | See blueprint |
| UI-10.22 | mobile | bottom | See blueprint |

Raw selection:
```json
{
  "layout": "hybrid",
  "view": "switchable",
  "continue": "single",
  "progress": "both",
  "sync": "hybrid",
  "filters": "status",
  "search": "adaptive",
  "sort": "adaptive",
  "card": "reading",
  "cta": "adaptive",
  "download": "menu",
  "offline": "download",
  "bookmarks": "reader",
  "collections": "none",
  "archive": "archive",
  "history": "both",
  "statistics": "minimal",
  "completion": "hybrid",
  "updates": "both",
  "guest": "both",
  "empty": "both",
  "mobile": "bottom"
}
```

## UI-11 — PDF Reader

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-11.01 | layout | adaptive | See blueprint |
| UI-11.02 | navigation | both | See blueprint |
| UI-11.03 | toolbar | adaptive | See blueprint |
| UI-11.04 | themes | all | See blueprint |
| UI-11.05 | zoom | both | See blueprint |
| UI-11.06 | orientation | adaptive | See blueprint |
| UI-11.07 | desktop | switchable | See blueprint |
| UI-11.08 | progress | both | See blueprint |
| UI-11.09 | resume | auto | See blueprint |
| UI-11.10 | toc | adaptive | See blueprint |
| UI-11.11 | search | text | See blueprint |
| UI-11.12 | jump | both | See blueprint |
| UI-11.13 | bookmarks | named | See blueprint |
| UI-11.14 | highlights | enabled | See blueprint |
| UI-11.15 | notes | private | See blueprint |
| UI-11.16 | tts | device | See blueprint |
| UI-11.17 | download | menu | See blueprint |
| UI-11.18 | watermark | optional | See blueprint |
| UI-11.19 | preview | adaptive | See blueprint |
| UI-11.20 | loading | adaptive | See blueprint |
| UI-11.21 | connection | both | See blueprint |
| UI-11.22 | completion | adaptive | See blueprint |
| UI-11.23 | exit | adaptive | See blueprint |
| UI-11.24 | accessibility | extended | See blueprint |

Raw selection:
```json
{
  "layout": "adaptive",
  "navigation": "both",
  "toolbar": "adaptive",
  "themes": "all",
  "zoom": "both",
  "orientation": "adaptive",
  "desktop": "switchable",
  "progress": "both",
  "resume": "auto",
  "toc": "adaptive",
  "search": "text",
  "jump": "both",
  "bookmarks": "named",
  "highlights": "enabled",
  "notes": "private",
  "tts": "device",
  "download": "menu",
  "watermark": "optional",
  "preview": "adaptive",
  "loading": "adaptive",
  "connection": "both",
  "completion": "adaptive",
  "exit": "adaptive",
  "accessibility": "extended"
}
```

## UI-12 — Login & Registration

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-12.01 | layout | hybrid | See blueprint |
| UI-12.02 | account | unified | See blueprint |
| UI-12.03 | entry | unified | See blueprint |
| UI-12.04 | identity | both | See blueprint |
| UI-12.05 | google | enabled | See blueprint |
| UI-12.06 | password | optional | See blueprint |
| UI-12.07 | verification | adaptive | See blueprint |
| UI-12.08 | otp | adaptive | See blueprint |
| UI-12.09 | registration | progressive | See blueprint |
| UI-12.10 | guest | checkout | See blueprint |
| UI-12.11 | purchases | both | See blueprint |
| UI-12.12 | linking | verified | See blueprint |
| UI-12.13 | authors | invite | See blueprint |
| UI-12.14 | kyc | progressive | See blueprint |
| UI-12.15 | roles | automatic | See blueprint |
| UI-12.16 | destination | adaptive | See blueprint |
| UI-12.17 | recovery | both | See blueprint |
| UI-12.18 | mfa | risk | See blueprint |
| UI-12.19 | sessions | adaptive | See blueprint |
| UI-12.20 | devices | full | See blueprint |
| UI-12.21 | consent | explicit | See blueprint |
| UI-12.22 | notifications | extended | See blueprint |
| UI-12.23 | language | adaptive | See blueprint |
| UI-12.24 | deletion | both | See blueprint |

Raw selection:
```json
{
  "layout": "hybrid",
  "account": "unified",
  "entry": "unified",
  "identity": "both",
  "google": "enabled",
  "password": "optional",
  "verification": "adaptive",
  "otp": "adaptive",
  "registration": "progressive",
  "guest": "checkout",
  "purchases": "both",
  "linking": "verified",
  "authors": "invite",
  "kyc": "progressive",
  "roles": "automatic",
  "destination": "adaptive",
  "recovery": "both",
  "mfa": "risk",
  "sessions": "adaptive",
  "devices": "full",
  "consent": "explicit",
  "notifications": "extended",
  "language": "adaptive",
  "deletion": "both"
}
```

## UI-13 — Author Dashboard

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-13.01 | layout | adaptive | See blueprint |
| UI-13.02 | navigation | collapsible | See blueprint |
| UI-13.03 | mobile | hybrid | See blueprint |
| UI-13.04 | welcome | adaptive | See blueprint |
| UI-13.05 | kpis | adaptive | See blueprint |
| UI-13.06 | period | custom | See blueprint |
| UI-13.07 | wallet | adaptive | See blueprint |
| UI-13.08 | chart | switchable | See blueprint |
| UI-13.09 | books | both | See blueprint |
| UI-13.10 | quick | adaptive | See blueprint |
| UI-13.11 | activity | adaptive | See blueprint |
| UI-13.12 | attention | enabled | See blueprint |
| UI-13.13 | onboarding | hybrid | See blueprint |
| UI-13.14 | growth | hybrid | See blueprint |
| UI-13.15 | store | adaptive | See blueprint |
| UI-13.16 | customers | adaptive | See blueprint |
| UI-13.17 | marketing | adaptive | See blueprint |
| UI-13.18 | notifications | dashboard | See blueprint |
| UI-13.19 | report | both | See blueprint |
| UI-13.20 | customization | adaptive | See blueprint |
| UI-13.21 | refresh | adaptive | See blueprint |
| UI-13.22 | money | detailed | See blueprint |
| UI-13.23 | empty | guided | See blueprint |
| UI-13.24 | performance | adaptive | See blueprint |
| UI-13.25 | support | contextual | See blueprint |

Raw selection:
```json
{
  "layout": "adaptive",
  "navigation": "collapsible",
  "mobile": "hybrid",
  "welcome": "adaptive",
  "kpis": "adaptive",
  "period": "custom",
  "wallet": "adaptive",
  "chart": "switchable",
  "books": "both",
  "quick": "adaptive",
  "activity": "adaptive",
  "attention": "enabled",
  "onboarding": "hybrid",
  "growth": "hybrid",
  "store": "adaptive",
  "customers": "adaptive",
  "marketing": "adaptive",
  "notifications": "dashboard",
  "report": "both",
  "customization": "adaptive",
  "refresh": "adaptive",
  "money": "detailed",
  "empty": "guided",
  "performance": "adaptive",
  "support": "contextual"
}
```

## UI-14 — Book Editor

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-14.01 | layout | unified | See blueprint |
| UI-14.02 | entry | adaptive | See blueprint |
| UI-14.03 | sections | adaptive | See blueprint |
| UI-14.04 | saving | both | See blueprint |
| UI-14.05 | preview | adaptive | See blueprint |
| UI-14.06 | required | adaptive | See blueprint |
| UI-14.07 | cover | editor | See blueprint |
| UI-14.08 | media | optional | See blueprint |
| UI-14.09 | pdf | adaptive | See blueprint |
| UI-14.10 | sample | both | See blueprint |
| UI-14.11 | description | blocks | See blueprint |
| UI-14.12 | salespage | hybrid | See blueprint |
| UI-14.13 | price | adaptive | See blueprint |
| UI-14.14 | category | hybrid | See blueprint |
| UI-14.15 | seo | hybrid | See blueprint |
| UI-14.16 | slug | editable | See blueprint |
| UI-14.17 | permission | author | See blueprint |
| UI-14.18 | validation | both | See blueprint |
| UI-14.19 | publishing | review | See blueprint |
| UI-14.20 | editing | versioned | See blueprint |
| UI-14.21 | versions | rollback | See blueprint |
| UI-14.22 | replacement | adaptive | See blueprint |
| UI-14.23 | unpublish | archive | See blueprint |
| UI-14.24 | duplication | enabled | See blueprint |
| UI-14.25 | recovery | hybrid | See blueprint |
| UI-14.26 | feedback | both | See blueprint |
| UI-14.27 | mobile | adaptive | See blueprint |
| UI-14.28 | support | adaptive | See blueprint |

Raw selection:
```json
{
  "layout": "unified",
  "entry": "adaptive",
  "sections": "adaptive",
  "saving": "both",
  "preview": "adaptive",
  "required": "adaptive",
  "cover": "editor",
  "media": "optional",
  "pdf": "adaptive",
  "sample": "both",
  "description": "blocks",
  "salespage": "hybrid",
  "price": "adaptive",
  "category": "hybrid",
  "seo": "hybrid",
  "slug": "editable",
  "permission": "author",
  "validation": "both",
  "publishing": "review",
  "editing": "versioned",
  "versions": "rollback",
  "replacement": "adaptive",
  "unpublish": "archive",
  "duplication": "enabled",
  "recovery": "hybrid",
  "feedback": "both",
  "mobile": "adaptive",
  "support": "adaptive"
}
```

## UI-15 — Sales Analytics

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-15.01 | layout | adaptive | See blueprint |
| UI-15.02 | metrics | adaptive | See blueprint |
| UI-15.03 | period | custom | See blueprint |
| UI-15.04 | comparison | both | See blueprint |
| UI-15.05 | charts | adaptive | See blueprint |
| UI-15.06 | book | both | See blueprint |
| UI-15.07 | customers | adaptive | See blueprint |
| UI-15.08 | traffic | adaptive | See blueprint |
| UI-15.09 | funnel | adaptive | See blueprint |
| UI-15.10 | attribution | both | See blueprint |
| UI-15.11 | campaign | both | See blueprint |
| UI-15.12 | meta | both | See blueprint |
| UI-15.13 | google | both | See blueprint |
| UI-15.14 | affiliate | adaptive | See blueprint |
| UI-15.15 | roas | both | See blueprint |
| UI-15.16 | recommendations | hybrid | See blueprint |
| UI-15.17 | events | adaptive | See blueprint |
| UI-15.18 | refunds | both | See blueprint |
| UI-15.19 | refresh | adaptive | See blueprint |
| UI-15.20 | export | both | See blueprint |
| UI-15.21 | reports | both | See blueprint |
| UI-15.22 | alerts | adaptive | See blueprint |
| UI-15.23 | privacy | controlled | See blueprint |
| UI-15.24 | empty | guided | See blueprint |
| UI-15.25 | mobile | adaptive | See blueprint |
| UI-15.26 | definitions | both | See blueprint |

Raw selection:
```json
{
  "layout": "adaptive",
  "metrics": "adaptive",
  "period": "custom",
  "comparison": "both",
  "charts": "adaptive",
  "book": "both",
  "customers": "adaptive",
  "traffic": "adaptive",
  "funnel": "adaptive",
  "attribution": "both",
  "campaign": "both",
  "meta": "both",
  "google": "both",
  "affiliate": "adaptive",
  "roas": "both",
  "recommendations": "hybrid",
  "events": "adaptive",
  "refunds": "both",
  "refresh": "adaptive",
  "export": "both",
  "reports": "both",
  "alerts": "adaptive",
  "privacy": "controlled",
  "empty": "guided",
  "mobile": "adaptive",
  "definitions": "both"
}
```

## UI-16 — Wallet & Withdrawals

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-16.01 | layout | adaptive | See blueprint |
| UI-16.02 | balances | adaptive | See blueprint |
| UI-16.03 | visibility | switchable | See blueprint |
| UI-16.04 | minimum | existing | See blueprint |
| UI-16.05 | fee | existing | See blueprint |
| UI-16.06 | deduction | existing | See blueprint |
| UI-16.07 | flow | adaptive | See blueprint |
| UI-16.08 | processing | risk | See blueprint |
| UI-16.09 | methods | mobile | See blueprint |
| UI-16.10 | destination | single | See blueprint |
| UI-16.11 | verification | strict | See blueprint |
| UI-16.12 | confirmation | risk | See blueprint |
| UI-16.13 | schedule | manual | See blueprint |
| UI-16.14 | limits | adaptive | See blueprint |
| UI-16.15 | history | full | See blueprint |
| UI-16.16 | details | full | See blueprint |
| UI-16.17 | status | both | See blueprint |
| UI-16.18 | notifications | adaptive | See blueprint |
| UI-16.19 | receipt | both | See blueprint |
| UI-16.20 | failure | adaptive | See blueprint |
| UI-16.21 | reconciliation | hybrid | See blueprint |
| UI-16.22 | reports | both | See blueprint |
| UI-16.23 | support | both | See blueprint |
| UI-16.24 | empty | guided | See blueprint |
| UI-16.25 | mobile | adaptive | See blueprint |

Raw selection:
```json
{
  "layout": "adaptive",
  "balances": "adaptive",
  "visibility": "switchable",
  "minimum": "existing",
  "fee": "existing",
  "deduction": "existing",
  "flow": "adaptive",
  "processing": "risk",
  "methods": "mobile",
  "destination": "single",
  "verification": "strict",
  "confirmation": "risk",
  "schedule": "manual",
  "limits": "adaptive",
  "history": "full",
  "details": "full",
  "status": "both",
  "notifications": "adaptive",
  "receipt": "both",
  "failure": "adaptive",
  "reconciliation": "hybrid",
  "reports": "both",
  "support": "both",
  "empty": "guided",
  "mobile": "adaptive"
}
```

## UI-17 — CRM & Marketing

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-17.01 | layout | unified | See blueprint |
| UI-17.02 | architecture | connected | See blueprint |
| UI-17.03 | customers | both | See blueprint |
| UI-17.04 | profile | adaptive | See blueprint |
| UI-17.05 | contact | controlled | See blueprint |
| UI-17.06 | segmentation | both | See blueprint |
| UI-17.07 | tags | enabled | See blueprint |
| UI-17.08 | notes | private | See blueprint |
| UI-17.09 | export | both | See blueprint |
| UI-17.10 | campaigns | adaptive | See blueprint |
| UI-17.11 | links | full | See blueprint |
| UI-17.12 | channels | adaptive | See blueprint |
| UI-17.13 | email | adaptive | See blueprint |
| UI-17.14 | whatsapp | both | See blueprint |
| UI-17.15 | automation | hybrid | See blueprint |
| UI-17.16 | approval | risk | See blueprint |
| UI-17.17 | consent | strict | See blueprint |
| UI-17.18 | promotions | both | See blueprint |
| UI-17.19 | content | hybrid | See blueprint |
| UI-17.20 | integrations | both | See blueprint |
| UI-17.21 | budget | tracking | See blueprint |
| UI-17.22 | retargeting | consent | See blueprint |
| UI-17.23 | limits | adaptive | See blueprint |
| UI-17.24 | reports | both | See blueprint |
| UI-17.25 | mobile | adaptive | See blueprint |
| UI-17.26 | cost | approval | See blueprint |
| UI-17.27 | empty | guided | See blueprint |

Raw selection:
```json
{
  "layout": "unified",
  "architecture": "connected",
  "customers": "both",
  "profile": "adaptive",
  "contact": "controlled",
  "segmentation": "both",
  "tags": "enabled",
  "notes": "private",
  "export": "both",
  "campaigns": "adaptive",
  "links": "full",
  "channels": "adaptive",
  "email": "adaptive",
  "whatsapp": "both",
  "automation": "hybrid",
  "approval": "risk",
  "consent": "strict",
  "promotions": "both",
  "content": "hybrid",
  "integrations": "both",
  "budget": "tracking",
  "retargeting": "consent",
  "limits": "adaptive",
  "reports": "both",
  "mobile": "adaptive",
  "cost": "approval",
  "empty": "guided"
}
```

## UI-18 — Affiliate Dashboard

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-18.01 | layout | adaptive | See blueprint |
| UI-18.02 | workspace | separate | See blueprint |
| UI-18.03 | registration | approval | See blueprint |
| UI-18.04 | onboarding | guided | See blueprint |
| UI-18.05 | program | granular | See blueprint |
| UI-18.06 | catalog | adaptive | See blueprint |
| UI-18.07 | commission | existing | See blueprint |
| UI-18.08 | calculator | both | See blueprint |
| UI-18.09 | links | all | See blueprint |
| UI-18.10 | sharing | full | See blueprint |
| UI-18.11 | campaigns | multiple | See blueprint |
| UI-18.12 | attribution | existing | See blueprint |
| UI-18.13 | window | existing | See blueprint |
| UI-18.14 | assets | hybrid | See blueprint |
| UI-18.15 | analytics | adaptive | See blueprint |
| UI-18.16 | wallet | separate | See blueprint |
| UI-18.17 | payout | risk | See blueprint |
| UI-18.18 | fees | existing | See blueprint |
| UI-18.19 | leaderboard | both | See blueprint |
| UI-18.20 | ranking | sales | See blueprint |
| UI-18.21 | notifications | adaptive | See blueprint |
| UI-18.22 | training | extended | See blueprint |
| UI-18.23 | fraud | hybrid | See blueprint |
| UI-18.24 | privacy | aggregate | See blueprint |
| UI-18.25 | reports | export | See blueprint |
| UI-18.26 | mobile | hybrid | See blueprint |
| UI-18.27 | disabled | adaptive | See blueprint |
| UI-18.28 | empty | guided | See blueprint |

Raw selection:
```json
{
  "layout": "adaptive",
  "workspace": "separate",
  "registration": "approval",
  "onboarding": "guided",
  "program": "granular",
  "catalog": "adaptive",
  "commission": "existing",
  "calculator": "both",
  "links": "all",
  "sharing": "full",
  "campaigns": "multiple",
  "attribution": "existing",
  "window": "existing",
  "assets": "hybrid",
  "analytics": "adaptive",
  "wallet": "separate",
  "payout": "risk",
  "fees": "existing",
  "leaderboard": "both",
  "ranking": "sales",
  "notifications": "adaptive",
  "training": "extended",
  "fraud": "hybrid",
  "privacy": "aggregate",
  "reports": "export",
  "mobile": "hybrid",
  "disabled": "adaptive",
  "empty": "guided"
}
```

## UI-19 — Admin Dashboard

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-19.01 | layout | central | See blueprint |
| UI-19.02 | navigation | adaptive | See blueprint |
| UI-19.03 | roles | adaptive | See blueprint |
| UI-19.04 | permissions | granular | See blueprint |
| UI-19.05 | overview | adaptive | See blueprint |
| UI-19.06 | approvals | central | See blueprint |
| UI-19.07 | authors | full | See blueprint |
| UI-19.08 | books | advanced | See blueprint |
| UI-19.09 | users | controlled | See blueprint |
| UI-19.10 | finance | full | See blueprint |
| UI-19.11 | withdrawals | risk | See blueprint |
| UI-19.12 | refunds | workflow | See blueprint |
| UI-19.13 | affiliate | full | See blueprint |
| UI-19.14 | storefront | full | See blueprint |
| UI-19.15 | support | ticketing | See blueprint |
| UI-19.16 | notifications | priority | See blueprint |
| UI-19.17 | audit | full | See blueprint |
| UI-19.18 | security | full | See blueprint |
| UI-19.19 | integrations | controlled | See blueprint |
| UI-19.20 | health | advanced | See blueprint |
| UI-19.21 | features | granular | See blueprint |
| UI-19.22 | data | guided | See blueprint |
| UI-19.23 | privacy | controlled | See blueprint |
| UI-19.24 | reports | both | See blueprint |
| UI-19.25 | automation | hybrid | See blueprint |
| UI-19.26 | approval | risk | See blueprint |
| UI-19.27 | emergency | controlled | See blueprint |
| UI-19.28 | mobile | adaptive | See blueprint |
| UI-19.29 | cost | governed | See blueprint |

Raw selection:
```json
{
  "layout": "central",
  "navigation": "adaptive",
  "roles": "adaptive",
  "permissions": "granular",
  "overview": "adaptive",
  "approvals": "central",
  "authors": "full",
  "books": "advanced",
  "users": "controlled",
  "finance": "full",
  "withdrawals": "risk",
  "refunds": "workflow",
  "affiliate": "full",
  "storefront": "full",
  "support": "ticketing",
  "notifications": "priority",
  "audit": "full",
  "security": "full",
  "integrations": "controlled",
  "health": "advanced",
  "features": "granular",
  "data": "guided",
  "privacy": "controlled",
  "reports": "both",
  "automation": "hybrid",
  "approval": "risk",
  "emergency": "controlled",
  "mobile": "adaptive",
  "cost": "governed"
}
```

## UI-20 — Mobile UX & Accessibility

| ID | Key | Approved value | Notes |
|---|---|---|---|
| UI-20.01 | platform | adaptive | See blueprint |
| UI-20.02 | design | adaptive | See blueprint |
| UI-20.03 | navigation | role | See blueprint |
| UI-20.04 | breakpoints | adaptive | See blueprint |
| UI-20.05 | installation | optional | See blueprint |
| UI-20.06 | offline | adaptive | See blueprint |
| UI-20.07 | network | adaptive | See blueprint |
| UI-20.08 | data | both | See blueprint |
| UI-20.09 | touch | accessible | See blueprint |
| UI-20.10 | typography | adaptive | See blueprint |
| UI-20.11 | theme | system | See blueprint |
| UI-20.12 | contrast | extended | See blueprint |
| UI-20.13 | motion | adaptive | See blueprint |
| UI-20.14 | screenreader | full | See blueprint |
| UI-20.15 | keyboard | full | See blueprint |
| UI-20.16 | forms | adaptive | See blueprint |
| UI-20.17 | errors | guided | See blueprint |
| UI-20.18 | loading | adaptive | See blueprint |
| UI-20.19 | tables | adaptive | See blueprint |
| UI-20.20 | payments | adaptive | See blueprint |
| UI-20.21 | editor | full | See blueprint |
| UI-20.22 | reader | adaptive | See blueprint |
| UI-20.23 | performance | full | See blueprint |
| UI-20.24 | language | adaptive | See blueprint |
| UI-20.25 | accessibility | aa | See blueprint |
| UI-20.26 | devices | full | See blueprint |
| UI-20.27 | testing | both | See blueprint |
| UI-20.28 | acceptance | both | See blueprint |
| UI-20.29 | deployment | complete | See blueprint |

Raw selection:
```json
{
  "platform": "adaptive",
  "design": "adaptive",
  "navigation": "role",
  "breakpoints": "adaptive",
  "installation": "optional",
  "offline": "adaptive",
  "network": "adaptive",
  "data": "both",
  "touch": "accessible",
  "typography": "adaptive",
  "theme": "system",
  "contrast": "extended",
  "motion": "adaptive",
  "screenreader": "full",
  "keyboard": "full",
  "forms": "adaptive",
  "errors": "guided",
  "loading": "adaptive",
  "tables": "adaptive",
  "payments": "adaptive",
  "editor": "full",
  "reader": "adaptive",
  "performance": "full",
  "language": "adaptive",
  "accessibility": "aa",
  "devices": "full",
  "testing": "both",
  "acceptance": "both",
  "deployment": "complete"
}
```
