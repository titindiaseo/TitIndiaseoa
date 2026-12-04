const U = (p) => `/wp-content/uploads/${p}`;

const site = {
  name: 'Trinkets Institute of Technology',
  shortName: 'TIT India',
  tagline: 'Industry oriented training to empower your career',
  founded: 2011,
  logo: U('2024/02/logo.png'),
  headerBanner: U('2024/02/tit-india-header-logo-001.jpg'),
  logoWhite: U('2024/01/tit-india-logo-white-001.svg'),
  email: 'info@titindia.com',
  phone: '+91 9820 924 788',
  phoneRaw: '+919820924788',
  whatsapp: '919820924788',
  address: '823, Ecstasy Business Park, City of Joy, JSD Road, Mulund (W), Mumbai - 400080',
  offices: [
    { title: 'Head Office', city: 'Mumbai', address: '823 Ecstasy Business Park, City of Joy, JSD Road, near Mulund Railway Station, Mulund West, Mumbai 400080', phones: ['+91 9820 924 788', '+91 9867 488 499'] },
    { title: 'Branch Office 1', city: 'Chennai', address: 'AGSM House, Plot B, Sri Sairam Avenue, Roja Street, Moulivakkam, Porur, Chennai 600125', phones: ['+91 7338 819 986'] },
    { title: 'Branch Office 2', city: 'Ludhiana', address: '516, K-10 Tower, Feroze Gandhi Market, near Ludhiana Stock Exchange, Ludhiana (Punjab) 141001', phones: [] },
  ],
  mapQuery: '823 Ecstasy Business Park, City of Joy, JSD Road, Mulund West, Mumbai 400080',
  // the institute's own profiles, as linked in the footer of titindia.com
  social: {
    facebook: 'https://www.facebook.com/profile.php?id=61578852495738',
    x: 'https://x.com/titindiamumbai',
    youtube: 'https://www.youtube.com/@trinketsinstituteoftechnol6645',
    linkedin: 'https://www.linkedin.com/company/trinkets-institute-of-technology-mumbai/',
    instagram: 'https://www.instagram.com/trinketsinstituteinmumbai/',
    whatsapp: 'https://wa.me/919820924788',
  },
};

const nav = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about-us/' },
  { label: 'Our Courses', href: '/our-courses/', mega: true },
  { label: 'Corporate Training', href: '/corporate-training/' },
  { label: 'Services', href: '/services/' },
  { label: 'Placements', href: '/placements/' },
  { label: 'Gallery / Awards', href: '/gallery-awards/' },
  { label: 'Testimonials', href: '/testimonials/' },
  { label: 'Contact', href: '/contact/' },
];

const heroSlides = [
  { pre: 'Empower Your', title: 'Engineering Future', image: U('2025/05/tit-india-home-slider-01.jpg') },
  { pre: 'Master Design with', title: 'Experts Future', image: U('2025/05/tit-india-home-slider-02.jpg') },
  { pre: 'Boost Your', title: 'Career Potential', image: U('2025/05/tit-india-home-banner.jpg') },
  { pre: 'Turning Students', title: 'into Professionals', image: U('2025/05/tit-india-home.jpg') },
];

const stats = [
  { value: 14, suffix: '+', label: 'Years Experience' },
  { value: 40, suffix: '+', label: 'Courses' },
  { value: 20, suffix: 'K+', label: 'Trained Students' },
  { value: 87, suffix: '%', label: 'Placed Students' },
  { value: 30, suffix: '+', label: 'Teachers' },
  { value: 9, suffix: '', label: 'Awards' },
];

const placements = [
  { name: 'Shubham Patil', company: 'Tata Consulting Engineers Limited', role: 'Piping Design Engineer', pkg: '6 LPA', qual: 'BE Mechanical Engineering', photo: U('2025/05/tit-india-home-placement-003.jpg') },
  { name: 'Momin Mohd. Saif Nisar Ahmed', company: 'Black and Veatch', role: 'E3D Piping Designer', pkg: '6 LPA', qual: 'SSC', photo: U('2025/05/tit-india-home-placement-001.jpg') },
  { name: 'Ashad Ansari', company: 'Effwa Infra & Research Ltd.', role: 'Piping Designer', pkg: '4 LPA', qual: 'SSC', photo: U('2025/05/tit-india-home-placement-004.jpg') },
  { name: 'Mahesh Gosavi', company: 'Tata Consulting Engineers Ltd', role: 'E3D Piping Design Engineer', pkg: '7.2 LPA', qual: 'Diploma in Electronics Engineering', photo: U('2025/05/titindia-placement-student-image-04-1.jpg') },
  { name: 'Aniket Agivale', company: 'Tech Turn', role: 'Piping Designer', pkg: '4 LPA', qual: 'SSC', photo: U('2025/05/tit-india-home-placement-002.jpg') },
  { name: 'Tushar Bhaidkar', company: 'Buoyancy Consultants & Engineering', role: 'Piping Designer', pkg: '5.5 LPA', qual: 'Diploma in Mechanical Engineering', photo: U('2025/05/titindia-placement-student-image-05-1.jpg') },
];

const features = [
  { title: 'Expert Teachers', icon: U('2025/05/teacher.gif'), text: 'Learn from faculty with real EPC project experience and strong academic credentials.' },
  { title: 'Trusted Certification', icon: U('2025/05/certificate.gif'), text: 'ISO 9001:2015 certified institute with certificates recognised by industry.' },
  { title: 'Minimal Fees', icon: U('2025/05/money-bag.gif'), text: 'Quality, job-oriented training at affordable fees with flexible payment options.' },
  { title: 'Employment Guidance', icon: U('2025/05/tutoring.gif'), text: 'One-to-one career counselling to choose the right discipline and path.' },
  { title: 'Placement Assistance', icon: U('2025/05/job-interview.gif'), text: 'Dedicated support to connect you with hiring partners after course completion.' },
  { title: 'Hands-On Training', icon: U('2025/05/training.gif'), text: 'Live projects, case studies and site visits so you learn by doing.' },
  { title: 'Placement Services Unit', icon: U('2025/05/online-education.gif'), text: 'A dedicated team that tracks openings and schedules interviews for students.' },
  { title: 'Profile & Interview Ready', icon: U('2025/05/resume.gif'), text: 'Resume building, mock interviews and personality development sessions.' },
];

const clients = ['Lyonde', 'Toyo Engineering', 'Specialist', 'Essar', 'Worley', 'Black & Veatch', 'Tata Consulting Engineers', 'KPM', 'Olaf', 'Lubrizol', 'Artson', 'Jacobs', 'Xyntech', 'Technip', 'Mott MacDonald', 'Techint', 'Valdel', 'SNC-Lavalin', 'Petrofac', 'Foster Wheeler', 'Maire Tecnimont', 'Gharda Chemicals', 'Tata Steel', 'Aker Solutions', 'Burns', 'Chemtex', 'Tata Chemicals', 'Reliance', 'Larsen & Toubro', 'L&T Hydrocarbon'];

const videoTestimonials = [
  ['Tushar Bhaidkar', '2025/05/tit-india-testimonial-video-thumbnail-11.png', '2025/05/tit-india-testimonial-video-thumbnail-11.mp4'],
  ['Shubham Patil', '2025/05/tit-india-testimonial-video-thumbnail-08.png'],
  ['Ashad Ansari', '2025/05/tit-india-testimonial-video-thumbnail-09.png'],
  ['Momin Mohd. Saif Nisar Ahmed', '2025/05/tit-india-testimonial-video-thumbnail-10.png'],
  ['Sekhar Kamble', '2025/05/tit-india-testimonials-video-004.png'],
  ['Aniket Agivale', '2025/05/Screenshot-2025-05-12-145817.png'],
  ['Shivani Kadam', '2025/05/tit-india-testimonials-video-002.png'],
  ['Rajiv Gaikar', '2025/05/tit-india-testimonial-video-thumbnail-07.png'],
  ['Vinay Chaudhary', '2025/05/tit-india-testimonials-video-003.png'],
  ['Tushar Kale', '2025/05/tit-india-testimonial-video-thumbnail-05.png'],
  ['Rupesh Bhoir', '2025/05/tit-india-testimonial-video-thumbnail-06.png'],
  ['Aditya Jagtap', '2025/05/tit-india-testimonial-video-thumbnail-11.png'],
  ['Ashish Ghane', '2025/05/tit-india-testimonial-video-thumbnail-08.png'],
].map(([name, thumb, video]) => ({ name, thumb: U(thumb), video: video ? U(video) : null }));

// Written testimonials. Short versions; run `npm run import` to pull the full original text.
const testimonials = [
  ['Neelam Desai', 'Piping Engineering', 'The course was industry oriented and mixed theory with real applications, which made every topic easy to relate to actual project work.'],
  ['Ajay Dalvi', 'Piping Engineering', 'The practicals gave me real-time exposure to how design work is done in the industry.'],
  ['Roshan Patil', 'PG Diploma', 'Workshops, seminars and industry visits were a regular part of the training.'],
  ['Vrinda Patil', 'PG Diploma', 'A well-equipped institute. With TIT’s training and support I got a job.'],
  ['Yogesh Sapkal', 'Structural Engineering', 'Lab sessions and software training built a strong understanding of construction.'],
  ['Mahendra Yadav', 'Process Engineering', 'MATLAB and process engineering training gave my career an early direction.'],
  ['Krithika Ganesan', 'PG Diploma', 'A skill-based diploma – the workshops and internship made me job-ready.'],
  ['Rushikesh Mali', 'Software', 'The placement cell and grooming sessions helped me land my job.'],
  ['Akshay Chavan', 'Software', 'Access to current engineering software and industry-relevant hands-on projects.'],
  ['Harpreet Singh', 'Piping Engineering', 'Practical design work on real-world projects helped me secure a job.'],
  ['Alisagar Shaikh', 'Piping Engineering', 'Design concepts were explained very clearly, with good PDMS software practice.'],
  ['Prajwal Shetty', 'PG Diploma', 'I overcame my stage fear, and the visit to an operating plant was a great experience.'],
  ['Vikas Chavre', 'PG Diploma', 'Excellent infrastructure and helpful, knowledgeable faculty.'],
  ['Sumukh Sardesai', 'PG Diploma', 'The training bridges the gap between academics and the workplace.'],
  ['Amol Palekar', 'PG Diploma', 'Comprehensive course content taught by industry-experienced faculty.'],
  ['Rijo Raju', 'PG Diploma', 'A good mix of theory and hands-on practice.'],
  ['Manoj Virkar', 'Piping Engineering', 'Design concepts were clear and I felt ready to work after the training.'],
  ['Siddhant Phukat', 'PG Diploma', 'Thorough, practical training that helped me get a job.'],
  ['Sunit Mhatre', 'PG Diploma', 'Useful for freshers as well as experienced professionals.'],
  ['Hemant Shende', 'PG Diploma', 'Outstanding infrastructure and skilled educators.'],
  ['Rupali Metkari', 'PG Diploma', 'Strong content, infrastructure and faculty – it builds real confidence.'],
  ['Sanket Khatu', 'PG Diploma', 'Well-structured content and highly experienced faculty.'],
  ['Geetesh Pardeshi', 'PG Diploma', 'Structured content that made my career planning much clearer.'],
  ['Swapnil Pansare', 'Piping Engineering', 'The faculty clarified design concepts and the content was very practical.'],
].map(([name, course, text]) => ({ name, course, text }));

const gallery = [
  '2025/05/IMG_20220511_114404.jpg', '2025/05/tit-india-serv-obj-img.gif', '2025/05/tit-india-home.jpg', '2025/05/tit-india-about-why-choose-2.jpg',
  '2025/05/IMG_20220511_114330.jpg', '2025/05/IMG_20220511_114345-1.jpg', '2025/05/titi-india-12.jpg', '2025/05/titi-india-11.jpg',
  '2025/05/titi-india-gallery.jpg', '2025/05/titi-india-03.jpg', '2025/05/titi-india-07.jpg', '2025/05/titi-india-09.jpg',
  '2025/05/tit-india-gallery-10.jpg', '2025/05/150.png', '2025/05/1-1.jpg', '2025/05/2.jpg', '2025/05/8.jpg', '2025/05/11.jpg',
  '2025/05/10.jpg', '2025/05/tit-india-faculty.jpg', '2025/05/15.jpg', '2025/05/tit-india-home-slider-02.jpg',
  '2025/05/tit-india-home-slider-01.jpg', '2025/05/tit-india-img-corporate-training-1.gif', '2025/05/breadcrumb-image.jpg',
  '2025/05/tit-india-img-corporate-training.gif', '2025/05/tit-india-home-banner.jpg', '2025/05/tit-india-about-banner.jpg',
  '2025/05/tit-india-about-why-choose-03.jpg', '2025/05/tit-india-about-why-choose.jpg', '2025/05/13.jpg', '2025/05/9.jpg',
  '2025/05/12.jpg', '2025/05/14.jpg', '2025/05/16.jpg', '2025/05/18.jpg', '2025/05/20.png', '2025/05/55.png', '2025/05/246.png',
  '2025/05/IMG_20220511_114037.jpg', '2025/05/tit-india-gallery-29.jpg', '2025/05/tit-india-gallery-30.jpg',
  '2025/05/tit-india-gallery-31.jpg', '2025/05/tit-india-gallery-32.jpg', '2025/05/tit-india-gallery-33.jpg',
  '2025/05/tit-india-gallery-34.jpg', '2025/05/tit-india-faculty-001-1.png', '2025/05/tit-india-galley-36.jpg',
  '2025/05/tit-india-gallery-image.jpg', '2025/07/tit-gallery-img-scaled.jpg', '2025/07/tit-gallery-img-1-scaled.jpg',
  '2026/01/tit-india-gallery-image-06.jpg', '2026/01/tit-india-gallery-image-05.jpg', '2026/01/tit-india-gallery-image-04.jpg',
  '2026/01/tit-india-gallery-image-03.jpg', '2026/01/tit-india-gallery-image-02.jpg', '2026/01/tit-india-gallery-image-01.jpg',
  '2026/06/20260607_140317-1-scaled.jpg', '2026/10/1.jpeg', '2026/10/2.jpeg', '2026/10/3.jpeg', '2026/10/4.jpeg', '2026/10/5.jpeg',
  '2026/10/6.jpeg', '2026/10/7.jpeg', '2025/05/global.jpg', '2025/05/business.jpg',
].map(U);

const services = [
  { title: 'Professional Training', text: 'Job-oriented PG diploma, software and drafting programmes delivered by industry practitioners.' },
  { title: 'Assignment Certification', text: 'Assessment of assignments and projects with certification that employers recognise.' },
  { title: 'Curriculum Design & Development', text: 'Industry-aligned curricula for colleges and organisations, updated with current codes and tools.' },
  { title: 'Corporate Training', text: 'Customised upskilling programmes for engineering teams, delivered on-site or online.' },
  { title: 'Site Visit', text: 'Guided visits to operating plants so students see design decisions in the real world.' },
  { title: 'Career Support Assistance', text: 'Resume building, interview preparation and placement support until you are hired.' },
];

module.exports = { site, nav, heroSlides, stats, placements, features, clients, videoTestimonials, testimonials, gallery, services, U };
