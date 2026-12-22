export type TimelinePhase = "JWT" | "CC" | "EC" | "RESIGNED";

export interface TimelineEntry
{
  period: string;
  title: string;
  detail?: string;
  phase: TimelinePhase;
}

export interface PublicMember
{
  name: string;
  post: string;
  photo?: string;
  quote?: string;
  linkedin?: string;
  instagram?: string;
  github?: string;
  memberSince?: string;
  timeline?: TimelineEntry[];
}

export const facultyCoordinators: PublicMember[] =
[
  {
    name: "Dr. Umashankar Rawat",
    post: "Professor in Department of CSE",
    linkedin: "https://www.linkedin.com/in/umashankar-rawat-41730a48/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_6,y_10,w_1068,h_1072/c_pad,w_1068,h_1456,g_north,b_gen_fill/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703160/csc_team/dr__umashankar_rawat.jpg"
  },
  {
    name: "Dr. Aditya Sinha",
    post: "Assistant Professor in Department of CSE",
    linkedin: "https://www.linkedin.com/in/aditya-sinha-ph-d-13261416/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto:good,w_660,c_limit/v1797815986/csc_team/dr__aditya_sinha.jpg"
  },
  {
    name: "Dr. Kavita Jhajharia",
    post: "Assistant Professor in Department of IT",
    linkedin: "https://www.linkedin.com/in/dr-kavita-jhajharia-85b703124/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto:good,w_660,c_limit/v1797815988/csc_team/dr__kavita_jhajharia.jpg"
  },
  {
    name: "Dr. Bagesh Kumar",
    post: "Assistant Professor in Department of IT",
    linkedin: "https://www.linkedin.com/in/bagesh-kumar-388008105",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto:good,w_660,c_limit/v1797815989/csc_team/dr__bagesh_kumar.jpg"
  }
];

export const dswMembers: PublicMember[] =
[
  {
    name: "Dr. Madhura Yadav",
    post: "Dean, Directorate of Student's Welfare",
    linkedin: "https://www.linkedin.com/in/dr-madhura-yadav-0b261118/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_pad,w_240,h_327,g_north,b_gen_fill/f_auto,q_auto:good,w_660,h_900,c_fill/v1797815992/csc_team/dr__madhura_yadav.jpg"
  },
  {
    name: "Dr. Pankaj Vyas",
    post: "Director, Directorate of Student's Welfare",
    linkedin: "https://www.linkedin.com/in/dr-pankaj-vyas-8092281a/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/f_auto,q_auto:good,w_660,c_limit/v1797815991/csc_team/dr__pankaj_vyas.jpg"
  },
  {
    name: "Dr. Sanchit Anand",
    post: "Assistant Director, Directorate of Student's Welfare",
    linkedin: "https://www.linkedin.com/in/dr-sanchit-anand-4a9112105/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1792703162/csc_team/dr__sanchit_anand.jpg"
  }
];

export const advisoryBoard: PublicMember[] =
[
  {
    name: "Rishabh Pandey",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_700,y_1040,w_1760,h_2400/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703165/csc_team/rishabh_pandey.jpg"
  },
  {
    name: "Arnab Roy",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_245,y_95,w_550,h_750/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703179/csc_team/arnab_roy.png"
  },
  {
    name: "Kuber Chhabra",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_2165,y_420,w_1650,h_2250/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703224/csc_team/kuber_chhabra.jpg"
  },
  {
    name: "Ganesh Kotwade",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_215,y_180,w_660,h_900/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703226/csc_team/ganesh_kotwade.jpg"
  },
  {
    name: "Pranav Upadhyay",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_252,y_325,w_506,h_690/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703228/csc_team/pranav_upadhyay.jpg"
  },
  {
    name: "Aditya Agrawal",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_122,y_0,w_672,h_917/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703233/csc_team/aditya_agrawal.png"
  },
  {
    name: "Anhadbani Anand",
    post: "Advisory",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_274,y_390,w_462,h_630/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703236/csc_team/anhadbani_anand.jpg"
  }
];

export const executiveBoard: PublicMember[] =
[
  {
    name: "Abhinav Trikha",
    post: "Chairperson",
    linkedin: "https://www.linkedin.com/in/abhinav-trikha-738a4a195/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_190,y_240,w_825,h_1125/f_auto,q_auto:good,w_660,h_900,c_fill/v1792731754/WhatsApp_Image_2026-09-27_at_10.44.36_PM_-_Abhinav_Trikha.jpg",
    memberSince: "Sep 2025",
    timeline:
    [
      { period: "Sep 2025 – Mar 2026", title: "Core Committee (CC)", detail: "Events", phase: "CC" },
      { period: "Mar 2026 – Present", title: "Executive Committee (EC)", detail: "Chairperson", phase: "EC" }
    ]
  },
  {
    name: "Ambika Seth",
    post: "Vice-Chairperson",
    quote: "Leading with vision, building with purpose, and securing what matters.",
    linkedin: "https://www.linkedin.com/in/ambika-seth-084149333",
    instagram: "https://www.instagram.com/_.ambikaseth._",
    github: "https://github.com/ambikaseth01",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_472,y_970,w_2090,h_2850/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702134/csc_team/ambika_seth.jpg",
    memberSince: "Sep 2024",
    timeline:
    [
      { period: "Nov 2024 – May 2025", title: "Junior Working Team (JWT)", detail: "Research JC", phase: "JWT" },
      { period: "May 2025 – Mar 2026", title: "Core Committee (CC)", detail: "Joint Head Events", phase: "CC" },
      { period: "Mar 2026 – Present", title: "Executive Committee (EC)", detail: "Vice-Chairperson", phase: "EC" }
    ]
  },
  {
    name: "Amritansh Srivastava",
    post: "General Secretary",
    linkedin: "https://www.linkedin.com/in/amritansh-srivastava-199b3b230",
    instagram: "https://www.instagram.com/amritanshsriv",
    github: "https://github.com/Amritansh176",
    quote: "Career should always be your second priority, College Society remains first",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/a_auto/c_crop,x_1050,y_1520,w_2200,h_3000/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703288/csc_team/amritansh_srivastava.jpg",
    memberSince: "Mar 2026",
    timeline:
    [
      { period: "Mar 2026 – Present", title: "Executive Committee (EC)", detail: "General Secretary", phase: "EC" }
    ]
  },
  {
    name: "Stuti Agrawal",
    post: "Treasurer",
    linkedin: "https://www.linkedin.com/in/stuti-agrawal-a71062333",
    instagram: "https://www.instagram.com/stuti4835/",
    github: "https://github.com/stutiagrawalManipal",
    quote: "Still becoming the person I once dreamed of being — slowly, imperfectly, but surely.",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_120,y_150,w_528,h_720/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703290/csc_team/stuti_agrawal.jpg",
    memberSince: "Dec 2024",
    timeline:
    [
      { period: "Nov 2024 – May 2025", title: "Junior Working Team (JWT)", detail: "Research", phase: "JWT" },
      { period: "May 2025 – Mar 2026", title: "Core Committee (CC)", detail: "Research", phase: "CC" },
      { period: "Mar 2026 – Present", title: "Executive Committee (EC)", detail: "Treasurer", phase: "EC" }
    ]
  },
  {
    name: "Harshit Raj Singh",
    post: "Executive Secretary",
    quote: "Vīra Bhogyā Vasundharā — dare, and the world is yours.",
    linkedin: "https://www.linkedin.com/in/harshit-raj-singh-613953335",
    instagram: "https://www.instagram.com/_.harshit._.17",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_1484,y_1540,w_1540,h_2100/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703298/csc_team/harshit_raj_singh.jpg",
    memberSince: "Oct 2024",
    timeline:
    [
      { period: "Nov 2024 – May 2025", title: "Junior Working Team (JWT)", detail: "Research", phase: "JWT" },
      { period: "May 2025 – Mar 2026", title: "Core Committee (CC)", detail: "Head of Research", phase: "CC" },
      { period: "Mar 2026 – Sep 2026", title: "Executive Committee (EC)", detail: "Technical Secretary", phase: "EC" },
      { period: "Sep 2026 – Present", title: "Executive Committee (EC)", detail: "Executive Secretary", phase: "EC" }
    ]
  },
  {
    name: "Arindam Sharma",
    post: "Operational Director",
    quote: "You either Win or Learn! You never Fail! Enjoy your college life before you enter the real life",
    linkedin: "https://www.linkedin.com/in/arindam-sharma-5906",
    instagram: "https://www.instagram.com/arindamsharma05/",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_182,y_220,w_2640,h_3600/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702235/csc_team/arindam_sharma.jpg",
    memberSince: "Sep 2026",
    timeline:
    [
      { period: "Sep 2026 – Present", title: "Executive Committee (EC)", detail: "Operational Director", phase: "EC" }
    ]
  }
];

export const communityManagers: PublicMember[] =
[
  {
    name: "Manish Kumar Pandey",
    post: "Community Manager",
    quote: "I don’t wait for a role to give me responsibility; I take responsibility and make the role matter.",
    linkedin: "https://www.linkedin.com/in/manish-kumar-pandey-a0ba98378",
    instagram: "https://www.instagram.com/itz.me_manish.7",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/v1791111026/IMG_20250521_071051_-_Manish_Kumar.jpg",
    memberSince: "Oct 2025",
    timeline:
    [
      { period: "Oct 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "Programs Team", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Community Manager", phase: "CC" }
    ]
  },
  {
    name: "Suhani Rusia",
    post: "Community Manager",
    quote: "Connect. Collaborate. Create.",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_190,y_135,w_462,h_630/f_auto,q_auto:good,w_660,h_900,c_fill/v1791111027/IMG-20250618-WA0009_-_Suhani_Rusia.jpg",
    memberSince: "2025",
    timeline:
    [
      { period: "Oct 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "Corporate", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Community Manager", phase: "CC" }
    ]
  }
];

export const heads: PublicMember[] =
[
  {
    name: "Parisikha Jain",
    post: "Head of Marketing",
    quote: "Creating, connecting, and turning ideas into something people remember.",
    linkedin: "https://www.linkedin.com/in/parisikha-jain-b46504413",
    instagram: "https://www.instagram.com/parisikha_20",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_284,y_364,w_484,h_660/f_auto,q_auto:good,w_660,h_900,c_fill/v1797816990/csc_team/parisikha_jain.jpg",
    memberSince: "Jul 2025",
    timeline:
    [
      { period: "Oct 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "JC, Marketing", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Head of Marketing", phase: "CC" }
    ]
  },
  {
    name: "Sarthak Agrawal",
    post: "Head of Research & Development",
    quote: "Some days are heavy, and that's okay.",
    linkedin: "https://www.linkedin.com/in/sarthak-agrawal-83074437b",
    instagram: "https://www.instagram.com/sarthak_leo2",
    github: "https://github.com/sarthak6244",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_118,y_420,w_484,h_660/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702136/csc_team/sarthak_agrawal.jpg",
    memberSince: "Sep 2025",
    timeline:
    [
      { period: "Oct 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "Research", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Head of R&D", phase: "CC" }
    ]
  },
  {
    name: "Suyash Sharma",
    post: "Head of Media",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_95,y_20,w_718,h_980/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703626/csc_team/suyash_sharma.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Head of Media", phase: "CC" }
    ]
  },
  {
    name: "Ananye Verma",
    post: "Head of Operations & Logistics",
    quote: "Always ready for an event !!",
    linkedin: "https://www.linkedin.com/in/ananye-verma-0b634237b",
    instagram: "https://www.instagram.com/ananyeverma_142",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_383,y_650,w_484,h_660/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702278/csc_team/ananye_verma.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Head of Operations & Logistics", phase: "CC" }
    ]
  }
];

export const jointHeads: PublicMember[] =
[
  {
    name: "Jyothi Anand",
    post: "Joint Head of Events",
    quote: "We are the masters of our fate and the captains of our souls",
    linkedin: "https://www.linkedin.com/in/jyothi-a-6884163b9",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_555,y_140,w_1320,h_1800/f_auto,q_auto:good,w_660,h_900,c_fill/v1791036411/Jyothi_Anand_-_Jyothi.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Events", phase: "CC" }
    ]
  },
  {
    name: "Vyom Agarwal",
    post: "Events Team",
    quote: "Hi, I’m Vyom Agarwal, a B.Tech Computer Science and Engineering student, with a growing interest in technology and its ability to solve real-world problems",
    linkedin: "https://www.linkedin.com/in/vyom-agarwal-b18049378",
    instagram: "https://www.instagram.com/vyom_agarwal_",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_965,y_880,w_1430,h_1950/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702104/csc_team/vyom_agarwal.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Events Team", phase: "CC" }
    ]
  },
  {
    name: "Harshit Dubey",
    post: "Joint Head of Programs",
    quote: "Tech in my mind, creativity in my lens, and leadership in everything I do.",
    linkedin: "https://www.linkedin.com/in/harshit-dubey-03073339b",
    instagram: "https://www.instagram.com/hars4t",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_102,y_120,w_1496,h_2040/f_auto,q_auto:good,w_660,h_900,c_fill/v1791110707/dubey_harshit.jpg",
    memberSince: "Sep 2025",
    timeline:
    [
      { period: "Oct 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "Programs Team", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Programs", phase: "CC" }
    ]
  },
  {
    name: "Samyukta Basu",
    post: "Joint Head of Marketing",
    quote: "Building, exploring, and leaving a little room for the unexpected.",
    linkedin: "https://www.linkedin.com/in/samyukta-basu-79656329a",
    instagram: "https://www.instagram.com/_samyukta__",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_772,y_110,w_1056,h_1440/f_auto,q_auto:good,w_660,h_900,c_fill/v1791012770/samyukta.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Marketing", phase: "CC" }
    ]
  },
  {
    name: "Rudra Pratap Singh",
    post: "Joint Head of Technical",
    quote: "Expect disappointment so that you can never be disappointed",
    linkedin: "https://www.linkedin.com/in/rudra-pratap-singh-8523502b6",
    instagram: "https://www.instagram.com/rudrapratapsingh.725",
    github: "https://github.com/Rudra-25-12",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_260,y_50,w_1760,h_2400/f_auto,q_auto:good,w_660,h_900,c_fill/v1791026178/IMG_0413_-_Rudra_Pratap_Singh.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Technical", phase: "CC" }
    ]
  },
  {
    name: "Ojash Bhatnagar",
    post: "Joint Head of Technical",
    quote: "Here for the plot",
    linkedin: "https://www.linkedin.com/in/ojash-bhatnagar-35b37a380",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_350,y_110,w_1540,h_2100/f_auto,q_auto:good,w_660,h_900,c_fill/v1791111189/IMG_20260905_010414_-_Ojash_Bhatnagar.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Technical", phase: "CC" }
    ]
  },
  {
    name: "Pradyumn Kabra",
    post: "Joint Head of Technical",
    quote: "Turning ideas into code, and challenges into opportunities.",
    linkedin: "https://www.linkedin.com/in/pradyumn-kabra-b17386233/",
    instagram: "https://www.instagram.com/pradyumn.ka6ra",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_200,y_75,w_352,h_480/f_auto,q_auto:good,w_660,h_900,c_fill/v1791111062/pradyumn.jpg",
    memberSince: "Dec 2025",
    timeline:
    [
      { period: "Dec 2025 – May 2026", title: "Junior Working Team (JWT)", detail: "Events", phase: "JWT" },
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Technical", phase: "CC" }
    ]
  },
  {
    name: "Shubhangi Kesharwani",
    post: "Joint Head of Research & Development",
    quote: "A lifelong apprentice to the art of figuring things out.",
    linkedin: "https://www.linkedin.com/in/shubhangi-kesharwani-363189383/",
    instagram: "https://www.instagram.com/shubhangik_21/",
    github: "https://github.com/ShubhangiK06",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_73,y_4,w_484,h_660/f_auto,q_auto:good,w_660,h_900,c_fill/v1791014825/Me_-_Shubhangi_Kesharwani.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of R&D", phase: "CC" }
    ]
  },
  {
    name: "Riya Kumari",
    post: "Joint Head of Research & Development",
    quote: "Books taught me that softness and strength can coexist. I’ve been a fan of both ever since.",
    linkedin: "https://www.linkedin.com/in/riya-kumari-5b302239a",
    github: "https://github.com/riyakumarif5-stack",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_78,y_4,w_495,h_675/f_auto,q_auto:good,w_660,h_900,c_fill/v1791014825/Riyakumari3_-_Riya_Kumari.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of R&D", phase: "CC" }
    ]
  },
  {
    name: "Nitigya Surana",
    post: "Joint Head of Graphic Design",
    quote: "Design is not just what it looks like and feels like. Design is how it works",
    linkedin: "https://www.linkedin.com/in/nitigya-surana-5b75a3379",
    instagram: "https://www.instagram.com/nitigya_0607",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_695,y_560,w_2090,h_2850/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702258/csc_team/nitigya_surana.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Graphic Design", phase: "CC" }
    ]
  },
  {
    name: "Aamya Sinha",
    post: "Graphic Design Team",
    quote: "Every human is the writer of their own story.",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_294,y_417,w_462,h_630/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702188/csc_team/aamya_sinha.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Graphic Design Team", phase: "CC" }
    ]
  },
  {
    name: "Aadarsh Kumar",
    post: "Graphic Design Team",
    quote: "Jack of all trait master of none but often times better than master of one",
    instagram: "https://www.instagram.com/aadarsh.kur",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_685,y_1480,w_2750,h_3750/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702224/csc_team/aadarsh_kumar.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Graphic Design Team", phase: "CC" }
    ]
  },
  {
    name: "Nileshwari Patil",
    post: "Joint Head of Media",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_220,y_20,w_540,h_556/c_pad,w_540,h_736,g_north,b_gen_fill:prompt_continue%20blue%20and%20white%20floral%20kurti/f_jpg,q_auto:good/v1797952867/csc_team/nileshwari_patil_2.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Media", phase: "CC" }
    ]
  },
  {
    name: "Pranjal Patel",
    post: "Joint Head of Media",
    quote: "The reward for good work is more work.",
    linkedin: "https://www.linkedin.com/in/pranjal-patel-53b272375",
    instagram: "https://www.instagram.com/pranjalpatel._",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/a_auto/c_crop,x_1650,y_2250,w_2090,h_2850/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702253/csc_team/pranjal_patel.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Joint Head of Media", phase: "CC" }
    ]
  }
];

export const seniorCoordinators: PublicMember[] =
[
  {
    name: "Mayank Pramanick",
    post: "Senior Coordinator of Programs",
    instagram: "wh00_mayankk",
    quote: "Just here to build cool stuff with cool people",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_143,y_260,w_330,h_450/f_auto,q_auto:good,w_660,h_900,c_fill/v1797818999/csc_team/mayank_pramanick.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator of Programs", phase: "CC" }
    ]
  },
  {
    name: "Jiya Chhabra",
    post: "Senior Coordinator Marketing",
    quote: "Somewhere between figuring it all out and making it happen.",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/a_auto/c_crop,x_460,y_850,w_1540,h_2100/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702241/csc_team/jiya_chhabra.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Marketing", phase: "CC" }
    ]
  },
  {
    name: "Aditya Tripathi",
    post: "Senior Coordinator Technical",
    quote: "Turning curiosity into code and ideas into reality.",
    linkedin: "http://www.linkedin.com/in/aditya-tripathi-922a2429a",
    instagram: "aditya._tripathi._",
    github: "Aditya6743",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_214,y_47,w_733,h_1000/f_auto,q_auto:good,w_660,h_900,c_fill/v1791033820/Lodu_aditya.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Technical", phase: "CC" }
    ]
  },
  {
    name: "Mohammad Faisal",
    post: "Senior Coordinator Technical",
    photo: "",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Technical", phase: "CC" }
    ]
  },
  {
    name: "Satyam Jha",
    post: "Senior Coordinator Research & Development",
    linkedin: "https://www.linkedin.com/in/satyam-jha-26b310301",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_73,y_145,w_814,h_1110/f_auto,q_auto:good,w_660,h_900,c_fill/v1792703396/csc_team/satyam_jha.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator R&D", phase: "CC" }
    ]
  },
  {
    name: "Shashank Agrawal",
    post: "Senior Coordinator Operations & Logistics",
    quote: "Learning today, building tomorrow.",
    linkedin: "https://www.linkedin.com/in/shashank-agrawal-026b34368",
    instagram: "https://www.instagram.com/shashankagarwal1103",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_680,y_1350,w_1760,h_2400/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702119/csc_team/shashank_agrawal.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Operations & Logistics", phase: "CC" }
    ]
  },
  {
    name: "Lav Goyal",
    post: "Senior Coordinator Operations & Logistics",
    quote: "I believe every frame has a story worth telling.",
    linkedin: "https://www.linkedin.com/in/lav-goyal-5a7215416",
    instagram: "https://www.instagram.com/lavv.goyal",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_491,y_900,w_2090,h_2850/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702158/csc_team/lav_goyal.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Operations & Logistics", phase: "CC" }
    ]
  },
  {
    name: "Adarsh Raj",
    post: "Senior Coordinator Media",
    quote: "A little curious, a little chaotic, and always evolving.",
    photo: "https://res.cloudinary.com/oam5zdcg/image/upload/c_crop,x_535,y_680,w_1870,h_2550/f_auto,q_auto:good,w_660,h_900,c_fill/v1792702216/csc_team/adarsh_raj.jpg",
    memberSince: "May 2026",
    timeline:
    [
      { period: "May 2026 – Present", title: "Core Committee (CC)", detail: "Senior Coordinator Media", phase: "CC" }
    ]
  }
];
