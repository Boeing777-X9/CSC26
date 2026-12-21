export interface MujCourseGroup
{
  label: string;
  courses: string[];
}

export const MUJ_COURSE_GROUPS: MujCourseGroup[] =
[
  {
    label: "Engineering (B.Tech)",
    courses:
    [
      "B.Tech Computer Science and Engineering",
      "B.Tech CSE (Artificial Intelligence & Machine Learning)",
      "B.Tech CSE (Data Science)",
      "B.Tech CSE (Cyber Security)",
      "B.Tech CSE (IoT & Intelligent Systems)",
      "B.Tech Information Technology",
      "B.Tech Computer & Communication Engineering",
      "B.Tech Data Science & Engineering",
      "B.Tech Electronics & Communication Engineering",
      "B.Tech Electronics & Computer Engineering",
      "B.Tech VLSI Design & Technology",
      "B.Tech Electrical & Electronics Engineering",
      "B.Tech Mechanical Engineering",
      "B.Tech Mechatronics Engineering",
      "B.Tech Robotics & Artificial Intelligence",
      "B.Tech Automobile Engineering",
      "B.Tech Civil Engineering",
      "B.Tech Chemical Engineering",
      "B.Tech Biotechnology"
    ]
  },
  {
    label: "Computer Applications & Postgraduate Tech",
    courses:
    [
      "BCA (Bachelor of Computer Applications)",
      "BCA (Hons.) Data Science / Cyber Security",
      "MCA (Master of Computer Applications)",
      "M.Tech Computer Science and Engineering",
      "M.Tech Data Science",
      "M.Tech Information Security",
      "M.Tech Structural / Environmental / Industrial Engineering"
    ]
  },
  {
    label: "Management & Commerce",
    courses:
    [
      "BBA (Bachelor of Business Administration)",
      "BBA (Hons.) Analytics / Finance / Marketing",
      "BBA Hospitality & Tourism Operations",
      "B.Com (Bachelor of Commerce)",
      "B.Com (Hons.) Accounting / FinTech",
      "MBA (Master of Business Administration)",
      "M.Com"
    ]
  },
  {
    label: "Law",
    courses:
    [
      "B.A. LL.B. (Hons.)",
      "B.B.A. LL.B. (Hons.)",
      "LL.B. (3 Years)",
      "LL.M."
    ]
  },
  {
    label: "Architecture, Planning & Design",
    courses:
    [
      "B.Arch (Bachelor of Architecture)",
      "B.Des Fashion Design",
      "B.Des Interior Design",
      "B.Des Communication Design",
      "M.Arch / M.Des"
    ]
  },
  {
    label: "Sciences",
    courses:
    [
      "B.Sc (Hons.) Biotechnology",
      "B.Sc (Hons.) Microbiology",
      "B.Sc (Hons.) Physics / Chemistry / Mathematics",
      "B.Sc (Hons.) Psychology",
      "M.Sc Biotechnology / Microbiology / Data Science / Chemistry / Physics"
    ]
  },
  {
    label: "Arts, Media & Hospitality",
    courses:
    [
      "B.A. Journalism & Mass Communication (BJMC)",
      "B.A. (Hons.) Economics / English / Psychology / Liberal Arts",
      "BHM (Bachelor of Hotel Management)",
      "M.A. Journalism & Mass Communication / Economics / English"
    ]
  },
  {
    label: "Other",
    courses:
    [
      "Ph.D. / Research Scholar",
      "Other MUJ Program"
    ]
  }
];

export interface AcademicYearResult
{
  year: number;
  label: string;
  batchYear: number;
}

const ORDINALS = ["1st", "2nd", "3rd", "4th", "5th", "6th"];

export function calculateYearFromRegNo(
  rawRegNo: string,
  referenceDate: Date = new Date()
): AcademicYearResult | null
{
  const trimmed = rawRegNo.trim();
  const match = trimmed.match(/^(\d{2})/);
  if (!match)
  {
    return null;
  }

  const twoDigits = Number.parseInt(match[1], 10);
  const batchYear = 2000 + twoDigits;
  const currentYear = referenceDate.getFullYear();
  const academicStartYear = referenceDate.getMonth() >= 6 ? currentYear : currentYear - 1;
  const computedYear = academicStartYear - batchYear + 1;

  if (computedYear < 1 || computedYear > 6)
  {
    return null;
  }

  return (
  {
    year: computedYear,
    label: `${ORDINALS[computedYear - 1]} Year`,
    batchYear
  });
}

export function extractUtrFromOcrText(rawText: string): string | null
{
  const normalized = rawText.replace(/\r/g, "\n");

  const labeledPatterns =
  [
    /(?:utr(?:\s*(?:no|number|id))?|upi\s*(?:transaction\s*(?:id|no)|ref(?:\s*(?:no|id))?)|rrn)\s*[:#\-]?\s*([A-Z0-9]{10,22})/i,
    /(?:transaction\s*(?:id|no|ref)|txn\s*(?:id|no)|payment\s*id|ref(?:erence)?\s*(?:no|id|#))\s*[:#\-]?\s*([A-Z0-9_]{10,24})/i
  ];

  for (const pattern of labeledPatterns)
  {
    const match = normalized.match(pattern);
    if (match?.[1])
    {
      const candidate = match[1].replace(/[^A-Za-z0-9_]/g, "");
      if (/\d{6,}/.test(candidate) || /^pay_[A-Za-z0-9]+$/i.test(candidate))
      {
        return candidate;
      }
    }
  }

  const razorpayIdMatch = normalized.match(/\b(pay_[A-Za-z0-9]{10,20})\b/i);
  if (razorpayIdMatch?.[1])
  {
    return razorpayIdMatch[1];
  }

  const spacedDigitsText = normalized.replace(/(\d{4})\s+(\d{4})\s+(\d{4})/g, "$1$2$3");
  const twelveDigitMatches = spacedDigitsText.match(/\b[1-9]\d{11}\b/g);
  if (twelveDigitMatches && twelveDigitMatches.length > 0)
  {
    const filtered = twelveDigitMatches.find((num) => !num.startsWith("91"));
    return filtered ?? twelveDigitMatches[0];
  }

  return null;
}
