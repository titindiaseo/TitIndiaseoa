/**
 * FAQs for the FAQ sections (12 per page: 6 left, 6 right).
 *
 * Each page keeps its original questions from WordPress first, then gets
 * questions from the pool below for topics it doesn't already cover.
 *
 * To write your own FAQs for a page, add it to content/faqs.json:
 *   { "/courses/piping-engineering-course-in-mumbai/": [ { "q": "…", "a": "…" }, … ] }
 * Those replace the automatic ones for that page (up to 12).
 */
const fs = require('fs');
const path = require('path');
const { pages: coursePages, CITY_NAMES, CATEGORIES } = require('./courses');

const CUSTOM_FILE = path.join(__dirname, '..', 'content', 'faqs.json');
let custom = {}; let customMtime = 0;
function loadCustom() {
  try {
    const m = fs.statSync(CUSTOM_FILE).mtimeMs;
    if (m !== customMtime) { custom = JSON.parse(fs.readFileSync(CUSTOM_FILE, 'utf8')); customMtime = m; }
  } catch (_) { custom = {}; }
  return custom;
}

const list = (arr) => (arr.length > 1 ? `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}` : arr[0] || '');
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);

// topic → regex that detects an existing question on the same topic
const TOPICS = {
  about: /what is|about\b|overview/i,
  who: /who (should|can)|eligib|enrol+ in|qualif/i,
  careers: /career|job|opportunit|role/i,
  duration: /duration|how long|months?\b/i,
  certificate: /certif/i,
  fees: /fee|cost|price|emi/i,
  software: /software|tool/i,
  syllabus: /syllabus|curriculum|module|topics|cover/i,
  placement: /placement|hire|recruit/i,
  modes: /online|weekend|batch tim|mode/i,
  batch: /batch size|students per|personal/i,
  practical: /practical|project|hands-on|site visit/i,
  freshers: /fresher|no experience|beginner/i,
  location: /where|located|address|reach/i,
  enrol: /how (do|can) i (join|enrol|apply)|admission|demo/i,
};

function coursePool(course, city) {
  const cityName = city && city !== 'online' ? CITY_NAMES[city] || city : null;
  const name = `${course.name} course`;
  const where = cityName ? ` in ${cityName}` : '';
  const local = !cityName || ['mumbai', 'thane', 'navi-mumbai'].includes(city);
  const cat = CATEGORIES[course.category];
  return [
    ['about', `What is the ${name}${where} about?`, `The ${name} covers ${lc(course.summary).replace(/\.$/, '')}. The programme is taught by working industry professionals and focuses on the practical skills used on real EPC projects.`],
    ['who', `Who should enroll in the ${name}${where}?`, `The course is open to: ${list(course.eligibility)}. It suits fresh graduates who want a core engineering job as well as working professionals who want to upskill.`],
    ['careers', `What jobs can I get after the ${name}?`, `Typical roles include ${list(course.careers)}. Graduates work with EPC companies, design consultancies and manufacturing companies in India and abroad.`],
    ['duration', `What is the duration of the ${name}?`, `The course runs for ${course.duration}. Weekday, weekend and online batches are available, so you can choose a schedule that fits your studies or job.`],
    ['certificate', `Will I get a certificate after completing the ${name}?`, 'Yes. You receive a course completion certificate from Trinkets Institute of Technology, an ISO 9001:2015 certified institute, which you can add to your resume and LinkedIn profile.'],
    ['software', `Which software is covered in the ${name}?`, `You work hands-on with ${list(course.software)}, using project data so you are productive from day one at work.`],
    ['syllabus', `What topics are covered in the ${name} syllabus?`, `The syllabus covers ${list(course.modules.slice(0, 6))}${course.modules.length > 6 ? `, along with ${course.modules.length - 6} more modules` : ''}. Use the Download Curriculum form on this page for the complete syllabus.`],
    ['placement', 'Do you provide placement assistance?', 'Yes. Our Placement Services Unit helps with resume building, mock interviews and personality development, and connects students with hiring partners such as EPC companies and engineering consultancies.'],
    ['modes', `Can I do the ${name} online or on weekends?`, `Yes. Along with weekday classroom batches we run weekend and live online batches${cityName && !local ? `, so students from ${cityName} can learn from the same faculty without relocating` : ''}.`],
    ['batch', 'How many students are there in a batch?', 'Batches are kept small – around 10 students – so every student gets individual attention from the faculty and enough time on the software.'],
    ['practical', 'Is the training practical or only theory?', 'The training is practical. Every module combines theory with exercises on live project data, case studies and, where possible, visits to operating plants so you see how designs are built in the real world.'],
    ['freshers', `Can freshers with no experience join the ${name}?`, `Yes. The course starts from the fundamentals, so fresh ${cat.id === 'design-drafting' ? 'ITI, diploma and degree holders' : 'engineering graduates and diploma holders'} can join without any work experience.`],
    ['location', `Where is the ${name} conducted?`, cityName && !local
      ? `Classroom training is held at our head office in Mulund (W), Mumbai. Students from ${cityName} can join live online batches or attend in Mumbai, with the same faculty, study material and placement support.`
      : 'Classes are held at our head office: 823, Ecstasy Business Park, City of Joy, JSD Road, near Mulund Railway Station, Mulund (W), Mumbai – 400080. Live online batches are also available.'],
    ['fees', `What is the fee for the ${name}?`, 'The fee depends on the batch type (weekday, weekend or online). Call us on +91 9820 924 788 or fill in the Course Enquiry form for the current fee and instalment options.'],
    ['enrol', `How do I enroll in the ${name}?`, 'Fill in the Course Enquiry form or call +91 9820 924 788. Our counsellor will guide you on eligibility, batch timings and fees, and help you complete admission.'],
  ];
}

const GENERIC = [
  ['about', 'What courses does Trinkets Institute of Technology offer?', 'We offer PG Diploma courses (Piping, Process Equipment Design, Instrumentation, Electrical, Structural, MEP, HVAC and more), software courses (SP3D, E3D, CAESAR II, STAAD Pro, ETABS, AutoCAD and more) and design & drafting courses.'],
  ['who', 'Who can join your courses?', 'Engineering graduates, diploma holders, ITI holders (for drafting courses) and working professionals who want to build or upgrade a career in engineering design.'],
  ['placement', 'Do you provide placement assistance?', 'Yes. Our Placement Services Unit helps with resume building, mock interviews and introductions to hiring partners.'],
  ['certificate', 'Are your certificates recognised?', 'Trinkets Institute of Technology is an ISO 9001:2015 certified institute, and our certificates are recognised by engineering companies we work with.'],
  ['modes', 'Do you offer online and weekend batches?', 'Yes. We run weekday, weekend and live online batches.'],
  ['batch', 'How many students are in a batch?', 'Around 10 students, so every student gets personal attention.'],
  ['practical', 'Is the training practical?', 'Yes – training is project-based with live project data, case studies and plant site visits.'],
  ['freshers', 'Can freshers join?', 'Yes. Courses start from the fundamentals and are designed for freshers as well as experienced engineers.'],
  ['location', 'Where is the institute located?', '823, Ecstasy Business Park, City of Joy, JSD Road, near Mulund Railway Station, Mulund (W), Mumbai – 400080.'],
  ['fees', 'What are the course fees?', 'Fees depend on the course and batch type. Call +91 9820 924 788 or fill in the Course Enquiry form for current fees and instalment options.'],
  ['duration', 'How long are the courses?', 'Software courses usually take 1–2 months; PG Diploma and design & drafting courses take 2–6 months depending on the programme.'],
  ['enrol', 'How do I enroll?', 'Fill in the Course Enquiry form or call +91 9820 924 788 and our counsellor will guide you through admission.'],
];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * @param {string} urlPath   page URL, e.g. /courses/piping-engineering-course-in-mumbai/
 * @param {{q:string, a:string}[]} existing  questions already on the page (answer = HTML)
 * @returns {{q:string, a:string}[]} 12 items, answers as HTML
 */
// Old WordPress answers written about "institutes in <city>" in general (other institutes' fees,
// "depending on the institute"): answer engines would quote them as TIT's answer, so they are replaced.
const THIRD_PARTY = /depending on the (training )?institute|most (reputed )?institutes|institutes in [A-Z]|varies (from|between) institutes|₹\s?[\d,]+\s*(to|-|–)\s*₹/i;
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&#8377;|&#x20b9;/gi, '₹');

function faqsFor(urlPath, existing = []) {
  const c = loadCustom()[urlPath];
  if (Array.isArray(c) && c.length) return c.slice(0, 12).map((x) => ({ q: x.q, a: /<[a-z]/i.test(x.a) ? x.a : `<p>${esc(x.a)}</p>` }));

  const slug = (urlPath.match(/^\/courses\/([^/]+)\/$/) || [])[1];
  const page = slug && coursePages.get(slug);
  const pool = page ? coursePool(page.course, page.city) : GENERIC;

  const out = existing.filter((e) => !THIRD_PARTY.test(plain(e.a))).slice(0, 12);
  const covered = new Set();
  for (const e of out) for (const [t, re] of Object.entries(TOPICS)) if (re.test(e.q)) covered.add(t);
  for (const [topic, q, a] of pool) {
    if (out.length >= 12) break;
    if (covered.has(topic)) continue;
    covered.add(topic);
    out.push({ q, a: `<p>${esc(a)}</p>` });
  }
  // still short (pages with many custom questions on the same topics) – fill from the pool in order
  for (const [, q, a] of pool) {
    if (out.length >= 12) break;
    if (!out.some((x) => x.q === q)) out.push({ q, a: `<p>${esc(a)}</p>` });
  }
  return out.slice(0, 12);
}

module.exports = { faqsFor };
