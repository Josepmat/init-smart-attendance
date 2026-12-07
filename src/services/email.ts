import emailjs from '@emailjs/browser';
import { dbService } from './db';
import type { EmailAlertConfig, Meeting, Member } from './db';
import { getLocalDateString } from '../utils/date';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface RecipientPartition {
  eligible: Member[];
  skippedInactive: Member[];
  skippedNoEmail: Member[];
}

export interface AlertSendProgress {
  current: number;
  total: number;
  memberName: string;
}

export interface AlertDispatchResult {
  sent: number;
  failed: number;
  skipped: number;
  failures: { name: string; email: string; reason: string }[];
}

export const isEmailConfigComplete = (config: EmailAlertConfig): boolean => {
  return Boolean(
    config.serviceId.trim() &&
    config.templateId.trim() &&
    config.publicKey.trim()
  );
};

export const partitionAlertRecipients = (members: Member[]): RecipientPartition => {
  const eligible: Member[] = [];
  const skippedInactive: Member[] = [];
  const skippedNoEmail: Member[] = [];

  for (const member of members) {
    if (member.status !== 'active') {
      skippedInactive.push(member);
      continue;
    }
    const cleanEmail = (member.email || '').trim();
    if (!EMAIL_REGEX.test(cleanEmail)) {
      skippedNoEmail.push(member);
      continue;
    }
    eligible.push(member);
  }

  return { eligible, skippedInactive, skippedNoEmail };
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const buildTemplateParams = (
  meeting: Pick<Meeting, 'meetingTitle' | 'date' | 'startTime' | 'endTime' | 'venue' | 'description'>,
  recipient: { name: string; email: string; admissionNumber?: string },
  attendanceUrl: string,
  senderName: string
) => ({
  to_email: recipient.email.trim(),
  email: recipient.email.trim(),
  to_name: recipient.name,
  admission_number: recipient.admissionNumber || 'ADMIN',
  meeting_title: meeting.meetingTitle,
  meeting_date: meeting.date,
  meeting_time: `${meeting.startTime} - ${meeting.endTime}`,
  meeting_venue: meeting.venue,
  meeting_description: meeting.description || 'Department association meeting alert.',
  attendance_url: attendanceUrl,
  from_name: senderName || 'init() Department Association'
});

export const sendTestAlertEmail = async (
  config: EmailAlertConfig,
  toEmail: string,
  toName = 'Association Admin'
): Promise<void> => {
  if (!isEmailConfigComplete(config)) {
    throw new Error('Please fill in Service ID, Template ID, and Public Key first.');
  }
  if (!EMAIL_REGEX.test(toEmail.trim())) {
    throw new Error('Please enter a valid recipient email address for testing.');
  }

  const sampleMeeting = {
    meetingTitle: 'init() Meeting Alert Test',
    date: getLocalDateString(),
    startTime: '10:00',
    endTime: '11:00',
    venue: 'Seminar Hall 1',
    description: 'This is a test notification verifying your EmailJS configuration.'
  };

  await emailjs.send(
    config.serviceId.trim(),
    config.templateId.trim(),
    buildTemplateParams(
      sampleMeeting,
      { name: toName, email: toEmail.trim(), admissionNumber: 'TEST001' },
      `${window.location.origin}/attendance/test-preview`,
      config.senderName
    ),
    { publicKey: config.publicKey.trim() }
  );
};

export const sendMeetingAlerts = async (
  meeting: Meeting,
  members: Member[],
  config: EmailAlertConfig,
  attendanceUrl: string,
  onProgress?: (progress: AlertSendProgress) => void,
  triggeredBy = 'Admin'
): Promise<AlertDispatchResult> => {
  if (!config.enabled) {
    throw new Error('Email alerts are currently disabled in Settings.');
  }
  if (!isEmailConfigComplete(config)) {
    throw new Error('EmailJS is not configured yet. Go to Settings → Meeting Email Alerts to add your keys.');
  }

  const { eligible, skippedInactive, skippedNoEmail } = partitionAlertRecipients(members);
  const skipped = skippedInactive.length + skippedNoEmail.length;

  if (eligible.length === 0) {
    throw new Error('No active members have a valid registered email address.');
  }

  let sent = 0;
  let failed = 0;
  const failures: { name: string; email: string; reason: string }[] = [];

  for (let i = 0; i < eligible.length; i++) {
    const member = eligible[i];
    onProgress?.({
      current: i + 1,
      total: eligible.length,
      memberName: member.name
    });

    try {
      await emailjs.send(
        config.serviceId.trim(),
        config.templateId.trim(),
        buildTemplateParams(
          meeting,
          { name: member.name, email: member.email, admissionNumber: member.admissionNumber },
          attendanceUrl,
          config.senderName
        ),
        { publicKey: config.publicKey.trim() }
      );
      sent++;
    } catch (err: any) {
      failed++;
      failures.push({
        name: member.name,
        email: member.email,
        reason: err?.text || err?.message || 'Send failed'
      });
    }

    // Small delay between sends to stay within EmailJS free-tier rate limits
    if (i < eligible.length - 1) {
      await sleep(350);
    }
  }

  await dbService.logMeetingAlert({
    meetingId: meeting.id || '',
    meetingTitle: meeting.meetingTitle,
    sentCount: sent,
    failedCount: failed,
    skippedCount: skipped,
    triggeredBy
  });

  return { sent, failed, skipped, failures };
};
