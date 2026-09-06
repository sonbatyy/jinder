/**
 * Help centre content. Kept as data rather than markup so the same entries can
 * feed the category pages, the search, and any future support tooling.
 */
export type FaqEntry = { q: string; a: string; audience: "candidate" | "company" | "both" };
export type FaqTone = "match" | "trust" | "money" | "craft";
export type FaqCategory = {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  tone: FaqTone;
  entries: FaqEntry[];
};

export const FAQ: FaqCategory[] = [
  {
    id: "getting-started",
    icon: "start",
    tone: "craft",
    title: "Getting started",
    blurb: "Creating an account and getting to your first match.",
    entries: [
      {
        audience: "candidate",
        q: "How do I create a profile?",
        a: "Sign up as a candidate, pick a username, then fill in your profile: a headline, your skills, your history and where you want to work. Attach your CV as a PDF and add your LinkedIn if you have one. Everything on your card is there because you typed it, so nothing is on it that you did not put there.",
      },
      {
        audience: "candidate",
        q: "Do I have to upload a CV?",
        a: "No. You can skip the import and fill the profile in by hand. The import only exists to save you typing.",
      },
      {
        audience: "candidate",
        q: "Why can I not swipe right on anything yet?",
        a: "Your profile needs to reach 50 percent completeness before you can express interest in a role or appear in a recruiter's queue. The strength meter on your profile page lists exactly which missing fields are worth the most points, ranked, so you can take the shortest route there.",
      },
      {
        audience: "company",
        q: "What is a role account?",
        a: "One account per open position. It holds that role's requirements, its own candidate queue, its own shortlist and its own analytics. Candidates only ever appear in the queue of a role they actually fit, so twenty open positions never turn into one undifferentiated inbox.",
      },
      {
        audience: "company",
        q: "How many roles can I run at once?",
        a: "Two on Starter, eight on Growth, unlimited on Scale. Closing a role frees the slot immediately.",
      },
      {
        audience: "company",
        q: "What is the browse account?",
        a: "Every company gets one automatically at signup. It has no requirements, so it sees the entire candidates who can be matched, and you filter it by keyword, skills, location, seniority, work style and availability. Use it to look around before you write a role.",
      },
    ],
  },
  {
    id: "matching",
    icon: "heart",
    tone: "match",
    title: "Matching and scores",
    blurb: "How people are matched, ranked, and why nothing is hidden from you.",
    entries: [
      {
        audience: "both",
        q: "How is the match score calculated?",
        a: "Six weighted dimensions that add up to 100: skills at 45, experience at 15, seniority at 15, location and work style at 12, compensation at 8, and languages at 5. Every point is attributable to one of them, and both sides see the same breakdown with the matched fields and the gaps listed by name.",
      },
      {
        audience: "both",
        q: "Does a low score mean I am rejected?",
        a: "No. Scores order a queue, they never close a door. A recruiter can reorder the queue by score, recency or profile completeness at any time, and one toggle shows them everyone including everyone the default order filtered out. A human always makes the decision.",
      },
      {
        audience: "company",
        q: "What happens if a candidate is missing a must have skill?",
        a: "They are flagged with the missing skill named, and they sit outside the default queue rather than inside it. They are not deleted and not hidden: switch on everyone and they are right there with their score and their gaps spelled out, for you to judge.",
      },
      {
        audience: "both",
        q: "Is the ordering done by AI?",
        a: "The ranking is computed, and we tell everybody that plainly on the queue itself rather than burying it. It is advisory. It can also be switched off entirely for a deployment, in which case matching and the explanations stay exactly as they are and the queue falls back to a neutral order.",
      },
      {
        audience: "candidate",
        q: "Can a company see that I liked their role?",
        a: "Not unless they independently like you too. Your swipe is invisible to them until it becomes a mutual match, so there is no cost to being curious about a role you are unsure about.",
      },
      {
        audience: "candidate",
        q: "I swiped left by mistake. Can I get it back?",
        a: "Yes. Undo brings back your last swipe, either with the undo button or by pressing U. The one thing you cannot undo is a swipe that already became a match, because there is a person on the other side of it.",
      },
    ],
  },
  {
    id: "privacy",
    icon: "hidden",
    tone: "trust",
    title: "Privacy and your data",
    blurb: "What is visible, what is hidden, and how to take it all with you.",
    entries: [
      {
        audience: "candidate",
        q: "What exactly does confidential mode hide?",
        a: "Your name, photo, the names of your current and past employers, the names of your schools, and your links. It keeps your skills, seniority, years of experience and job titles visible, because otherwise matching could not work at all. Everything hidden is revealed to a company the moment you and that company match.",
      },
      {
        audience: "candidate",
        q: "Can recruiters see my exact salary expectation?",
        a: "They see whether your expectation fits their band and by roughly how much it misses if it does not. They are not handed a precise figure to quote back at you in a negotiation.",
      },
      {
        audience: "both",
        q: "How do I export everything you hold on me?",
        a: "Settings, then Your data, then download. You get a single JSON file with your profile, swipes, matches, messages, notifications, referrals and your full consent history. No request, no waiting period.",
      },
      {
        audience: "both",
        q: "How do I delete my account?",
        a: "Settings, then Your data, then type DELETE to confirm. Your profile is scrubbed, your personal fields are cleared and the account is closed. Messages you sent are replaced with a deleted marker so that conversations other people were part of do not develop holes.",
      },
      {
        audience: "both",
        q: "Is my data sold or shared?",
        a: "No. Your profile is shown to companies for roles you are eligible for, and to nobody else. It is never sold, never shared outside a company you matched with, and never added to a marketing list.",
      },
    ],
  },
  {
    id: "team",
    icon: "team",
    tone: "money",
    title: "Teams and permissions",
    blurb: "Who on your team can do what, and how seats work.",
    entries: [
      {
        audience: "company",
        q: "What are the four permission tiers?",
        a: "Owner runs the account: billing, seats and who is on the team. Hiring lead oversees the hiring managers and everything they are working on, but not billing. Hiring manager does the hiring: works roles, swipes, chats and moves people along. Observer can look but not act: they see queues, scores and analytics but cannot swipe, message, change anybody's status or read internal notes. Only the owner sets these, so nobody picks their own access.",
      },
      {
        audience: "company",
        q: "Are permissions actually enforced or just hidden?",
        a: "Enforced on the server, in every action. The interface also hides controls a tier cannot use, but that is a courtesy. What a tier cannot do, it cannot do by any route, including by crafting the request by hand.",
      },
      {
        audience: "company",
        q: "How do seats work?",
        a: "Each active team member takes one seat. Your plan includes a number of them and extra seats are charged monthly at the plan's per seat rate. Deactivating somebody frees their seat immediately, and you cannot reduce your seat count below the number of people currently active.",
      },
      {
        audience: "company",
        q: "Can I remove the last owner?",
        a: "No. A company must keep at least one active owner, so the last one cannot be demoted or deactivated. Promote somebody else to owner first.",
      },
    ],
  },
  {
    id: "chat",
    icon: "chat",
    tone: "match",
    title: "Conversations and interviews",
    blurb: "What happens after a mutual match.",
    entries: [
      {
        audience: "both",
        q: "When does the chat open?",
        a: "The instant both sides have swiped right. Neither side can message the other before that, which is the whole point: every conversation on jinder starts with two people who already said yes.",
      },
      {
        audience: "company",
        q: "How do I set up an interview?",
        a: "From inside the chat, choose propose a meeting, pick video or in person, set the time, duration and place or link. The candidate sees it in the conversation and accepts or declines.",
      },
      {
        audience: "candidate",
        q: "Can I decline a proposed interview?",
        a: "Yes, directly in the conversation, and the match stays open so you can suggest another time.",
      },
      {
        audience: "both",
        q: "Are my messages live?",
        a: "Yes. New messages, matches and interview proposals arrive without a refresh.",
      },
    ],
  },
  {
    id: "billing",
    icon: "billing",
    tone: "money",
    title: "Billing, boost and referrals",
    blurb: "What costs money, what does not, and how rewards are earned.",
    entries: [
      {
        audience: "candidate",
        q: "Does jinder cost candidates anything?",
        a: "No. Profiles, matching, chat, confidential mode, export and deletion are all free and always will be. Boost is the only paid thing on the candidate side and it is entirely optional.",
      },
      {
        audience: "candidate",
        q: "What does Boost actually do?",
        a: "Three things. It shows you which companies opened your profile, which role they were filling and when, where the free version only tells you how many did. It lets you look for five job titles at once instead of one, so you reach every queue you fit. And it places your likes at the top of the recruiter's queue for roles you swiped right on. It changes where you sit and what you can see, never whether you match and never your score, and the recruiter still sees your real score alongside everyone else's.",
      },
      {
        audience: "candidate",
        q: "How does the referral reward work?",
        a: "You get a personal code and an invite link. When somebody signs up with it and gets their profile past the 50 percent matching threshold, you both get a free month of Boost, added on the end of any month you already have rather than replacing it. The reward is tied to them genuinely being on the platform rather than to the signup itself, so both sides can see the progress: they get a banner on their profile showing how far off they are, and you see the same number next to their name on your referrals page.",
      },
      {
        audience: "company",
        q: "What are credits for?",
        a: "Surfacing and contacting genuinely scarce profiles, the rare stack or the certification almost nobody holds. Common profiles cost nothing beyond your subscription, you always see the cost before you spend it, and everyone stays visible to you either way.",
      },
      {
        audience: "company",
        q: "Can I change plan or seats mid month?",
        a: "Yes, from the billing page, and it takes effect immediately.",
      },
    ],
  },
  {
    id: "trust",
    icon: "verified",
    tone: "trust",
    title: "Trust and safety",
    blurb: "Verification, reporting, and keeping things honest.",
    entries: [
      {
        audience: "candidate",
        q: "How do I know an employer is real?",
        a: "Verified companies carry a badge on their role card, which means we have confirmed the organisation and its domain. Anything without that badge has not been through the check yet, and you can report an employer that looks wrong.",
      },
      {
        audience: "both",
        q: "How do I report someone?",
        a: "Use the report control on the profile or role, or write to us through the contact page and say in the first line that it is a safety concern. Those jump the queue and go to a human immediately.",
      },
      {
        audience: "company",
        q: "How do you keep low quality profiles out of my queue?",
        a: "A profile has to reach 50 percent completeness before it can be matched at all, and the candidate has to be actively looking or open to offers. Thin and abandoned profiles never reach you.",
      },
    ],
  },
];

export const ALL_ENTRIES = FAQ.flatMap((c) => c.entries.map((e) => ({ ...e, category: c.title })));
