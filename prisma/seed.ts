// Seeds 10 FICTIONAL demonstration profiles. Safe to run repeatedly (upserts by email/slug).
//
// Optional login accounts for evaluators are created only when passwords are provided:
//   SEED_DEMO_PASSWORD   -> student account demo.student@example.com (empty profile, to try the full flow)
//   SEED_ADMIN_PASSWORD  -> admin account (first address in ADMIN_EMAILS)

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient, type AcademicLevel } from "../src/generated/prisma/client";
import { buildSearchText } from "../src/lib/search-text";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type Demo = {
  slug: string;
  name: string;
  headline: string;
  bio: string;
  school: string;
  grade: string;
  academicLevel: AcademicLevel;
  skills: string[];
  researchInterests: string[];
  subjects: string[];
  featured: boolean;
  research: { title: string; organization: string | null; role: string | null; period: string | null; description: string }[];
  projects: { title: string; description: string; technologies: string[]; url: string | null }[];
  achievements: { title: string; description: string | null; year: string | null }[];
};

const demos: Demo[] = [
  {
    slug: "aarav-mehta-demo",
    name: "Aarav Mehta",
    headline: "Student Researcher | Machine Learning for Medical Imaging",
    bio: "Aarav is a Grade 12 student exploring how convolutional neural networks can help detect early signs of diabetic retinopathy. Under PhD mentorship he trained and evaluated models on a public retinal image dataset and wrote up his findings as a short research paper.",
    school: "Sample Public School, Pune",
    grade: "Grade 12",
    academicLevel: "GRADE_12",
    skills: ["Python", "PyTorch", "Machine Learning", "Data analysis", "Scientific writing"],
    researchInterests: ["Medical imaging", "Computer vision", "Fairness in AI"],
    subjects: ["Artificial Intelligence & Machine Learning", "Medicine & Health"],
    featured: true,
    research: [
      {
        title: "Early detection of diabetic retinopathy with CNNs",
        organization: "Buildemics research programme (sample)",
        role: "Student researcher",
        period: "May – Aug 2026",
        description: "Compared three CNN architectures on a public fundus image dataset and analysed where the models failed across image-quality levels.",
      },
    ],
    projects: [
      {
        title: "RetinaScan",
        description: "A small web demo that classifies retinal images and highlights the regions the model focused on using Grad-CAM.",
        technologies: ["Python", "PyTorch", "Streamlit"],
        url: null,
      },
    ],
    achievements: [{ title: "School science fair — first place (sample)", description: null, year: "2025" }],
  },
  {
    slug: "meera-iyer-demo",
    name: "Meera Iyer",
    headline: "Climate Data Researcher | Urban Heat Islands",
    bio: "Meera is a Grade 11 student studying how green cover affects surface temperatures in Indian cities. She combined open satellite data with ward-level maps to estimate cooling from parks and tree cover.",
    school: "Sample International School, Chennai",
    grade: "Grade 11",
    academicLevel: "GRADE_11",
    skills: ["Python", "GIS", "Remote sensing", "Pandas", "Data visualisation"],
    researchInterests: ["Urban heat islands", "Climate adaptation", "Remote sensing"],
    subjects: ["Climate & Environment"],
    featured: true,
    research: [
      {
        title: "Green cover and land surface temperature in Chennai",
        organization: "Buildemics research programme (sample)",
        role: "Student researcher",
        period: "2026",
        description: "Measured the relationship between vegetation index and land surface temperature across city wards using satellite imagery.",
      },
    ],
    projects: [
      {
        title: "HeatMap Chennai",
        description: "An interactive map that shows estimated surface temperatures and tree cover by ward.",
        technologies: ["Python", "QGIS", "Leaflet"],
        url: null,
      },
    ],
    achievements: [],
  },
  {
    slug: "kabir-singh-demo",
    name: "Kabir Singh",
    headline: "Robotics Builder | Low-cost Assistive Devices",
    bio: "Kabir is a Grade 10 student who designs low-cost robotic aids. His current project is a 3D-printed robotic gripper controlled by muscle signals, built for under ₹5,000.",
    school: "Sample Senior Secondary School, Delhi",
    grade: "Grade 10",
    academicLevel: "GRADE_10",
    skills: ["Arduino", "C++", "3D printing", "CAD", "Electronics"],
    researchInterests: ["Assistive technology", "Human–robot interaction"],
    subjects: ["Robotics & Engineering"],
    featured: false,
    research: [],
    projects: [
      {
        title: "EMG-controlled gripper",
        description: "A 3D-printed gripper driven by a servo and controlled by forearm muscle signals read through a low-cost EMG sensor.",
        technologies: ["Arduino", "C++", "Fusion 360"],
        url: null,
      },
      {
        title: "Line-following delivery bot",
        description: "A classroom delivery robot that follows taped routes and stops at marked stations.",
        technologies: ["Arduino", "C++"],
        url: null,
      },
    ],
    achievements: [{ title: "Regional robotics olympiad — finalist (sample)", description: null, year: "2026" }],
  },
  {
    slug: "ananya-rao-demo",
    name: "Ananya Rao",
    headline: "Biotechnology Student | Plant Microbiomes",
    bio: "Ananya is a Grade 12 student investigating how soil bacteria influence the growth of millet seedlings under drought stress. She ran controlled pot experiments and analysed growth data with her mentor.",
    school: "Sample Junior College, Bengaluru",
    grade: "Grade 12",
    academicLevel: "GRADE_12",
    skills: ["Lab techniques", "Experimental design", "R", "Statistics"],
    researchInterests: ["Plant–microbe interactions", "Sustainable agriculture"],
    subjects: ["Biology & Biotechnology", "Climate & Environment"],
    featured: true,
    research: [
      {
        title: "Soil bacteria and drought tolerance in millets",
        organization: "Buildemics research programme (sample)",
        role: "Student researcher",
        period: "Jan – Apr 2026",
        description: "Designed a controlled pot experiment and used R to compare root length and biomass between inoculated and control seedlings.",
      },
    ],
    projects: [],
    achievements: [{ title: "National science essay competition — honourable mention (sample)", description: null, year: "2025" }],
  },
  {
    slug: "rohan-das-demo",
    name: "Rohan Das",
    headline: "Computer Science Student | Algorithms and Open Source",
    bio: "Rohan is a Grade 11 student interested in algorithms and developer tools. He contributes small fixes to open-source projects and built a visualiser that helps classmates understand graph algorithms.",
    school: "Sample Model School, Kolkata",
    grade: "Grade 11",
    academicLevel: "GRADE_11",
    skills: ["TypeScript", "React", "Algorithms", "Git"],
    researchInterests: ["Graph algorithms", "Computer science education"],
    subjects: ["Computer Science"],
    featured: false,
    research: [],
    projects: [
      {
        title: "GraphViz Playground",
        description: "A browser tool that animates BFS, DFS and Dijkstra's algorithm step by step on graphs you draw.",
        technologies: ["TypeScript", "React"],
        url: null,
      },
    ],
    achievements: [],
  },
  {
    slug: "sara-khan-demo",
    name: "Sara Khan",
    headline: "Economics Researcher | Microfinance and Women's Livelihoods",
    bio: "Sara is a Grade 12 student examining how access to microfinance relates to income stability for women-led households. She analysed public survey data and interviewed members of a local self-help group.",
    school: "Sample Girls' High School, Hyderabad",
    grade: "Grade 12",
    academicLevel: "GRADE_12",
    skills: ["Econometrics", "Excel", "Stata", "Survey design"],
    researchInterests: ["Development economics", "Financial inclusion"],
    subjects: ["Economics", "Social Sciences"],
    featured: false,
    research: [
      {
        title: "Microfinance access and household income stability",
        organization: null,
        role: "Independent researcher with mentor",
        period: "2026",
        description: "Ran regressions on public household survey data and complemented them with interviews.",
      },
    ],
    projects: [],
    achievements: [{ title: "Inter-school economics quiz — winner (sample)", description: null, year: "2026" }],
  },
  {
    slug: "ishaan-verma-demo",
    name: "Ishaan Verma",
    headline: "Social Science Student | Social Media and Teen Wellbeing",
    bio: "Ishaan is a Grade 10 student studying how screen-time patterns relate to sleep and mood in teenagers. He designed an anonymous survey for students in his city and analysed the responses.",
    school: "Sample Academy, Jaipur",
    grade: "Grade 10",
    academicLevel: "GRADE_10",
    skills: ["Survey design", "Google Sheets", "Statistics", "Research ethics"],
    researchInterests: ["Adolescent wellbeing", "Digital media"],
    subjects: ["Social Sciences", "Psychology"],
    featured: false,
    research: [],
    projects: [
      {
        title: "Screen time and sleep survey",
        description: "An anonymous survey with 200 responses, analysed for links between bedtime phone use and self-reported sleep quality.",
        technologies: ["Google Forms", "Google Sheets"],
        url: null,
      },
    ],
    achievements: [],
  },
  {
    slug: "diya-nair-demo",
    name: "Diya Nair",
    headline: "Physics Student | Exoplanet Transit Photometry",
    bio: "Diya is a Grade 12 student who analyses public telescope data to detect exoplanet transits. She wrote a light-curve pipeline and confirmed the transit of a known planet from raw data.",
    school: "Sample Vidyalaya, Kochi",
    grade: "Grade 12",
    academicLevel: "GRADE_12",
    skills: ["Python", "NumPy", "Astropy", "Data analysis"],
    researchInterests: ["Exoplanets", "Astrophysics", "Signal processing"],
    subjects: ["Physics"],
    featured: true,
    research: [
      {
        title: "Recovering exoplanet transits from public light curves",
        organization: "Buildemics research programme (sample)",
        role: "Student researcher",
        period: "Jun – Sep 2026",
        description: "Built a detrending and box-least-squares pipeline and recovered the orbital period of a known exoplanet.",
      },
    ],
    projects: [
      {
        title: "TransitFinder",
        description: "A Python notebook pipeline that cleans light curves and searches them for periodic transit dips.",
        technologies: ["Python", "Astropy", "Matplotlib"],
        url: null,
      },
    ],
    achievements: [],
  },
  {
    slug: "vihaan-gupta-demo",
    name: "Vihaan Gupta",
    headline: "Young Scientist | Water Quality Testing",
    bio: "Vihaan is a Grade 8 student who tested water samples from local lakes for pH, turbidity and nitrates, and compared the results across seasons.",
    school: "Sample Middle School, Lucknow",
    grade: "Grade 8",
    academicLevel: "GRADE_8",
    skills: ["Field sampling", "Lab safety", "Data recording"],
    researchInterests: ["Water quality", "Environmental chemistry"],
    subjects: ["Chemistry", "Climate & Environment"],
    featured: false,
    research: [],
    projects: [
      {
        title: "Lake water through the seasons",
        description: "Monthly water tests at three lakes, recorded in a shared spreadsheet and charted to show seasonal changes.",
        technologies: ["Test kits", "Google Sheets"],
        url: null,
      },
    ],
    achievements: [],
  },
  {
    slug: "tara-joshi-demo",
    name: "Tara Joshi",
    headline: "Mathematics Student | Game Theory and Voting Systems",
    bio: "Tara is a Grade 11 student comparing voting systems using simulations. She modelled how ranked-choice and plurality voting behave when voters act strategically.",
    school: "Sample Higher Secondary School, Ahmedabad",
    grade: "Grade 11",
    academicLevel: "GRADE_11",
    skills: ["Python", "Probability", "Simulation", "LaTeX"],
    researchInterests: ["Game theory", "Social choice"],
    subjects: ["Mathematics", "Economics"],
    featured: false,
    research: [],
    projects: [
      {
        title: "Voting systems simulator",
        description: "Monte Carlo simulations comparing election outcomes under plurality, ranked-choice and approval voting.",
        technologies: ["Python", "NumPy"],
        url: null,
      },
    ],
    achievements: [{ title: "State mathematics olympiad — merit certificate (sample)", description: null, year: "2025" }],
  },
];

async function upsertUser(email: string, name: string, role: "STUDENT" | "ADMIN", password?: string) {
  const user = await prisma.user.upsert({
    where: { email },
    update: { name, role },
    create: { id: randomUUID(), email, name, role, emailVerified: true },
  });
  if (password) {
    const hashed = await hashPassword(password);
    const existing = await prisma.account.findFirst({ where: { userId: user.id, providerId: "credential" } });
    if (existing) await prisma.account.update({ where: { id: existing.id }, data: { password: hashed } });
    else
      await prisma.account.create({
        data: { id: randomUUID(), userId: user.id, accountId: user.id, providerId: "credential", password: hashed },
      });
  }
  return user;
}

async function main() {
  const now = new Date();
  for (const d of demos) {
    const user = await upsertUser(`${d.slug}@example.com`, d.name, "STUDENT");
    const data = {
      name: d.name,
      headline: d.headline,
      bio: d.bio,
      school: d.school,
      grade: d.grade,
      academicLevel: d.academicLevel,
      skills: d.skills,
      skillTags: d.skills.map((s) => s.toLowerCase()),
      researchInterests: d.researchInterests,
      subjects: d.subjects,
      research: d.research,
      achievements: d.achievements,
      links: { github: null, linkedin: null, portfolio: null, other: [] },
      showSchool: true,
      showEmail: false,
      consentGiven: true,
      consentUpdatedAt: now,
      status: "PUBLISHED" as const,
      publishedAt: now,
      isFeatured: d.featured,
      featuredAt: d.featured ? now : null,
      isDemo: true,
      searchText: buildSearchText({ ...d, showSchool: true }),
    };
    const profile = await prisma.studentProfile.upsert({
      where: { slug: d.slug },
      update: data,
      create: { ...data, slug: d.slug, userId: user.id },
    });
    await prisma.profileProject.deleteMany({ where: { profileId: profile.id } });
    await prisma.profileProject.createMany({
      data: d.projects.map((p, i) => ({ ...p, profileId: profile.id, position: i })),
    });
  }
  console.log(`Seeded ${demos.length} fictional demo profiles.`);

  if (process.env.SEED_DEMO_PASSWORD) {
    await upsertUser("demo.student@example.com", "Demo Student", "STUDENT", process.env.SEED_DEMO_PASSWORD);
    console.log("Demo student login: demo.student@example.com");
  }
  const adminEmail = (process.env.ADMIN_EMAILS ?? "").split(",")[0]?.trim();
  if (process.env.SEED_ADMIN_PASSWORD && adminEmail) {
    await upsertUser(adminEmail, "Buildemics Admin", "ADMIN", process.env.SEED_ADMIN_PASSWORD);
    console.log(`Admin login: ${adminEmail}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
