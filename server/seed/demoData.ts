import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.ts';
import { Complaint } from '../models/Complaint.ts';
import { Notification } from '../models/Notification.ts';
import { Message } from '../models/Message.ts';
import { Feedback } from '../models/Feedback.ts';
import { CATEGORY_TO_DEPARTMENT, ComplaintCategory } from '../../src/shared/constants.ts';

function daysAgo(days: number, hoursOffset = 0): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hoursOffset * 60 * 60 * 1000);
}

export async function seedDemoData(): Promise<void> {
  const existingDemo = await User.findOne({ isDemo: true });
  if (existingDemo) return;

  // Demo accounts authenticate via the dedicated Demo Preview flow; random unreachable hashes prevent password guessing.
  const demoRandomHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);

  const adminUser = await User.create({
    name: 'Dr. Elena Vance',
    email: 'admin.demo@campus.edu',
    passwordHash: demoRandomHash,
    role: 'admin',
    department: 'General Administration',
    phone: '+1 (555) 204-8800',
    isActive: true,
    isDemo: true,
  });

  const staffDocs = await User.insertMany([
    {
      name: 'Priya Nair',
      email: 'priya.nair@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'IT Support',
      phone: '+1 (555) 204-8811',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'David Kowalski',
      email: 'david.kowalski@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'Maintenance',
      phone: '+1 (555) 204-8812',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Samuel Okafor',
      email: 'samuel.okafor@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'Electrical',
      phone: '+1 (555) 204-8813',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Meera Krishnan',
      email: 'meera.krishnan@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'Hostel Management',
      phone: '+1 (555) 204-8814',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Hannah Lindqvist',
      email: 'hannah.lindqvist@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'Library',
      phone: '+1 (555) 204-8815',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Prof. Carlos Mendez',
      email: 'carlos.mendez@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'Academic Department',
      phone: '+1 (555) 204-8816',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Rachel Sterling',
      email: 'rachel.sterling@campus.edu',
      passwordHash: demoRandomHash,
      role: 'staff',
      department: 'General Administration',
      phone: '+1 (555) 204-8817',
      isActive: true,
      isDemo: true,
    },
  ]);

  const staffByDept = new Map<string, (typeof staffDocs)[number]>();
  for (const s of staffDocs) {
    if (s.department) staffByDept.set(s.department, s);
  }

  const studentDocs = await User.insertMany([
    {
      name: 'Arjun Mehta',
      email: 'arjun.mehta@campus.edu',
      passwordHash: demoRandomHash,
      role: 'student',
      studentId: 'CS-2024-0842',
      phone: '+1 (555) 391-4401',
      hostelOrBlock: 'North Residence Hostel · Room 412',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Sophia Chen',
      email: 'sophia.chen@campus.edu',
      passwordHash: demoRandomHash,
      role: 'student',
      studentId: 'EE-2023-1129',
      phone: '+1 (555) 391-4402',
      hostelOrBlock: 'South Annex Hostel · Room 208',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Marcus Reed',
      email: 'marcus.reed@campus.edu',
      passwordHash: demoRandomHash,
      role: 'student',
      studentId: 'ME-2025-0318',
      phone: '+1 (555) 391-4403',
      hostelOrBlock: 'North Residence Hostel · Room 119',
      isActive: true,
      isDemo: true,
    },
    {
      name: 'Ananya Rao',
      email: 'ananya.rao@campus.edu',
      passwordHash: demoRandomHash,
      role: 'student',
      studentId: 'BT-2024-0571',
      phone: '+1 (555) 391-4404',
      hostelOrBlock: 'South Annex Hostel · Room 315',
      isActive: true,
      isDemo: true,
    },
  ]);

  const sampleComplaintsSeed: Array<{
    code: string;
    title: string;
    description: string;
    category: ComplaintCategory;
    location: string;
    locationDetails: string;
    priority: 'Low' | 'Medium' | 'High';
    status: 'Pending' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed';
    studentIndex: number;
    daysBack: number;
    resolvedHoursAfter?: number;
    workNote?: string;
  }> = [
    {
      code: 'CMP-2026-1001',
      title: 'Campus Wi-Fi dropouts on 3rd Floor Computing Wing',
      description:
        'Eduroam and CampusNet wireless access points disconnect every 10 minutes across Rooms 301–308 during lab sessions, interrupting repository pushes and online assessments.',
      category: 'IT Support',
      location: 'Main Engineering Block',
      locationDetails: '3rd Floor, Rooms 301–308',
      priority: 'High',
      status: 'In Progress',
      studentIndex: 0,
      daysBack: 2,
      workNote: 'Replaced faulty PoE switch on 3rd floor IDF rack; monitoring packet loss over 24 hours.',
    },
    {
      code: 'CMP-2026-1002',
      title: 'Water heater pressure valve leaking in North Hostel Wing B',
      description:
        'Hot water manifold on the 4th floor washroom block is dripping continuously onto the corridor tiles, creating a slip hazard near the stairwell.',
      category: 'Hostel',
      location: 'North Residence Hostel',
      locationDetails: '4th Floor, Wing B Washroom',
      priority: 'High',
      status: 'Assigned',
      studentIndex: 0,
      daysBack: 1,
      workNote: 'Plumbing technician scheduled with replacement pressure relief valve.',
    },
    {
      code: 'CMP-2026-1003',
      title: 'Projector HDMI matrix flickering in Lecture Hall A',
      description:
        'Main podium dual-projector splitter loses signal whenever laptops switch to 1080p presentation mode during morning lectures.',
      category: 'IT Support',
      location: 'Lecture Hall A',
      locationDetails: 'Main Auditorium Podium',
      priority: 'Medium',
      status: 'Resolved',
      studentIndex: 0,
      daysBack: 6,
      resolvedHoursAfter: 18,
      workNote: 'Replaced active HDMI extender cable and calibrated Extron matrix switcher.',
    },
    {
      code: 'CMP-2026-1004',
      title: 'Flickering LED ballast in Quiet Reading Bay 2',
      description:
        'Three overhead linear fixtures in Quiet Reading Bay 2 strobe intermittently, making extended evening study difficult.',
      category: 'Electrical',
      location: 'Central Library',
      locationDetails: '2nd Floor, Quiet Reading Bay 2',
      priority: 'Medium',
      status: 'Resolved',
      studentIndex: 1,
      daysBack: 8,
      resolvedHoursAfter: 14,
      workNote: 'Replaced LED driver modules across Bay 2 fixture row.',
    },
    {
      code: 'CMP-2026-1005',
      title: 'HVAC cooling failure in Cleanroom Instrumentation Lab',
      description:
        'Ambient temperature inside Instrumentation Lab 104 rose above 27°C after the secondary air handling damper jammed.',
      category: 'Infrastructure',
      location: 'Science & Lab Complex',
      locationDetails: '1st Floor, Lab 104',
      priority: 'High',
      status: 'In Progress',
      studentIndex: 3,
      daysBack: 3,
      workNote: 'Actuator motor ordered; portable spot cooling deployed as temporary mitigation.',
    },
    {
      code: 'CMP-2026-1006',
      title: 'Self-checkout RFID kiosk scanner unresponsive',
      description:
        'Right-hand book checkout terminal near the Central Library atrium fails to read student smartcards.',
      category: 'Library',
      location: 'Central Library',
      locationDetails: 'Ground Floor Atrium Kiosk #2',
      priority: 'Low',
      status: 'Closed',
      studentIndex: 2,
      daysBack: 11,
      resolvedHoursAfter: 9,
      workNote: 'Re-flashed RFID reader firmware and tested with 15 patron cards.',
    },
    {
      code: 'CMP-2026-1007',
      title: 'Lab timetable clash for Thermodynamics & Control Systems',
      description:
        'Section B mechanical engineering lab slot overlaps with mandatory elective seminar on Wednesday afternoons.',
      category: 'Academic Support',
      location: 'Administration Building',
      locationDetails: 'Registrar & Timetabling Office',
      priority: 'Medium',
      status: 'Resolved',
      studentIndex: 2,
      daysBack: 9,
      resolvedHoursAfter: 30,
      workNote: 'Shifted Section B lab cohort to Thursday 14:00–16:00 slot and updated portal.',
    },
    {
      code: 'CMP-2026-1008',
      title: 'Power sockets tripped on Study Mezzanine desks',
      description:
        'Row C floor power outlets along the west window wall have no power; breaker appears tripped.',
      category: 'Electrical',
      location: 'Central Library',
      locationDetails: '3rd Floor Mezzanine, Row C',
      priority: 'Medium',
      status: 'Pending',
      studentIndex: 1,
      daysBack: 0,
    },
    {
      code: 'CMP-2026-1009',
      title: 'Broken door closer on North Hostel main security gate',
      description:
        'Hydraulic closer on the keycard side entrance does not latch completely, leaving the door propped slightly open at night.',
      category: 'Hostel',
      location: 'North Residence Hostel',
      locationDetails: 'Ground Floor East Keycard Entrance',
      priority: 'High',
      status: 'Pending',
      studentIndex: 2,
      daysBack: 0,
    },
    {
      code: 'CMP-2026-1010',
      title: 'Drinking water dispenser filter indicator flashing red',
      description:
        'Ground floor hydration station near the Student Commons dining court shows overdue filter alert and reduced flow.',
      category: 'Infrastructure',
      location: 'Student Commons',
      locationDetails: 'Ground Floor Food Court Corridor',
      priority: 'Low',
      status: 'Resolved',
      studentIndex: 3,
      daysBack: 12,
      resolvedHoursAfter: 20,
      workNote: 'Replaced carbon and RO cartridges; flushed tank and verified TDS reading.',
    },
    {
      code: 'CMP-2026-1011',
      title: 'CAD workstation GPU driver crash on Engineering Lab PCs',
      description:
        'Stations 12 through 18 in CAD Lab 202 crash when launching SolidWorks assemblies due to outdated display drivers.',
      category: 'IT Support',
      location: 'Main Engineering Block',
      locationDetails: '2nd Floor, CAD Lab 202',
      priority: 'Medium',
      status: 'Assigned',
      studentIndex: 0,
      daysBack: 1,
      workNote: 'Scheduled imaging rollout for tonight after 20:00 lab closure.',
    },
    {
      code: 'CMP-2026-1012',
      title: 'Badminton court floodlight #4 dark during evening hours',
      description:
        'Court 2 overhead high-bay fixture fails to ignite, leaving the north baseline dimly lit.',
      category: 'Electrical',
      location: 'Sports & Recreation Center',
      locationDetails: 'Indoor Court 2',
      priority: 'Low',
      status: 'Resolved',
      studentIndex: 1,
      daysBack: 13,
      resolvedHoursAfter: 24,
      workNote: 'Replaced igniter relay and verified lumen output.',
    },
    {
      code: 'CMP-2026-1013',
      title: 'South Annex laundry room card reader offline',
      description:
        'Campus cashless laundry terminal displays network timeout when tapping student ID cards.',
      category: 'Hostel',
      location: 'South Annex Hostel',
      locationDetails: 'Basement Utility Room',
      priority: 'Medium',
      status: 'In Progress',
      studentIndex: 3,
      daysBack: 4,
      workNote: 'Coordinating with IT Support to restore VLAN uplink to basement terminal.',
    },
    {
      code: 'CMP-2026-1014',
      title: 'Request for extended evening shuttle stop signage',
      description:
        'Temporary construction near Science Complex moved the evening shuttle pickup; students need clear directional signage.',
      category: 'General',
      location: 'Science & Lab Complex',
      locationDetails: 'South Plaza Pickup Bay',
      priority: 'Low',
      status: 'Closed',
      studentIndex: 1,
      daysBack: 5,
      resolvedHoursAfter: 12,
      workNote: 'Installed illuminated temporary shuttle stop stanchions at South Plaza.',
    },
  ];

  const createdComplaints = [];

  for (const item of sampleComplaintsSeed) {
    const student = studentDocs[item.studentIndex];
    const suggestedDept = CATEGORY_TO_DEPARTMENT[item.category];
    const staff = staffByDept.get(suggestedDept) || staffDocs[0];
    const createdAt = daysAgo(item.daysBack, 2);

    const history: Array<{
      status: 'Pending' | 'Assigned' | 'In Progress' | 'Resolved' | 'Closed';
      note: string;
      updatedByName: string;
      updatedByRole: string;
      timestamp: Date;
    }> = [
      {
        status: 'Pending',
        note: 'Complaint registered by student via CampusCare portal.',
        updatedByName: student.name,
        updatedByRole: 'student',
        timestamp: createdAt,
      },
    ];

    if (item.status !== 'Pending') {
      history.push({
        status: 'Assigned',
        note: `Assigned to ${suggestedDept} (${staff.name}).`,
        updatedByName: adminUser.name,
        updatedByRole: 'admin',
        timestamp: new Date(createdAt.getTime() + 2 * 60 * 60 * 1000),
      });
    }

    if (['In Progress', 'Resolved', 'Closed'].includes(item.status)) {
      history.push({
        status: 'In Progress',
        note: item.workNote || 'Technician dispatched to inspect the reported location.',
        updatedByName: staff.name,
        updatedByRole: 'staff',
        timestamp: new Date(createdAt.getTime() + 5 * 60 * 60 * 1000),
      });
    }

    let resolvedAt: Date | null = null;
    if (['Resolved', 'Closed'].includes(item.status)) {
      resolvedAt = new Date(
        createdAt.getTime() + (item.resolvedHoursAfter || 16) * 60 * 60 * 1000
      );
      history.push({
        status: 'Resolved',
        note: item.workNote || 'Issue verified and resolved.',
        updatedByName: staff.name,
        updatedByRole: 'staff',
        timestamp: resolvedAt,
      });
    }

    if (item.status === 'Closed') {
      history.push({
        status: 'Closed',
        note: 'Confirmed resolved and archived.',
        updatedByName: adminUser.name,
        updatedByRole: 'admin',
        timestamp: new Date((resolvedAt || createdAt).getTime() + 3 * 60 * 60 * 1000),
      });
    }

    const complaint = await Complaint.create({
      complaintCode: item.code,
      title: item.title,
      description: item.description,
      category: item.category,
      location: item.location,
      locationDetails: item.locationDetails,
      priority: item.priority,
      status: item.status,
      student: student._id,
      suggestedDepartment: suggestedDept,
      assignedDepartment: item.status === 'Pending' ? '' : suggestedDept,
      assignedStaff: item.status === 'Pending' ? null : staff._id,
      workNotes: item.workNote
        ? [
            {
              note: item.workNote,
              authorName: staff.name,
              authorRole: 'staff',
              createdAt: new Date(createdAt.getTime() + 4 * 60 * 60 * 1000),
            },
          ]
        : [],
      statusHistory: history,
      resolvedAt,
      isDemo: true,
      createdAt,
      updatedAt: history[history.length - 1].timestamp,
    });

    createdComplaints.push(complaint);
  }

  // Seed realistic conversation messages on the first active complaint
  const firstComplaint = createdComplaints[0];
  const arjun = studentDocs[0];
  const priya = staffDocs[0];

  await Message.insertMany([
    {
      complaint: firstComplaint._id,
      sender: arjun._id,
      senderName: arjun.name,
      senderRole: 'student',
      content:
        'Hi Priya, the Wi-Fi drops happen most often in Room 304 whenever more than 25 students connect at once.',
      isDemo: true,
      createdAt: daysAgo(1, 5),
    },
    {
      complaint: firstComplaint._id,
      sender: priya._id,
      senderName: priya.name,
      senderRole: 'staff',
      content:
        'Thanks for the detail, Arjun. We checked the 3rd-floor IDF rack and noticed thermal throttling on switch port 12. We swapped the PoE module this morning—could you let me know if Room 304 stays stable during your afternoon lab?',
      isDemo: true,
      createdAt: daysAgo(1, 3),
    },
    {
      complaint: firstComplaint._id,
      sender: arjun._id,
      senderName: arjun.name,
      senderRole: 'student',
      content: 'Just tested for 40 minutes during our systems lab—no dropouts so far!',
      isDemo: true,
      createdAt: daysAgo(0, 6),
    },
  ]);

  // Seed sample feedback for resolved/closed complaints
  const resolvedComplaints = createdComplaints.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  );
  const sampleComments = [
    'Projector matrix has worked flawlessly in all lectures since the swap. Very quick turnaround.',
    'Thank you for fixing the Library Reading Bay lighting the very next morning!',
    'Checkout kiosk is back to instant card reads.',
    'Timetable conflict was resolved smoothly before labs resumed.',
    'Clean water pressure is back to normal.',
    'Evening courts are bright and safe again.',
    'Signage helped everyone locate the relocated shuttle bay immediately.',
  ];
  const sampleRatings = [5, 5, 4, 5, 4, 5, 5];

  for (let i = 0; i < resolvedComplaints.length; i++) {
    const c = resolvedComplaints[i];
    await Feedback.create({
      complaint: c._id,
      student: c.student,
      rating: sampleRatings[i % sampleRatings.length],
      comment: sampleComments[i % sampleComments.length],
      isDemo: true,
      createdAt: new Date((c.resolvedAt || new Date()).getTime() + 2 * 60 * 60 * 1000),
    });
  }

  // Seed realistic notifications for Arjun, Priya, and Admin
  await Notification.insertMany([
    {
      recipient: arjun._id,
      title: 'Staff Update on CMP-2026-1001',
      message: 'Priya Nair updated status to In Progress: Replaced faulty PoE switch on 3rd floor IDF rack.',
      type: 'status_updated',
      complaintId: firstComplaint._id,
      complaintCode: firstComplaint.complaintCode,
      isRead: false,
      isDemo: true,
      createdAt: daysAgo(1, 3),
    },
    {
      recipient: arjun._id,
      title: 'Complaint Assigned · CMP-2026-1002',
      message: 'Water heater valve issue has been assigned to Hostel Management (Meera Krishnan).',
      type: 'complaint_assigned',
      complaintId: createdComplaints[1]._id,
      complaintCode: createdComplaints[1].complaintCode,
      isRead: false,
      isDemo: true,
      createdAt: daysAgo(0, 10),
    },
    {
      recipient: arjun._id,
      title: 'Complaint Resolved · CMP-2026-1003',
      message: 'Lecture Hall A projector HDMI issue was marked Resolved. Share your feedback!',
      type: 'complaint_resolved',
      complaintId: createdComplaints[2]._id,
      complaintCode: createdComplaints[2].complaintCode,
      isRead: true,
      isDemo: true,
      createdAt: daysAgo(5, 2),
    },
    {
      recipient: adminUser._id,
      title: 'New Complaint · CMP-2026-1008',
      message: 'Sophia Chen reported Power sockets tripped on Study Mezzanine desks (Central Library).',
      type: 'complaint_submitted',
      complaintId: createdComplaints[7]._id,
      complaintCode: createdComplaints[7].complaintCode,
      isRead: false,
      isDemo: true,
      createdAt: daysAgo(0, 2),
    },
    {
      recipient: adminUser._id,
      title: 'New High Priority Complaint · CMP-2026-1009',
      message: 'Marcus Reed reported Broken door closer on North Hostel main security gate.',
      type: 'complaint_submitted',
      complaintId: createdComplaints[8]._id,
      complaintCode: createdComplaints[8].complaintCode,
      isRead: false,
      isDemo: true,
      createdAt: daysAgo(0, 1),
    },
    {
      recipient: priya._id,
      title: 'New Message · CMP-2026-1001',
      message: 'Arjun Mehta replied in complaint thread CMP-2026-1001.',
      type: 'new_message',
      complaintId: firstComplaint._id,
      complaintCode: firstComplaint.complaintCode,
      isRead: false,
      isDemo: true,
      createdAt: daysAgo(0, 6),
    },
  ]);
}
