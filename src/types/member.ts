import type { TimelineEntry } from "@/data/publicTeam";

export interface MemberRecord
{
  userId?: string;
  name: string;
  position: "EC" | "CC";
  team: string;
  post: string;
  status: "active" | "resigned";
  resignedAt?: string;
  dob?: string;
  branchCourse?: string;
  outlookId?: string;
  registrationNo?: string;
  gmail?: string;
  previousJwt?: string;
  previousCc?: string;
  memberSince: string;
  linkedin?: string;
  instagram?: string;
  github?: string;
  quote?: string;
  photo?: string;
  displayOrder?: number | null;
  timeline: TimelineEntry[];
}

export interface MemberPreviewOption
{
  name: string;
  post: string;
  status: "active" | "resigned";
  resignedAt?: string;
}
