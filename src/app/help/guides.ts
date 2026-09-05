/**
 * How to guides. Separate from the FAQ on purpose: an answer tells you why
 * something works the way it does, a guide walks you through doing it.
 */
export type Guide = {
  id: string;
  title: string;
  blurb: string;
  audience: "candidate" | "company";
  icon: string;
  tone: "match" | "trust" | "money" | "craft";
  minutes: number;
  steps: { title: string; body: string }[];
};

export const GUIDES: Guide[] = [
  {
    id: "create-profile",
    title: "How to create your profile",
    blurb: "From an empty account to match ready, with the CV import doing most of it.",
    audience: "candidate",
    icon: "profile",
    tone: "craft",
    minutes: 4,
    steps: [
      {
        title: "Sign up as a candidate",
        body: "Choose the candidate tab on the signup page. You need an email and a password, nothing else. If somebody referred you, paste their code now so you both get credit.",
      },
      {
        title: "Import your CV",
        body: "Upload a .txt or .md file, or paste the text straight in. jinder pulls out your skills, jobs, education, languages, certifications and links, and shows you everything it found before saving a single field.",
      },
      {
        title: "Correct what it got wrong",
        body: "The parser is a first draft. Fix the job titles it mangled, drop anything it invented, and add what it missed. Nothing reaches a recruiter until you save.",
      },
      {
        title: "Fill the high value gaps",
        body: "The strength meter on your profile ranks what is still missing by how many points it is worth. Work down that list. A headline and three skills move you further than five small fields.",
      },
      {
        title: "Cross 50 percent",
        body: "That is the threshold to appear in recruiter queues and to swipe right on a role. The meter turns green when you clear it.",
      },
    ],
  },
  {
    id: "confidential",
    title: "How to look while employed",
    blurb: "Confidential mode, what it hides, and when it lifts.",
    audience: "candidate",
    icon: "hidden",
    tone: "trust",
    minutes: 2,
    steps: [
      {
        title: "Open settings",
        body: "Settings, then the confidential mode panel at the top.",
      },
      {
        title: "Turn on hide my identity",
        body: "Your name, photo, current and past employer names, school names and links stop being visible to recruiters. Your skills, seniority, years of experience and job titles stay visible, because matching would not work without them.",
      },
      {
        title: "Keep swiping as normal",
        body: "You appear in queues as a confidential candidate with a full score and explanation. Recruiters can judge the fit, they just cannot tell who you are.",
      },
      {
        title: "You are revealed on a match, and only then",
        body: "The moment you and a role both swipe right, everything hidden is revealed to that one company. No company that has not matched you ever sees it.",
      },
    ],
  },
  {
    id: "create-role",
    title: "How to create a role account",
    blurb: "Setting up one open position so the right people reach its queue.",
    audience: "company",
    icon: "role",
    tone: "trust",
    minutes: 5,
    steps: [
      {
        title: "New role account",
        body: "From the dashboard or the roles page. Each open position gets its own account, so keep them separate rather than writing one role that covers two jobs.",
      },
      {
        title: "Write the must haves",
        body: "Only the skills somebody genuinely cannot do the job without. Must haves count double in the score, and anyone missing one is flagged and kept out of the default queue. Three or four is usually right. Ten will empty your queue.",
      },
      {
        title: "Add the nice to haves",
        body: "Everything that would help but is not a deal breaker. These lift the score without gating anyone, so be generous here.",
      },
      {
        title: "Set the frame",
        body: "Seniority, location, work style, minimum years and a salary band. A stated band gets meaningfully better matches, because compensation is one of the six scored dimensions and a blank band scores neutral for everyone.",
      },
      {
        title: "Pick a vertical",
        body: "Interns, contract or full time, so an early career applicant never lands in a principal queue.",
      },
      {
        title: "Open it",
        body: "Set the status to open. Candidates who clear the bar start appearing immediately, and anyone who already liked the role is flagged at the top.",
      },
    ],
  },
  {
    id: "work-queue",
    title: "How to work a candidate queue",
    blurb: "Reading the score, overriding the order, and never losing anyone.",
    audience: "company",
    icon: "queue",
    tone: "money",
    minutes: 4,
    steps: [
      {
        title: "Start with who is warm",
        body: "Anyone already showing liked this role has swiped right on you. They cost the least effort and convert fastest, so clear them first.",
      },
      {
        title: "Open the score before you judge",
        body: "Every candidate carries six named dimensions with matched skills and exact gaps. A 62 with every must have beaten can be a better hire than an 84 that misses one.",
      },
      {
        title: "Re-sort when the default is wrong",
        body: "Score, newest, or profile strength. Your choice always beats the recommended order, and the order never affects who is in the pool.",
      },
      {
        title: "Check the full pool",
        body: "The toggle shows everyone the default queue filtered out, with the count. Worth doing on a role that is not producing enough people, because it usually means a must have is too strict.",
      },
      {
        title: "Pass with a reason",
        body: "Optional, and it helps the candidate. Passing is never final: they stay in the full pool if you change your mind.",
      },
    ],
  },
  {
    id: "invite-team",
    title: "How to add your team",
    blurb: "Seats, the four permission tiers, and who should get which.",
    audience: "company",
    icon: "team",
    tone: "craft",
    minutes: 3,
    steps: [
      {
        title: "Check your seats",
        body: "The team page shows seats used against seats bought. Each active member takes one. If you are full, add seats from billing first.",
      },
      {
        title: "Invite by work email",
        body: "Name, email and a tier. The account is created immediately with a temporary password shown to you once, so pass it on securely.",
      },
      {
        title: "Choose the tier carefully",
        body: "Owner has billing and seats. Admin runs the team, roles and candidates but not billing. Recruiter works roles and candidates but cannot touch the team. Viewer is read only and cannot swipe, message, move a card or read internal notes.",
      },
      {
        title: "Deactivate rather than delete",
        body: "Deactivating frees the seat and keeps their history and notes intact. A company must always keep one active owner, so promote somebody before stepping down.",
      },
    ],
  },
  {
    id: "export-delete",
    title: "How to export or delete your data",
    blurb: "Taking everything with you, or closing the account entirely.",
    audience: "candidate",
    icon: "data",
    tone: "match",
    minutes: 2,
    steps: [
      {
        title: "Settings, then your data",
        body: "Both live in the same panel at the bottom of your settings page.",
      },
      {
        title: "Download everything",
        body: "One JSON file with your profile, swipes, matches, messages, notifications, referrals and your full consent history. No request, no waiting period, no support ticket.",
      },
      {
        title: "Or close the account",
        body: "Type DELETE to confirm. Your profile is scrubbed, personal fields cleared and the account closed. Messages you sent become a deleted marker so conversations other people were part of do not develop holes.",
      },
    ],
  },
];
