// The jobs on /careers and the questions each one asks (Adam, 2026-12-11: "a preview on the left of the position and
// then click the job and open. build a whole apply process"). Shared by the page (careers.js, which builds the
// application's steps from it) and the server (functions/api/apply.js, which checks the answers against it), so a
// question changes in one place. Each job's description is written in careers.html (an <article id="job-<id>">).
//
// A question: id, label, type ("text", "email", "tel", "long", "choice", "url", "file", or "agree"), and optionally
// hint, required, options (for choice), max (characters), min (characters, long answers).

const YOU = {
  title: "About you",
  questions: [
    { id: "name", label: "Your name", type: "text", required: true, max: 120, auto: "name" },
    { id: "email", label: "Email", type: "email", required: true, max: 254, auto: "email" },
    { id: "phone", label: "Mobile number", type: "tel", required: true, max: 40, auto: "tel" },
    { id: "town", label: "Where do you live?", hint: "Your town is plenty.", type: "text", required: true, max: 80, auto: "address-level2" },
  ],
};

const EXTRAS = [
  { id: "link", label: "A link about you", hint: "LinkedIn, a portfolio, or anything that shows your work. Optional.", type: "url", max: 300 },
  { id: "resume", label: "Your resume", hint: "A PDF or Word file, up to 5 MB. Optional.", type: "file" },
];

export const JOBS = [
  {
    id: "sales-rep",
    title: "Sales rep",
    steps: [
      YOU,
      {
        title: "Your experience",
        questions: [
          { id: "sold", label: "Have you done sales before?", type: "choice", required: true, options: [
            "No, this would be my first time",
            "A little, like a side job or a fundraiser",
            "Yes, it's been part of a job",
          ] },
          { id: "proud", label: "Tell us about something you've done that you're proud of.", hint: "Work, school, a side project, anything.", type: "long", required: true, min: 20, max: 2000 },
          { id: "first", label: "Which businesses near you would you talk to first, and why?", type: "long", required: true, min: 20, max: 2000 },
        ],
      },
      {
        title: "Your time",
        questions: [
          { id: "hours", label: "About how many hours a week could you give it?", type: "choice", required: true, options: ["Under 5", "5 to 10", "10 to 20", "20 or more"] },
          { id: "start", label: "When could you start?", type: "choice", required: true, options: ["Right away", "In a few weeks", "Later on"] },
          ...EXTRAS,
          { id: "heard", label: "How did you hear about this job?", hint: "Optional.", type: "text", max: 200 },
        ],
      },
      {
        title: "Check and send",
        review: true,
        questions: [
          { id: "agree", label: "I understand this is a commission-only, independent contractor role.", type: "agree", required: true },
        ],
      },
    ],
  },
  {
    id: "general",
    title: "Something else",
    steps: [
      YOU,
      {
        title: "What you'd like to do",
        questions: [
          { id: "role", label: "What would you like to do?", type: "choice", required: true, options: ["Web design", "Web development", "Writing or photography", "Something else"] },
          { id: "about", label: "Tell us a little about you.", hint: "What you've done, what you'd love to do, and when you're free.", type: "long", required: true, min: 20, max: 3000 },
          { id: "hours", label: "About how many hours a week could you give it?", type: "choice", required: true, options: ["Under 5", "5 to 10", "10 to 20", "20 or more"] },
          ...EXTRAS,
        ],
      },
      { title: "Check and send", review: true, questions: [] },
    ],
  },
];

export const jobById = (id) => JOBS.find((job) => job.id === id);
export const questionsOf = (job) => job.steps.flatMap((step) => step.questions);
