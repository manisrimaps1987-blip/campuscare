export const COMPLAINT_CATEGORIES = [
  'IT Support',
  'Infrastructure',
  'Electrical',
  'Hostel',
  'Library',
  'Academic Support',
  'General',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number];

export const COMPLAINT_STATUSES = [
  'Pending',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const DEPARTMENTS = [
  'IT Support',
  'Maintenance',
  'Electrical',
  'Hostel Management',
  'Library',
  'Academic Department',
  'General Administration',
] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const CATEGORY_TO_DEPARTMENT: Record<ComplaintCategory, Department> = {
  'IT Support': 'IT Support',
  Infrastructure: 'Maintenance',
  Electrical: 'Electrical',
  Hostel: 'Hostel Management',
  Library: 'Library',
  'Academic Support': 'Academic Department',
  General: 'General Administration',
};

export type UserRole = 'student' | 'staff' | 'admin';

export interface CampusLocationZone {
  id: string;
  name: string;
  shortName: string;
  sector: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export const CAMPUS_LOCATIONS: CampusLocationZone[] = [
  {
    id: 'eng-block',
    name: 'Main Engineering Block',
    shortName: 'Engineering',
    sector: 'North-West Quad',
    x: 24,
    y: 28,
    width: 196,
    height: 112,
  },
  {
    id: 'science-complex',
    name: 'Science & Lab Complex',
    shortName: 'Science Labs',
    sector: 'North Quad',
    x: 244,
    y: 28,
    width: 196,
    height: 112,
  },
  {
    id: 'central-library',
    name: 'Central Library',
    shortName: 'Library',
    sector: 'Central Plaza',
    x: 464,
    y: 28,
    width: 196,
    height: 112,
  },
  {
    id: 'hostel-north',
    name: 'North Residence Hostel',
    shortName: 'North Hostel',
    sector: 'East Residential',
    x: 684,
    y: 28,
    width: 172,
    height: 176,
  },
  {
    id: 'lecture-hall-a',
    name: 'Lecture Hall A',
    shortName: 'Lecture Hall A',
    sector: 'West Academic',
    x: 24,
    y: 164,
    width: 196,
    height: 108,
  },
  {
    id: 'student-commons',
    name: 'Student Commons',
    shortName: 'Commons',
    sector: 'Central Plaza',
    x: 244,
    y: 164,
    width: 196,
    height: 108,
  },
  {
    id: 'admin-building',
    name: 'Administration Building',
    shortName: 'Admin Hall',
    sector: 'South Gateway',
    x: 464,
    y: 164,
    width: 196,
    height: 108,
  },
  {
    id: 'sports-center',
    name: 'Sports & Recreation Center',
    shortName: 'Sports Center',
    sector: 'South-East Grounds',
    x: 684,
    y: 224,
    width: 172,
    height: 118,
  },
  {
    id: 'hostel-south',
    name: 'South Annex Hostel',
    shortName: 'South Hostel',
    sector: 'South Residential',
    x: 244,
    y: 294,
    width: 416,
    height: 48,
  },
];
