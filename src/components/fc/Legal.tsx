import { Link } from "@tanstack/react-router";
import { F, PageHeader, body, card } from "./ui";

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <div className="fourcore-design fc-page" style={{ minHeight: "100dvh", background: "var(--fc-bg)", color: "var(--fc-text)" }}>
      <PageHeader title={privacy ? "Privacy notice" : "Terms of use"} backTo="/profile" backLabel="Profile" />
      <div style={body}>
        <article style={{ ...card, maxWidth: 760, margin: "0 auto", gap: 20 }}>
          <p style={{ ...F.sub, margin: 0 }}>Version 2026-12-01 · Plain English · United Kingdom</p>
          {privacy ? <>
            <LegalSection title="What we store">Your account email, name, date of birth, goals, body stats you choose to add, food and water logs, workouts, 4 Cores progress, XP, streaks, Coach chats, settings and feedback. We also keep technical error logs so we can fix crashes.</LegalSection>
            <LegalSection title="Why we use it">We use your data to provide your plan, targets, tracking, coaching and cross-device sync. Health and training data is used only with your consent. You can withdraw consent by deleting your account in Profile.</LegalSection>
            <LegalSection title="What friends can see">Accepted friends and group members can see only your first name, current streak and weekly XP. They cannot see your email, date of birth, weight, food, water, workouts or Coach chats. Under 16s cannot use social. At 16 to 17 social is off unless you turn it on.</LegalSection>
            <LegalSection title="Messaging and moderation">Messaging is for members aged 16 and over, with social opt-in at 16 to 17. Only chat members can read messages. Every message is checked by a local safety filter and Lovable AI before delivery. Mild swearing is masked; harmful content is blocked. Under 18s cannot send contact details or links. Admins can read reported or flagged messages only. You can report, block, mute, leave a chat or switch messaging off in Profile.</LegalSection>
            <LegalSection title="Groups and leader badges">Groups are private and invite-only, with up to 20 members. Group members can also see your XP earned in the current leader window. Leader awards keep the group name, dates and XP won. If you share a badge link, its image, your first name, group name, dates and XP are public. The link includes your invite code for joining 4Core.</LegalSection>
            <LegalSection title="Issue screenshots">Issue reports include an optional screenshot, device details, the current page and recent technical errors. Chat text is hidden before capture. Screenshots are private and only the team can review them. Replies appear in your in-app notifications.</LegalSection>
            <LegalSection title="Sharing and processors">We use Lovable Cloud to host accounts and data, Lovable AI for Coach replies and Open Food Facts for food search. Search terms and barcodes go to Open Food Facts. Coach context includes relevant plan, log and training data. We do not sell your data.</LegalSection>
            <LegalSection title="Your UK GDPR rights">You can ask for access, correction, deletion, restriction or portability. Export your data as JSON or delete your account and all app data in Profile. Deleting your account removes your profile, logs, social links, chats, feedback and screenshots.</LegalSection>
            <LegalSection title="Retention and security">We keep data while your account is active. Error logs are reviewed for reliability and removed when no longer needed. Access is controlled per account. No online service can promise absolute security, but we limit access and sharing by design.</LegalSection>
          </> : <>
            <LegalSection title="The beta">4Core is a small beta for food, hydration, training and habit tracking. Features may change while we learn what helps. Do not rely on it for emergency, medical or professional advice.</LegalSection>
            <LegalSection title="Your account">Give accurate details, keep your password private and tell us if someone else uses your account. You must be at least 13. Social features require 16 or over.</LegalSection>
            <LegalSection title="Coach and health">Coach gives general performance guidance, not medical advice. Speak to your GP or a registered dietitian about conditions, pregnancy, injury, pain, eating concerns or supplements. Never use the app to delay professional care.</LegalSection>
            <LegalSection title="Respect other people">Do not harass, impersonate or misuse friends, Groups, reports or feedback. You can block and report someone at any time. We may restrict accounts that put others at risk.</LegalSection>
            <LegalSection title="Messaging rules">Chats are for accepted friends and group members aged 16 and over. Keep it friendly. Do not send hateful, sexual, threatening or bullying content, or encourage self-harm. Messages are checked before delivery, with a limit of 60 per hour. Under 18s cannot share phone numbers, email addresses, social handles or links. Report concerning messages or block the sender. We may delete reported messages or suspend messaging to protect members. The app is not an emergency service.</LegalSection>
            <LegalSection title="Group leader">Group leaders are picked every other day at 09:00 UK time. Most positive XP earned after joining wins; ties go to whoever reached their total first. A Group leader badge gives 25 bonus XP, which does not count towards future leader awards. Leaving a group transfers ownership to its longest-standing member; the last member leaving deletes it.</LegalSection>
            <LegalSection title="Products and points">4Core cans, scan points, rewards and offers are not released in this beta. Any coming-soon description is information only, not a promise of availability or a prize.</LegalSection>
            <LegalSection title="Deleting your account">You can leave and permanently delete your account and data in Profile. These terms are governed by the laws of England and Wales. Consumer rights you have by law are not excluded.</LegalSection>
          </>}
          <LegalSection title="Contact">Email hello@4corefuel.com with privacy questions, deletion help or beta feedback. You can also complain to the UK Information Commissioner’s Office.</LegalSection>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}><Link to={privacy ? "/terms" : "/privacy"} style={{ color: "var(--fc-accent-text)", fontWeight: 700 }}>{privacy ? "Read terms" : "Read privacy notice"}</Link><a href="https://www.4corefuel.com" target="_blank" rel="noreferrer" style={{ color: "var(--fc-accent-text)", fontWeight: 700 }}>Visit 4corefuel.com</a></div>
        </article>
      </div>
    </div>
  );
}

function LegalSection({ title, children }: { title: string; children: string }) {
  return <section><h2 style={{ ...F.title, fontSize: 20, margin: "0 0 6px" }}>{title}</h2><p style={{ ...F.body, color: "var(--fc-text-muted)", margin: 0 }}>{children}</p></section>;
}
