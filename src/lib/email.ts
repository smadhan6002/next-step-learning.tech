import emailjs from '@emailjs/browser';
import { supabase } from './supabase';
import { compileTemplate, wrapHtmlEmail, DEFAULT_TEMPLATES, EmailTemplate } from './emailTemplates';

const EMAILJS_SERVICE  = 'service_afhc8iq';
const EMAILJS_TEMPLATE = 'template_w3w2t69'; // Internship / Registration emails ONLY — do not change

// ─── Contact Form dedicated template ────────────────────────────────────────
// This template must have "To Email" hardcoded to queries.nextsteplearning@gmail.com
// in the EmailJS dashboard. See SETUP INSTRUCTIONS below if this is a new template.
// After creating the template, replace the string below with the real template ID.
const EMAILJS_CONTACT_TEMPLATE = 'template_w3w2t69'; // ← REPLACE with your contact template ID after setup
// ────────────────────────────────────────────────────────────────────────────

const EMAILJS_KEY    = 'bDwzrtcWehhf3_HHU';
const ADMIN_EMAIL    = 'queries.nextsteplearning@gmail.com';

// ─────────────────────────────────────────────────────────────
// HTML EMAIL BUILDERS — Standard and Internship Custom Templates
// ─────────────────────────────────────────────────────────────

const val = (v: any) => (v && String(v).trim()) ? String(v).trim() : 'N/A';

const row = (label: string, value: any) => `
  <tr>
    <td style="padding:10px 16px 10px 0; color:#9ca3af; font-size:13px; font-weight:600; white-space:nowrap; vertical-align:top; width:40%;">${label}:</td>
    <td style="padding:10px 0; color:#f3f4f6; font-size:13px; vertical-align:top;">${val(value)}</td>
  </tr>`;

const sectionHeader = (title: string) => `
  <tr>
    <td colspan="2" style="padding:20px 0 8px 0;">
      <div style="background:linear-gradient(90deg,#7c3aed,#ec4899); height:2px; margin-bottom:12px;"></div>
      <div style="font-size:13px; font-weight:700; letter-spacing:2px; color:#a78bfa; text-transform:uppercase;">${title}</div>
    </td>
  </tr>`;

const divider = () => `
  <tr><td colspan="2" style="padding:12px 0;">
    <div style="border-top:1px dashed #374151;"></div>
  </td></tr>`;

const buildHtmlEmail = (subject: string, bodyRows: string): string => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background:#050816;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="max-width:640px;margin:32px auto;background:#0d1426;border-radius:16px;border:1px solid #1e2d4a;overflow:hidden;">

    <!-- Header -->
    <div style="background:linear-gradient(135deg,#7c3aed 0%,#ec4899 100%);padding:32px 36px;">
      <div style="font-size:11px;font-weight:700;letter-spacing:3px;color:rgba(255,255,255,0.7);text-transform:uppercase;margin-bottom:6px;">Next Step Learning</div>
      <div style="font-size:22px;font-weight:800;color:#ffffff;line-height:1.3;">${subject}</div>
    </div>

    <!-- Body -->
    <div style="padding:32px 36px;">
      <table style="width:100%;border-collapse:collapse;">
        ${bodyRows}
      </table>
    </div>

    <!-- Footer -->
    <div style="background:#070d1f;padding:20px 36px;text-align:center;border-top:1px solid #1e2d4a;">
      <div style="font-size:12px;color:#6b7280;">Submitted via <strong style="color:#a78bfa;">nextsteplearning.in</strong></div>
      <div style="font-size:11px;color:#4b5563;margin-top:4px;">© ${new Date().getFullYear()} Next Step Learning. All rights reserved.</div>
    </div>
  </div>
</body>
</html>`;

// Helper to build a responsive, Outlook & Gmail compatible white card HTML email for Internships
const buildInternshipHtmlEmail = (
  fullName: string,
  programDetails: {
    internshipType: string;
    duration: string;
    participantType: string;
    mode: string;
    amount: string;
    date: string;
    time: string;
  },
  personalDetails: {
    name: string;
    email: string;
    phone: string;
    college: string;
    department: string;
    year: string;
  },
  teamDetails?: {
    teamName: string;
    totalMembers: string;
  },
  teamMembers?: Array<{
    full_name: string;
    email: string;
    phone: string;
    college_name?: string;
    department?: string;
    year?: string;
  }>
): string => {
  const safeVal = (v: any) => (v && String(v).trim()) ? String(v).trim() : 'N/A';

  const fieldRow = (label: string, valStr: string) => `
    <tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb; font-weight: 600; color: #4b5563; font-size: 14px; width: 40%; font-family: Arial, sans-serif;">${label}:</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #e5e7eb; color: #1f2937; font-size: 14px; text-align: right; width: 60%; font-family: Arial, sans-serif;">${safeVal(valStr)}</td>
    </tr>
  `;

  const headerSection = (title: string) => `
    <tr>
      <td style="padding: 24px 0 12px 0; font-family: Arial, sans-serif;">
        <h3 style="color: #1e40af; font-size: 16px; font-weight: 700; margin: 0; text-transform: uppercase; letter-spacing: 0.5px;">${title}</h3>
      </td>
    </tr>
  `;

  const isTeam = programDetails.participantType === 'Team' || programDetails.participantType === 'Team of 5';

  let sectionsHtml = `
    <!-- Program Details Section -->
    ${headerSection('Program Details')}
    <tr>
      <td style="padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-family: Arial, sans-serif;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          ${fieldRow('Internship Type', programDetails.internshipType)}
          ${fieldRow('Duration', programDetails.duration)}
          ${fieldRow('Participant Type', programDetails.participantType)}
          ${fieldRow('Mode', programDetails.mode)}
          ${fieldRow('Amount', '₹' + programDetails.amount)}
          ${fieldRow('Registration Date', programDetails.date)}
          ${fieldRow('Registration Time', programDetails.time)}
        </table>
      </td>
    </tr>

    <!-- Personal Details Section -->
    ${headerSection('Personal Details')}
    <tr>
      <td style="padding: 16px; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; font-family: Arial, sans-serif;">
        <table cellpadding="0" cellspacing="0" border="0" width="100%">
          ${fieldRow('Name', personalDetails.name)}
          ${fieldRow('Email', personalDetails.email)}
          ${fieldRow('Phone', personalDetails.phone)}
          ${fieldRow('College', personalDetails.college)}
          ${fieldRow('Department', personalDetails.department)}
          ${fieldRow('Year', personalDetails.year)}
        </table>
      </td>
    </tr>
  `;

  if (isTeam && teamDetails) {
    sectionsHtml += `
      <!-- Team Details Section -->
      ${headerSection('Team Details')}
      <tr>
        <td style="padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-family: Arial, sans-serif;">
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            ${fieldRow('Team Name', teamDetails.teamName)}
            ${fieldRow('Total Members', teamDetails.totalMembers)}
          </table>
        </td>
      </tr>

      <!-- Team Leader Details Section -->
      ${headerSection('Team Leader')}
      <tr>
        <td style="padding: 16px; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; font-family: Arial, sans-serif;">
          <table cellpadding="0" cellspacing="0" border="0" width="100%">
            ${fieldRow('Name', personalDetails.name)}
            ${fieldRow('Email', personalDetails.email)}
            ${fieldRow('Phone', personalDetails.phone)}
          </table>
        </td>
      </tr>
    `;

    if (teamMembers && teamMembers.length > 0) {
      teamMembers.forEach((member, index) => {
        const memberNum = index + 2;
        // Only display if the name or email actually exists (non-empty)
        if (member && (member.full_name?.trim() || member.email?.trim())) {
          sectionsHtml += `
            <!-- Member ${memberNum} Section -->
            ${headerSection(`Member ${memberNum}`)}
            <tr>
              <td style="padding: 16px; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px; font-family: Arial, sans-serif;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%">
                  ${fieldRow('Name', member.full_name)}
                  ${fieldRow('Email', member.email)}
                  ${fieldRow('Phone', member.phone)}
                </table>
              </td>
            </tr>
          `;
        }
      });
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>New Internship Registration - ${safeVal(fullName)}</title>
</head>
<body style="margin:0; padding:0; background-color:#f3f4f6; font-family:Arial,sans-serif;">
  <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#f3f4f6; padding:30px 10px;">
    <tr>
      <td align="center">
        <table cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px; background-color:#ffffff; border-radius:12px; border:1px solid #e5e7eb; box-shadow:0 4px 6px -1px rgba(0,0,0,0.1); overflow:hidden;">
          
          <!-- Accent Header -->
          <tr>
            <td style="background-color:#2563eb; height:6px;"></td>
          </tr>

          <!-- Content Card Body -->
          <tr>
            <td style="padding:30px;">
              <table cellpadding="0" cellspacing="0" border="0" width="100%">
                
                <!-- Greeting -->
                <tr>
                  <td style="font-family:Arial,sans-serif;">
                    <h2 style="margin-top:0; margin-bottom:8px; color:#1e3a8a; font-size:20px; font-weight:800; letter-spacing:-0.5px;">🎉 NEW INTERNSHIP REGISTRATION</h2>
                    <p style="color:#4b5563; font-size:14px; line-height:1.5; margin-bottom:24px; margin-top:0;">A new registration has been submitted from the NextStep Learning website.</p>
                  </td>
                </tr>

                <!-- Content Sections -->
                ${sectionsHtml}

                <!-- Footer -->
                <tr>
                  <td style="padding-top:30px; border-top:1px solid #e5e7eb; text-align:center; font-family:Arial,sans-serif;">
                    <p style="color:#6b7280; font-size:12px; margin:0 0 6px 0;">This registration was automatically submitted from</p>
                    <p style="color:#2563eb; font-weight:700; font-size:13px; margin:0 0 16px 0;">NextStep Learning Website</p>
                    <table cellpadding="0" cellspacing="0" border="0" align="center" style="background-color:#f3f4f6; border-radius:6px;">
                      <tr>
                        <td style="padding:8px 16px; color:#9ca3af; font-size:11px; font-weight:500;">Generated Automatically | Please do not reply to this email.</td>
                      </tr>
                    </table>
                  </td>
                </tr>

              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

// ─────────────────────────────────────────────────────────────
// DB TEMPLATE FETCH
// ─────────────────────────────────────────────────────────────
const fetchTemplate = async (templateKey: string): Promise<EmailTemplate> => {
  try {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .eq('template_key', templateKey)
      .eq('enabled', true)
      .single();
    if (error || !data) return DEFAULT_TEMPLATES[templateKey];
    return data as EmailTemplate;
  } catch {
    return DEFAULT_TEMPLATES[templateKey];
  }
};

// Helper to format date/time to DD/MM/YYYY HH:mm AM/PM format
const formatDateTime = (dateVal: string | Date | undefined): string => {
  const d = dateVal ? new Date(dateVal) : new Date();
  if (isNaN(d.getTime())) return new Date().toLocaleString('en-IN');
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const hoursStr = String(hours).padStart(2, '0');
  return `${day}/${month}/${year} ${hoursStr}:${minutes} ${ampm}`;
};

// ─────────────────────────────────────────────────────────────
// MAIN — sendRegistrationMail
// Called IMMEDIATELY after form submission. Never after approval.
// ─────────────────────────────────────────────────────────────
export const sendRegistrationMail = async (data: any) => {
  // Skip duplicate call from PaymentPage (already fired at form submit)
  if (data.type === 'internship' && data._skip) {
    console.log('[email] Skipping duplicate internship email.');
    return;
  }

  const type = data.type; // 'internship' | 'course' | 'event'
  let dbData: any = null;
  if (data.registrationId) {
    const table = type === 'internship'
      ? 'internship_registrations'
      : type === 'course'
      ? 'course_registrations'
      : 'webinar_registrations';

    const { data: fetchResult, error } = await supabase
      .from(table)
      .select('*')
      .eq('id', data.registrationId)
      .single();

    if (!error && fetchResult) {
      dbData = fetchResult;
      console.log(`[email] Successfully fetched fresh record from ${table}:`, dbData);
    } else if (error) {
      console.error(`[email] Error fetching record from ${table}:`, error);
    }
  }

  // 1. Resolve general fields
  const registrationTypeLabel = type === 'internship'
    ? 'Internship Registration'
    : type === 'course'
    ? 'Course Registration'
    : 'Event Registration';
  
  // Resolve dates using formatting helper
  const rawDate = dbData 
    ? (dbData.registration_date || dbData.created_at)
    : (data.registration_date || data.created_at || undefined);
  const formattedDate = formatDateTime(rawDate);
  
  // Resolve title
  const registrationTitle = dbData
    ? (dbData.course_name || dbData.webinar_name || dbData.internship_name || dbData.internship_title)
    : (data.programName || data.itemName || 'N/A');

  // Resolve participant type (Individual vs Team)
  const participantType = dbData
    ? dbData.participation_type
    : (data.participation_type || data.participationType || 'Individual');

  const isTeam = participantType === 'Team' || participantType === 'Team of 5';

  // Resolve display participant type
  let displayParticipantType = 'Individual';
  if (isTeam) {
    const size = dbData
      ? dbData.team_size
      : (data.team_size || data.teamSize || data.rawData?.teamSize || 'Team');
    displayParticipantType = size.startsWith('Team') ? size : `Team of ${size}`;
  }

  // Leader / Applicant info
  const fullName = dbData ? dbData.full_name : (data.full_name || data.fullName || 'N/A');
  const email = dbData ? dbData.email : (data.email || 'N/A');
  const phone = dbData ? (dbData.phone || dbData.mobile) : (data.phone || data.mobile || 'N/A');
  const college = dbData ? dbData.college_name : (data.college_name || data.college || 'N/A');
  const department = dbData ? dbData.department : (data.department || 'N/A');
  const year = dbData ? dbData.year : (data.year || 'N/A');
  const preferredDomain = dbData ? dbData.domain : (data.domain || data.preferredDomain || 'N/A');
  const preferredMode = dbData ? dbData.preferred_mode : (data.preferred_mode || data.preferredMode || 'N/A');
  const price = dbData ? (dbData.price || data.price || '0') : (data.price || '0');
  const paymentStatus = dbData ? dbData.payment_status : (data.payment_status || 'pending');
  const transactionId = dbData ? dbData.id : (data.transactionId || 'N/A');
  const notes = dbData ? dbData.notes : (data.notes || 'None');
  const screenshotUrl = dbData ? dbData.payment_screenshot : (data.screenshotUrl || 'N/A');

  // Resolve Team details
  const teamName = isTeam
    ? (dbData ? dbData.team_name : (data.team_name || data.teamName || data.rawData?.teamName || 'N/A'))
    : 'N/A';

  // Resolve Team Members
  let members: any[] = [];
  if (isTeam) {
    if (dbData) {
      if (Array.isArray(dbData.team_members)) {
        members = dbData.team_members;
      } else if (typeof dbData.team_members === 'string' && dbData.team_members.trim()) {
        try {
          members = JSON.parse(dbData.team_members);
        } catch {
          members = [];
        }
      }
    } else {
      const rawMembers = data.team_members || data.rawData?.members || [];
      if (Array.isArray(rawMembers)) {
        members = rawMembers;
      } else if (typeof rawMembers === 'string' && rawMembers.trim()) {
        try {
          members = JSON.parse(rawMembers);
        } catch {
          members = [];
        }
      }
    }
  }

  // 2. Build email template variables for EmailJS (map both snake_case and camelCase for template fallback safety)
  const templateParams: any = {
    subject: type === 'internship'
      ? `🔔 New Internship Registration - ${fullName}`
      : `New ${registrationTypeLabel} Registration - ${registrationTitle}`,
    to_email: ADMIN_EMAIL,
    
    // Dates
    date: formattedDate,
    registration_date: formattedDate,
    created_at: formattedDate,
    
    // Registration Metadata
    registrationType: registrationTypeLabel,
    registration_type: registrationTypeLabel,
    participantType: displayParticipantType,
    participant_type: displayParticipantType,
    registrationTitle,
    program: val(registrationTitle),
    program_name: val(registrationTitle),
    internship_name: val(registrationTitle),
    
    // Student Info
    fullName: val(fullName),
    full_name: val(fullName),
    student_name: val(fullName),
    email: val(email),
    student_email: val(email),
    phone: val(phone),
    phone_number: val(phone),
    college: val(college),
    college_name: val(college),
    department: val(department),
    year: val(year),
    year_of_study: val(year),
    
    // Domain & Mode
    preferredDomain: val(preferredDomain),
    preferred_domain: val(preferredDomain),
    preferredMode: val(preferredMode),
    preferred_mode: val(preferredMode),
    
    // Financials
    price: price.startsWith('₹') ? val(price) : `₹${val(price)}`,
    paymentStatus: val(paymentStatus),
    payment_status: val(paymentStatus),
    transactionId: val(transactionId),
    transaction_id: val(transactionId),
    notes: val(notes),
  };

  // Add screenshot link to templateParams
  if (screenshotUrl && screenshotUrl !== 'N/A') {
    templateParams.screenshotLink = screenshotUrl;
  } else {
    templateParams.screenshotLink = 'No screenshot uploaded';
  }

  // Populate leader details
  if (isTeam) {
    templateParams.teamName = val(teamName);
    templateParams.leaderName = val(fullName);
    templateParams.leaderEmail = val(email);
    templateParams.leaderPhone = val(phone);
    templateParams.leaderCollege = val(college);
    templateParams.leaderDepartment = val(department);
    templateParams.leaderYear = val(year);
    templateParams.leaderProgram = val(registrationTitle);
    templateParams.leaderPreferredDomain = val(preferredDomain);
    templateParams.leaderPreferredMode = val(preferredMode);
  }

  // Member 2-5 placeholders (Do not send empty/undefined values)
  for (let i = 2; i <= 5; i++) {
    templateParams[`member${i}Name`] = 'N/A';
    templateParams[`member${i}Email`] = 'N/A';
    templateParams[`member${i}Phone`] = 'N/A';
    templateParams[`member${i}College`] = 'N/A';
    templateParams[`member${i}Department`] = 'N/A';
    templateParams[`member${i}Year`] = 'N/A';
    templateParams[`member${i}Program`] = 'N/A';
  }

  // Map actual members
  members.forEach((m: any, idx: number) => {
    const n = idx + 2;
    if (n <= 5) {
      templateParams[`member${n}Name`] = val(m.full_name);
      templateParams[`member${n}Email`] = val(m.email);
      templateParams[`member${n}Phone`] = val(m.phone || m.mobile);
      templateParams[`member${n}College`] = val(m.college_name || m.college);
      templateParams[`member${n}Department`] = val(m.department);
      templateParams[`member${n}Year`] = val(m.year);
      templateParams[`member${n}Program`] = val(registrationTitle);
    }
  });

  // 3. Select email template builder
  if (type === 'internship') {
    const now = new Date();
    const currentDate = now.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    const currentTime = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });

    const internshipType = dbData?.internship_type 
      || (registrationTitle.toLowerCase().includes('project') ? 'Project Based' : 'Training Based');

    const duration = dbData?.internship_duration 
      || (registrationTitle.toLowerCase().includes('15 days')
        ? '15 Days'
        : registrationTitle.toLowerCase().includes('2 month')
        ? '2 Months'
        : registrationTitle.toLowerCase().includes('1 month')
        ? '1 Month'
        : 'N/A');

    const programDetails = {
      internshipType,
      duration,
      participantType,
      mode: preferredMode,
      amount: String(price),
      date: currentDate,
      time: currentTime
    };

    const personalDetails = {
      name: fullName,
      email: email,
      phone: phone,
      college: college,
      department: department,
      year: year
    };

    const teamDetails = isTeam ? {
      teamName: teamName,
      totalMembers: String(members.length + 1)
    } : undefined;

    templateParams.message = buildInternshipHtmlEmail(fullName, programDetails, personalDetails, teamDetails, members);
  } else {
    // 3. Build HTML bodyString for non-internship templates (Share same layout for all modules, row-by-row)
    let bodyHtmlRows = `
      ${sectionHeader('Registration Details')}
      ${row('Registration Date', formattedDate)}
      ${row('Type', participantType)}
      ${row(`Selected ${registrationTypeLabel}`, registrationTitle)}
      ${isTeam ? row('Team Name', teamName) : ''}
      ${row('Price', price.startsWith('₹') ? price : `₹${price}`)}
      ${row('Payment Status', paymentStatus)}
      ${row('Transaction ID', transactionId)}
      ${screenshotUrl && screenshotUrl !== 'N/A' ? `<tr><td style="padding:10px 16px 10px 0; color:#9ca3af; font-size:13px; font-weight:600; white-space:nowrap; vertical-align:top; width:40%;">Payment Screenshot:</td><td style="padding:10px 0; color:#f3f4f6; font-size:13px; vertical-align:top;"><a href="${screenshotUrl}" target="_blank" style="color:#a855f7; font-weight:bold; text-decoration:none;">View Image ↗</a></td></tr>` : ''}
    `;

    if (!isTeam) {
      bodyHtmlRows += `
        ${sectionHeader('Student Details')}
        ${row('Name', fullName)}
        ${row('Email', email)}
        ${row('Phone', phone)}
        ${row('College', college)}
        ${row('Department', department)}
        ${row('Year', year)}
        ${row('Program', registrationTitle)}
        ${row('Preferred Domain', preferredDomain)}
        ${row('Preferred Mode', preferredMode)}
        ${row('Notes', notes)}
      `;
    } else {
      bodyHtmlRows += `
        ${divider()}
        ${sectionHeader('Team Leader')}
        ${row('Name', fullName)}
        ${row('Email', email)}
        ${row('Phone', phone)}
        ${row('College', college)}
        ${row('Department', department)}
        ${row('Year', year)}
        ${row('Program', registrationTitle)}
        ${row('Preferred Domain', preferredDomain)}
        ${row('Preferred Mode', preferredMode)}
      `;

      members.forEach((m: any, idx: number) => {
        const memberNum = idx + 2;
        bodyHtmlRows += `
          ${divider()}
          ${sectionHeader(`Member ${memberNum}`)}
          ${row('Name', m.full_name)}
          ${row('Email', m.email)}
          ${row('Phone', m.phone || m.mobile)}
          ${row('College', m.college_name || m.college)}
          ${row('Department', m.department)}
          ${row('Year', m.year)}
          ${row('Program', registrationTitle)}
        `;
      });
    }
    templateParams.message = buildHtmlEmail(templateParams.subject, bodyHtmlRows);
  }

  // Debug payload before sending
  console.log("Email Payload", templateParams);

  console.log(`[email] Sending unified ${type} registration email to queries.nextsteplearning@gmail.com →`, templateParams.subject);
  return emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, templateParams, EMAILJS_KEY);
};

// ─────────────────────────────────────────────────────────────
// APPROVAL / REJECTION — only updates student's status email.
// Admin approve/reject must NEVER call this for the first registration email.
// ─────────────────────────────────────────────────────────────
export const sendApprovalRejectionEmail = async (
  email: string,
  fullName: string,
  programName: string,
  isApproved: boolean,
  rejectionReason?: string
) => {
  const templateKey = isApproved ? 'registration_approved' : 'registration_rejected';
  const template = await fetchTemplate(templateKey);

  if (!template) {
    return emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
      email,
      full_name: fullName,
      subject: isApproved ? 'Registration Approved' : 'Registration Rejected',
      message: isApproved
        ? 'Your registration has been approved successfully.'
        : 'Your registration could not be approved.',
    }, EMAILJS_KEY);
  }

  const variables = {
    student_name: fullName,
    student_email: email,
    internship_name: programName,
    approval_status: isApproved ? 'Approved' : 'Rejected',
    rejection_reason: rejectionReason || 'Not specified',
    internship_duration: 'N/A',
    participation_type: 'N/A',
    internship_fee: 'N/A',
    preferred_domain: 'N/A',
  };

  const compiledBody = compileTemplate(template.body, variables);
  const compiledSubject = compileTemplate(template.subject, variables);
  const htmlContent = wrapHtmlEmail(compiledSubject, compiledBody, template.footer, template.signature);

  return emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
    email,
    subject: compiledSubject,
    message: htmlContent,
  }, EMAILJS_KEY);
};

// ─────────────────────────────────────────────────────────────────────────────
// sendContactMessageEmail
// ─────────────────────────────────────────────────────────────────────────────
export const sendContactMessageEmail = async (data: {
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
}): Promise<void> => {
  const CONTACT_SERVICE_ID = 'service_48eha6o';
  const CONTACT_TEMPLATE_ID = 'template_ik4gsxu';
  const CONTACT_PUBLIC_KEY = 'bDwzrtcWehhf3_HHU';

  const time = new Date().toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });

  const templateParams = {
    user_name: data.name,
    user_email: data.email,
    user_phone: data.phone,
    reason: data.subject,
    message: data.message,
    form_type: 'Contact Form',
    time: time,
  };

  console.log(
    '[contact-email] Sending via emailjs.send() →',
    '\n  Service   :', CONTACT_SERVICE_ID,
    '\n  Template  :', CONTACT_TEMPLATE_ID,
    '\n  Params    :', templateParams,
  );

  try {
    const result = await emailjs.send(
      CONTACT_SERVICE_ID,
      CONTACT_TEMPLATE_ID,
      templateParams,
      CONTACT_PUBLIC_KEY
    );
    console.log('[contact-email] ✅ Email sent successfully. Status:', result.status, result.text);
  } catch (error) {
    console.error('[contact-email] ❌ EmailJS send failed:', error);
    throw error;
  }
};