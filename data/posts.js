/**
 * Blog posts – same slugs as the original site (served at /<slug>/).
 * Bodies here are short stand-ins; `npm run import` replaces them with the
 * full original articles from the live WordPress site.
 */
const U = (p) => `/wp-content/uploads/${p}`;

const raw = [
  ['engineering-jobs-in-india', 'How to Get a Job in Core Engineering After Graduation (Step-by-Step Guide)', '2026-05-01', '2026/05/engineering-jobs-in-india-1024x683.webp', 'Fresh engineering graduates often struggle to land core engineering jobs. Here is a step-by-step plan to close the gap.'],
  ['advanced-pipe-stress-engineering-course-in-mumbai', 'Advanced Pipe Stress Engineering Course in Mumbai: Complete Career Guide (2026)', '2026-04-30', '2026/04/2ad2e340-2c82-441e-8434-ba33e86f3443_1-1024x683.webp', 'Demand for skilled stress engineers keeps growing across oil & gas, power and EPC. Here is what the course covers and where it leads.'],
  ['top-engineering-institute-in-india', 'Diploma vs Certification Courses: Which is Better for Engineering Jobs? | Top Engineering Institute in India', '2026-04-24', '2026/04/best-engineering-institute-in-india-2-1024x683.webp', 'Choosing between a diploma and a certification course? We compare both for an engineering career.'],
  ['best-process-equipment-design-course-with-placement', 'Best Process Equipment Design Course with Placement (Complete 2026 Guide)', '2026-04-18', '2026/04/best-process-equipment-design-course-with-placement-1024x683.png', 'A degree alone is no longer enough in today’s engineering job market. Here is how equipment design training helps.'],
  ['best-mep-course-in-india', 'Mistakes to Avoid When Choosing an MEP Course In India', '2026-04-16', '2026/04/best-mep-course-in-india-1024x683.webp', 'Choosing an MEP course can be a turning point in your engineering career. Avoid these common mistakes.'],
  ['piping-course-in-mumbai', 'Is Piping Course In Mumbai Worth It in 2026? Job Market Insights in Mumbai', '2026-04-15', '2026/04/piping-course-in-mumbai-1-1024x683.webp', 'Specialised skills are gaining value in India’s engineering job market. Is a piping course worth it?'],
  ['mep-course-in-mumbai', 'How to Get a High-Paying Job After MEP Course in Mumbai (2026 Guide)', '2026-04-15', '2026/04/mep-course-in-mumbai-1024x683.webp', 'Demand for MEP professionals is rising across India. Here is how to turn an MEP course into a high-paying job.'],
  ['best-mep-engineering-institute-in-mumbai', 'Best MEP Engineering Institute in Mumbai (2026 Update): Latest Trends, Fees & Placement', '2026-04-14', '2026/04/best-mep-course-in-mumbai-1024x683.jpg', 'Construction and infrastructure need skilled MEP professionals. What to look for in an institute.'],
  ['best-engineering-institute-in-india', 'Top 10 Technologies Every Engineering Student Must Learn in 2026 | Best Engineering Institute in India', '2026-04-13', '2026/04/engineering-institute-1024x683.webp', 'Engineering students need skills beyond the syllabus to stay competitive. Ten technologies worth learning.'],
  ['mep-training-institute-in-india', 'Top 10 Reasons Why MEP Engineers Are in High Demand in Gulf Countries – MEP Training Institute in India', '2026-04-11', '2026/04/mep-institute-in-india-1024x683.webp', 'MEP stands out among engineering fields in global demand in 2026, especially in the Gulf.'],
  ['mep-engineering-course-in-india', 'MEP Engineering Course in India', '2026-04-08'],
  ['piping-engineering-institute-in-mumbai', 'Piping Engineering Institute in Mumbai', '2026-04-06'],
  ['piping-engineering-career-in-india', 'Piping Engineering Career in India', '2026-04-03'],
  ['top-10-software-tools-every-mechanical-engineers-2026', 'Top 10 Software Tools Every Mechanical Engineer Should Know in 2026', '2026-03-30'],
  ['best-mep-engineering-course-in-mumbai', 'Best MEP Engineering Course in Mumbai', '2026-03-27'],
  ['engineering-institute-in-india', 'Engineering Institute in India', '2026-03-24'],
  ['engineering-courses-for-freshers-in-mumbai', 'Engineering Courses for Freshers in Mumbai', '2026-03-20'],
  ['mep-course-in-india', 'MEP Course in India', '2026-03-17'],
  ['job-oriented-oil-gas-courses-in-india', 'Job Oriented Oil & Gas Courses in India', '2026-03-13'],
  ['mechanical-design-engineering-in-india', 'Mechanical Design Engineering in India', '2026-03-10'],
  ['piping-course-with-internship-in-mumbai', 'Piping Course with Internship in Mumbai', '2026-03-06'],
  ['professional-mep-course-in-mumbai', 'Professional MEP Course in Mumbai', '2026-03-03'],
  ['piping-engineering-course-in-mumbai-complete-guide', 'Piping Engineering Course in Mumbai – Complete Guide', '2026-02-27'],
  ['career-opportunities-after-piping-engineering-course-in-thane', 'Career Opportunities After Piping Engineering Course in Thane', '2026-02-24'],
  ['career-opportunities-after-piping-engineering-course-in-mumbai', 'Career Opportunities After Piping Engineering Course in Mumbai', '2026-02-20'],
  ['piping-engineering-course-in-thane', 'Piping Engineering Course in Thane', '2026-02-17'],
  ['piping-engineering-course-fee-in-mumbai', 'Piping Engineering Course Fee in Mumbai', '2026-02-13'],
  ['a-guide-for-teachers-and-education-staff', 'A Guide for Teachers and Education Staff', '2024-01-20', null, null, 'education'],
  ['a-critical-review-of-mobile-learning-integration', 'A Critical Review of Mobile Learning Integration', '2024-01-19', null, null, 'learning'],
  ['educational-technology-mobile-learning', 'Educational Technology & Mobile Learning', '2024-01-18', null, null, 'learning'],
  ['transforming-education-for-holistic-student', 'Transforming Education for the Holistic Student', '2024-01-17', null, null, 'education'],
  ['how-to-learn-english-quickly-and-effectively', 'How to Learn English Quickly and Effectively', '2024-01-16', null, null, 'learning'],
  ['how-to-learn-faster-and-remember', 'How to Learn Faster and Remember More', '2024-01-15', null, null, 'learning'],
  ['free-online-courses-from-top-universities', 'Free Online Courses from Top Universities', '2024-01-14', null, null, 'university'],
  ['learn-exactly-how-i-improved-education', 'Learn Exactly How I Improved Education', '2024-01-13', null, null, 'education'],
  ['what-everyone-must-know-about-education', 'What Everyone Must Know About Education', '2024-01-12', null, null, 'education'],
  ['primary-and-secondary-school-final-exams', 'Primary and Secondary School Final Exams', '2024-01-11', null, null, 'graduation'],
  ['tips-for-success-in-an-online-course', 'Tips for Success in an Online Course', '2024-01-10', null, null, 'learning'],
  ['how-to-start-a-business-with-education', 'How to Start a Business with Education', '2024-01-09', null, null, 'education'],
  ['what-you-should-have-asked-your-teachers', 'What You Should Have Asked Your Teachers', '2024-01-08', null, null, 'graduation'],
  ['how-to-turn-education-into-success', 'How to Turn Education into Success', '2024-01-07', null, null, 'university'],
];

const FALLBACK_IMG = U('2025/05/tit-india-home.jpg');

const posts = raw.map(([slug, title, date, img, excerpt, category]) => ({
  slug,
  title,
  date,
  image: img ? U(img) : FALLBACK_IMG,
  excerpt: excerpt || `${title} – insights and guidance from the faculty at Trinkets Institute of Technology.`,
  category: category || 'uncategorized',
  author: 'seomanager',
  html: null, // filled from content/imported/posts/<slug>.json when imported
}));

// Add any imported posts that aren't in the list above, then sort newest first
try {
  const dir = require('path').join(__dirname, '..', 'content', 'imported', 'posts');
  const fs = require('fs');
  if (fs.existsSync(dir)) {
    const known = new Set(posts.map((p) => p.slug));
    fs.readdirSync(dir).filter((f) => f.endsWith('.json')).forEach((f) => {
      const j = JSON.parse(fs.readFileSync(require('path').join(dir, f), 'utf8'));
      if (known.has(j.slug)) return;
      posts.push({ slug: j.slug, title: j.title, date: j.date, image: j.image || FALLBACK_IMG, excerpt: j.excerpt || '', category: 'uncategorized', author: 'seomanager', html: null });
    });
  }
} catch (e) { console.warn(`[posts] could not read imported posts: ${e.message}`); }
posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

const CATEGORIES = {
  uncategorized: 'Uncategorized', education: 'Education', graduation: 'Graduation',
  learning: 'Learning', photography: 'Photography', university: 'University',
};

module.exports = { posts, CATEGORIES };
