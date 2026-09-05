export type ParsedExperience = {
  title: string;
  company: string;
  startDate: string | null;
  endDate: string | null;
  current: boolean;
  description: string;
};

export type ParsedEducation = {
  school: string;
  degree: string;
  field: string;
  startYear: number | null;
  endYear: number | null;
};

export type ParsedCv = {
  fullName: string | null;
  headline: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  bio: string | null;
  skills: string[];
  languages: string[];
  certifications: string[];
  links: { label: string; url: string }[];
  experiences: ParsedExperience[];
  educations: ParsedEducation[];
  yearsExperience: number | null;
};

/**
 * Swappable CV parser. The heuristic implementation needs no API key; an LLM
 * implementation can be dropped in behind the same contract.
 */
export interface CvParser {
  readonly name: string;
  parse(text: string): Promise<ParsedCv>;
}

export const EMPTY_CV: ParsedCv = {
  fullName: null,
  headline: null,
  email: null,
  phone: null,
  location: null,
  bio: null,
  skills: [],
  languages: [],
  certifications: [],
  links: [],
  experiences: [],
  educations: [],
  yearsExperience: null,
};
