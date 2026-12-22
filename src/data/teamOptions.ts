export const TEAM_POSITION_OPTIONS: { value: "EC" | "CC"; label: string }[] =
[
  { value: "EC", label: "EC (Executive Committee)" },
  { value: "CC", label: "CC (Core Committee)" }
];

export const TEAM_DOMAIN_OPTIONS: string[] =
[
  "EC (Executive Committee)",
  "Community Manager",
  "Tech",
  "R&D",
  "Operations and Logistics",
  "Marketing",
  "Corporate Affairs",
  "Programs",
  "Media",
  "Events",
  "GD",
  "Curations"
];

export const TEAM_DESIGNATION_GROUPS: { label: string; options: string[] }[] =
[
  {
    label: "Executive Committee (EC)",
    options:
    [
      "Chairperson",
      "Vice-Chairperson",
      "General Secretary",
      "Treasurer",
      "Executive Secretary",
      "Technical Secretary",
      "Operational Director",
      "Managing Director",
      "Art Director"
    ]
  },
  {
    label: "Community Managers",
    options:
    [
      "Community Manager"
    ]
  },
  {
    label: "Heads",
    options:
    [
      "Technical Head",
      "Head of Technical",
      "Head of Research & Development",
      "Head of Operations & Logistics",
      "Head of Marketing",
      "Head of Corporate Affairs",
      "Head of Programs",
      "Head of Media",
      "Head of Events",
      "Head of Curations",
      "Head of Graphic Design"
    ]
  },
  {
    label: "Joint Heads",
    options:
    [
      "Joint Head of Technical",
      "Joint Head of Research & Development",
      "Joint Head of Operations & Logistics",
      "Joint Head of Marketing",
      "Joint Head of Corporate Affairs",
      "Joint Head of Programs",
      "Joint Head of Media",
      "Joint Head of Events",
      "Joint Head of Graphic Design"
    ]
  },
  {
    label: "Senior Coordinators",
    options:
    [
      "Senior Coordinator Technical",
      "Senior Coordinator Research & Development",
      "Senior Coordinator Operations & Logistics",
      "Senior Coordinator Marketing",
      "Senior Coordinator Media",
      "Senior Coordinator of Programs",
      "Senior Coordinator Corporate Affairs",
      "Senior Coordinator Events"
    ]
  },
  {
    label: "Team / Coordinators",
    options:
    [
      "Events Team",
      "Graphic Design Team",
      "Marketing Team",
      "Tech Team",
      "Media Team",
      "Operations & Logistics Team",
      "Programs Team",
      "Corporate Affairs Team"
    ]
  }
];
