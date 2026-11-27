import {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  UserRole,
} from '../shared/constants';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  studentId: string;
  phone: string;
  hostelOrBlock: string;
  isActive: boolean;
  isDemo: boolean;
  createdAt?: string;
}

export interface DemoAccountSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  studentId: string;
}

export interface ComplaintAttachment {
  filename: string;
  url: string;
  mimetype: string;
  size: number;
}

export interface WorkNote {
  _id?: string;
  note: string;
  authorName: string;
  authorRole: string;
  createdAt: string;
}

export interface StatusHistoryEntry {
  status: ComplaintStatus;
  note: string;
  updatedByName: string;
  updatedByRole: string;
  timestamp: string;
}

export interface ComplaintPersonRef {
  _id: string;
  name: string;
  email: string;
  studentId?: string;
  hostelOrBlock?: string;
  phone?: string;
  department?: string;
}

export interface ComplaintItem {
  _id: string;
  complaintCode: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  location: string;
  locationDetails: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  student: ComplaintPersonRef;
  suggestedDepartment: string;
  assignedDepartment: string;
  assignedStaff: ComplaintPersonRef | null;
  attachments: ComplaintAttachment[];
  workNotes: WorkNote[];
  statusHistory: StatusHistoryEntry[];
  resolvedAt: string | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  _id: string;
  complaint: string;
  sender: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  isDemo: boolean;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  recipient: string;
  title: string;
  message: string;
  type:
    | 'complaint_submitted'
    | 'complaint_assigned'
    | 'status_updated'
    | 'new_message'
    | 'complaint_resolved'
    | 'feedback_received';
  complaintId?: string;
  complaintCode?: string;
  isRead: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface FeedbackItem {
  _id: string;
  complaint: {
    _id: string;
    complaintCode: string;
    title: string;
    category: string;
    assignedDepartment: string;
    location: string;
    assignedStaff?: { _id: string; name: string; department: string } | null;
  };
  student: {
    _id: string;
    name: string;
    email: string;
    studentId?: string;
  };
  rating: number;
  comment: string;
  isDemo: boolean;
  createdAt: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  assigned: number;
  inProgress: number;
  resolved: number;
  closed: number;
  totalStudents?: number;
  totalStaff?: number;
}

export interface AnalyticsData {
  totalComplaints: number;
  resolvedCount: number;
  pendingCount: number;
  activeCount: number;
  avgResolutionHours: number;
  categoryCounts: Array<{ category: string; count: number }>;
  priorityCounts: Array<{ priority: string; count: number }>;
  departmentCounts: Array<{
    department: string;
    total: number;
    resolved: number;
    open: number;
  }>;
  resolutionBreakdown: Array<{ name: string; value: number }>;
  trends: Array<{ date: string; submitted: number; resolved: number }>;
  locations: Array<{
    location: string;
    count: number;
    highPriority: number;
    openCount: number;
    categories: Record<string, number>;
  }>;
}
