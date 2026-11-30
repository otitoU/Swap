# $wap

<img width="1411" height="625" alt="Screenshot 2025-11-08 at 1 12 02 AM" src="https://github.com/user-attachments/assets/78ca44bf-da91-40f6-87ad-34f9039469d5" />
<img width="1411" height="394" alt="Screenshot 2025-11-08 at 1 14 13 AM" src="https://github.com/user-attachments/assets/759a45b7-3e87-41f8-85ac-462b0f4aa8fa" />
<img width="1512" height="855" alt="Screenshot 2025-11-08 at 1 02 41 AM" src="https://github.com/user-attachments/assets/80a62cd2-2c5b-40ee-9871-e04365dee102" />
<img width="1195" height="761" alt="Screenshot 2025-11-08 at 1 05 32 AM" src="https://github.com/user-attachments/assets/251be873-25f8-4cdc-9bc7-f48cbf093c52" />
<img width="1436" height="778" alt="Screenshot 2025-11-08 at 7 14 36 AM" src="https://github.com/user-attachments/assets/0e23fb65-6192-4ca3-93c1-fd05b677a514" />
<img width="1507" height="863" alt="Screenshot 2025-11-08 at 1 06 40 AM" src="https://github.com/user-attachments/assets/ddd18e3c-41d1-4bbe-b69e-5660e0367ccb" />
<img width="1507" height="863" alt="Screenshot 2025-11-08 at 1 06 47 AM" src="https://github.com/user-attachments/assets/fe64da47-431d-4636-94c0-6d2795b4b39f" />
<img width="1435" height="774" alt="Screenshot 2025-11-08 at 7 17 15 AM" src="https://github.com/user-attachments/assets/4b1aef8f-1c44-44f8-b499-87c2050991be" />

## Challenge Statement

In Arkansas, thousands of people have talent, but limited access to opportunity. Small businesses make up **99.3% of all enterprises (≈ 258,000)**, yet the state still ranks **40th out of 51** in overall economic activity.

Rising costs mean many small business owners skip professional services — not because they lack vision, but because every dollar goes toward staying open. At the same time, college students and freelancers across Little Rock possess valuable skills they can’t fully use or afford to market.  

The problem isn’t a lack of ability. it’s a **lack of access**.  

**$wap** addresses this by asking:  
- How might we help communities unlock value without relying on money?  
- How might we turn *“what you can do”* into *“what you need”*?  
- How might AI connect people so skills never go unused?
  
## Project Description  

**$wap** is an AI-powered skill-exchange platform that lets people **trade skills instead of cash**. It creates a new, inclusive economy where your abilities — not your wallet — open doors.  

### How It Works  
1. **Create a Profile** — List the skills you can offer and what you need.  
2. **AI Matchmaking** — Machine learning pairs you with users whose skills and availability fit yours.  
3. **Swap Fairly** — Exchange services, time, or expertise — no money required.  
4. **Earn & Redeem Credits** — Every successful swap earns credibility and “swap credits.”  
5. **Build Trust** — Ratings and feedback verify quality and accountability.  

### Example  
A college student in Little Rock who codes websites can trade with a hairstylist who needs a site.  
She builds the website; he braids her hair.  
No cash — just community, fair value, and mutual growth.

## Why It Matters to Little Rock and Arkansas  

- **Small Business Owners** often skip marketing or tech services because every dollar counts.  
- **College Students** need real-world experience but can’t afford mentorship or tools.  
- **Freelancers & Creators** have skills that sit idle without capital or visibility.  

By turning skills into currency, **$wap activates Arkansas’s underused talent** and fosters a local economy built on collaboration and trust — not cash.

## Unique Value Proposition  

Traditional freelance platforms require money, subscriptions, and transaction fees.  
**$wap reimagines value exchange as reciprocity, not currency.**  

- No middlemen — only fair exchange.  
- No barriers — anyone can start with what they know.  
- No limits — skills build community wealth.  

For **small businesses**, it means affordable growth.  
For **freelancers**, it means stronger portfolios and networks.  
For **college students**, it means real-world experience without debt. 

## Tech Stack

$wap runs entirely on free tiers.

| Part | Tech |
|---|---|
| Website and app | Next.js (static export) on Cloudflare Pages, in `swap-nextjs/` |
| API | Python FastAPI on Render, in `wap-backend/` |
| Login | Supabase Auth (email and password, Google) |
| Database | Supabase Postgres |
| AI matching | pgvector plus a small local embedding model (fastembed) |
| Files | Supabase Storage |
| Email | Resend |

- How it fits together: [docs/architecture.md](docs/architecture.md)
- Set it up and deploy it: [docs/setup.md](docs/setup.md)
- API reference: run the API and open `/docs`

## User Stories

- **As a User**, I want to sign up with email/password or Google OAuth so I can quickly create an account and access the platform.
- **As a Creator**, I want to post my skills with a clear title, description, duration, mode (remote/in-person), and tags so others can discover what I can offer.
- **As a Seeker**, I want to search for skills using semantic search so I can find people who offer what I need to learn, even with natural language queries.
- **As a User**, I want to browse curated skill cards on the Discover page so I can explore available offerings without searching.
- **As a User**, I want to request a skill swap from someone so we can connect and exchange services.
- **As a User**, I want to manage my profile with my skills to offer and services needed so others can find me through search.
- **As a User**, I want to see my requests in a dedicated dashboard so I can track ongoing and completed exchanges.

## Walkthrough: Using $wap

**Quick Start Guide:**

### 1. **Sign Up / Sign In**
   - Visit: [https://swap-besmart.netlify.app](https://swap-besmart.netlify.app)
   - Choose **Sign Up** to create a new account
   - Options:
     - Email/password authentication
     - Google Sign-In (one-click OAuth)
   - Fill in your profile details (name, skills to offer, services needed)

### 2. **For Skill Providers (Creators)**
   - Click **"Post a Skill"** from the sidebar
   - Fill in the skill details:
     - **Title**: Clear, descriptive name (e.g., "React Hooks Masterclass")
     - **Category**: Select from Design, Coding, Writing, Language, Music, etc.
     - **Description**: What you'll teach and what learners will gain
     - **Duration**: Estimated hours for the exchange
     - **Mode**: Remote, In-person, or Both
     - **Tags**: Add relevant keywords for discoverability
   - Click **"Publish"** to make your skill live
   - Your skill appears on the Discover page with verified badge (if applicable)

### 3. **For Skill Seekers (Buyers)**
   - **Browse**: Explore the Discover page to see curated skill cards
   - **Search**: Use the semantic search bar to find specific skills
     - Example queries: "learn guitar", "web development help", "design logo"
     - Backend uses AI embeddings to match your query with relevant skills
   - **Filter**: Use category chips (All Skills, Design, Coding, etc.)
   - **Preview**: Click on any skill card to see:
     - Full description
     - Provider rating
     - Duration and mode
     - Tags
   - **Request**: Click the **"Request"** button to initiate a skill swap
   - Fill in your request details and submit

### 4. **Managing Requests**
   - Click **"Requests"** in the sidebar
   - View all incoming and outgoing requests
   - Track status: Pending, Accepted, Completed
   - Communicate with swap partners
   - Mark completed exchanges

### 5. **Search & Discovery**
   - **Top Search Bar**: Quick search from any page
   - **Discover Page Search**: Detailed search with filters
   - **Clear Results**: Click the "X" or "Close" button to return to default view
   - Search results show:
     - User profiles with matching skills
     - Relevance score
     - Skills offered and needed
     - Bio and location

---

### Demo/Test Credentials

For testing without creating a new account:

Email: amy@gmail.com

Password: Test123!

### Link to Demo Presentation
- [Please Click Link To View $wap Presentation Slide Deck](https://www.canva.com/design/DAG4GwjXjNQ/DCrCyXnAYUTkC1wzsE5hSw/edit?utm_content=DAG4GwjXjNQ&utm_campaign=designshare&utm_medium=link2&utm_source=sharebutton)

### Team Checklist
- [x] Team photo
- [x] Team Slack channel
- [x] Communication established with mentor
- [x] Repo created from template
- [x] Flight Deck / Hangar registration (placeholder)

### Project Checklist
- [x] Presentation complete and linked  (placeholder)
- [x] Code merged to main branch

### School Name
Philander Smith University

### Team Name
Panthers

### Contributors
* Immanuella Emem Umoren
* Kenna Agbugba
* Otito Udedibor
* Olaoluwa James-Owolabi
* Emmanuella Turkson
