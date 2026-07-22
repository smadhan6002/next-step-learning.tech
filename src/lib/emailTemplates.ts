export interface EmailTemplate {
  id?: string;
  template_key: string;
  template_name: string;
  subject: string;
  body: string;
  footer: string;
  signature: string;
  enabled: boolean;
}

export const compileTemplate = (templateString: string, variables: Record<string, any>): string => {
  let compiled = templateString;
  for (const [key, value] of Object.entries(variables)) {
    // Replace all occurrences of {{key}}
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    compiled = compiled.replace(regex, value ? String(value) : '');
  }
  // Remove any remaining unresolved placeholders
  compiled = compiled.replace(/{{\s*[a-zA-Z0-9_]+\s*}}/g, '');
  // Convert basic line breaks to <br /> for HTML
  return compiled.replace(/\n/g, '<br />');
};

export const wrapHtmlEmail = (
  subject: string,
  bodyHtml: string,
  footerHtml: string,
  signatureHtml: string
): string => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #333333;
      margin: 0;
      padding: 0;
      background-color: #f4f4f5;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
    }
    .header {
      background: linear-gradient(135deg, #7A3BFE 0%, #FF2F92 100%);
      padding: 30px 20px;
      text-align: center;
      color: #ffffff;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 1px;
    }
    .content {
      padding: 40px 30px;
      font-size: 16px;
    }
    .signature {
      padding: 0 30px 30px;
      font-size: 15px;
      color: #555555;
    }
    .footer {
      background-color: #050816;
      color: #888888;
      text-align: center;
      padding: 20px;
      font-size: 12px;
    }
    .footer a {
      color: #7A3BFE;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Next Step Learning</h1>
    </div>
    <div class="content">
      ${bodyHtml}
    </div>
    <div class="signature">
      ${signatureHtml.replace(/\n/g, '<br />')}
    </div>
    <div class="footer">
      ${footerHtml.replace(/\n/g, '<br />')}
    </div>
  </div>
</body>
</html>
  `;
};

// Fallback templates in case the database fetch fails
export const DEFAULT_TEMPLATES: Record<string, EmailTemplate> = {
  registration_notification_admin: {
    template_key: 'registration_notification_admin',
    template_name: 'New Registration Notification (Admin)',
    subject: 'New Registration: {{internship_name}}',
    body: 'A new registration has been received for {{internship_name}}.\n\nApplicant: {{student_name}}\nEmail: {{student_email}}\nPhone: {{phone_number}}\n\nParticipation: {{participation_type}}\nMode: {{preferred_mode}}',
    footer: 'Next Step Learning Admin System',
    signature: 'System Notification',
    enabled: true
  },
  registration_approved: {
    template_key: 'registration_approved',
    template_name: 'Registration Approved',
    subject: 'Registration Approved - {{internship_name}}',
    body: 'Hello {{student_name}},\n\nCongratulations!\nYour registration for {{internship_name}} has been approved.\n\nDuration: {{internship_duration}}\nPreferred Domain: {{preferred_domain}}\nParticipation: {{participation_type}}\nFee: ₹{{internship_fee}}\n\nStatus: {{approval_status}}',
    footer: 'Next Step Learning | empowering the next generation',
    signature: 'Thank you,\nNext Step Learning Team',
    enabled: true
  },
  registration_rejected: {
    template_key: 'registration_rejected',
    template_name: 'Registration Rejected',
    subject: 'Registration Status - {{internship_name}}',
    body: 'Hello {{student_name}},\n\nWe regret to inform you that your registration for {{internship_name}} has been rejected.\n\nReason: {{rejection_reason}}',
    footer: 'Next Step Learning',
    signature: 'Thank you,\nNext Step Learning Team',
    enabled: true
  }
};
