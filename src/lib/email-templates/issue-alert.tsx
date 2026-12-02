import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { issueType?: string; route?: string; message?: string; device?: string; adminUrl?: string }

const IssueAlert = ({ issueType, route, message, device, adminUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{`New ${issueType ?? 'issue'} report in the 4Core beta`}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>New {issueType ?? 'issue'} report</Heading>
        <Text style={label}>Screen</Text><Text style={text}>{route ?? 'Unknown'}</Text>
        <Text style={label}>What happened</Text><Text style={text}>{message ?? 'No details given'}</Text>
        {device ? (<><Text style={label}>Device</Text><Text style={text}>{device}</Text></>) : null}
        <Button style={button} href={adminUrl ?? 'https://beta.4corefuel.com/admin'}>Open in admin</Button>
        <Text style={small}>The screenshot is in admin, behind sign-in.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: IssueAlert,
  subject: (d: Record<string, unknown>) => `4Core beta: new ${String(d['issueType'] ?? 'issue')} report`,
  displayName: 'Issue report alert',
  to: 'yusuf@4corenutrition.com',
  previewData: { issueType: 'bug', route: '/train', message: 'The timer stopped when I locked my phone.', device: 'iPhone, Safari, 390x844', adminUrl: 'https://beta.4corefuel.com/admin' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const h1 = { fontSize: '22px', color: '#1a1530', margin: '0 0 16px' }
const label = { fontSize: '12px', color: '#6b6780', margin: '12px 0 2px', textTransform: 'uppercase' as const }
const text = { fontSize: '15px', color: '#1a1530', margin: '0', lineHeight: '22px' }
const button = { backgroundColor: '#6d3df5', color: '#ffffff', borderRadius: '10px', padding: '12px 20px', fontSize: '15px', marginTop: '20px' }
const small = { fontSize: '12px', color: '#6b6780', marginTop: '16px' }
