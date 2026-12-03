import type { Metadata } from "next";
import LegalPage, { A, P, Table, UL, type Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What personal data KEY AND GO collects, why, who sees it, and your rights.",
  alternates: { canonical: "/privacy" },
};

const sections: Section[] = [
  {
    id: "who",
    title: "Who we are",
    body: (
      <>
        <P>
          {LEGAL.entity} (“we”, “us”) runs KEY AND GO and is the data controller for the personal data described here. Our address is {LEGAL.address}.
          We are registered with the Office of the Data Protection Commissioner (ODPC), registration number {LEGAL.odpc}.
        </P>
        <P>
          We process personal data under the Data Protection Act, 2019 and its regulations, which give effect to the right to privacy in Article 31 of the Constitution of Kenya.
          To ask us anything about your data, write to <A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A>.
        </P>
      </>
    ),
  },
  {
    id: "collect",
    title: "What we collect, and why",
    body: (
      <>
        <Table
          head={["What", "Examples", "Why", "Our basis"]}
          rows={[
            ["Account", "Name, email, phone number, password (stored in scrambled form, never as plain text), your role, and your Google name, email and picture if you sign in with Google", "To create and secure your account and contact you about bookings", "Contract"],
            ["Profile", "Profile picture, a short line about you, and your car’s plate and description if you add one", "To show who you are to the person you are booked with, and to identify the right car", "Contract, consent"],
            ["Driver and vehicle documents", "National ID or passport, driving licence, certificate of good conduct, vehicle logbook or sales agreement, vehicle photo, insurance, NTSA inspection report, PSV badge, with expiry dates", "To check that drivers and vehicles are who and what they say, for the safety of customers", "Consent, legal obligation, our legitimate interest in safety"],
            ["Location", "Customers: the pickup place, and your device position on your own screen. Drivers: your live position while online", "To find nearby drivers, set the pickup, and show your driver’s position on a trip", "Contract, consent"],
            ["Bookings", "Pickup, destination, times, distance, price, notes to the driver, start code, status, ratings, reports, receipts", "To run the booking, support you, and keep records", "Contract, legal obligation"],
            ["Payments", "M-Pesa phone number, amount, M-Pesa receipt code, refunds, driver payouts", "To take payment, send refunds and pay drivers, and keep accounts", "Contract, legal obligation"],
            ["Messages", "SMS and in-app alerts about your bookings, a push-alert address for your device, and what you send us through support", "To keep you informed and help you", "Contract, consent"],
            ["Technical", "IP address, device and browser type, the page you were on when an error happened, and security and error logs", "To keep the service secure, stop abuse, and fix faults", "Our legitimate interest"],
          ]}
        />
        <P>We do not collect your contacts, your microphone, your location in the background when the app is closed, or the rest of your photos.</P>
      </>
    ),
  },
  {
    id: "permissions",
    title: "Permissions we ask for on your device",
    body: (
      <>
        <Table
          head={["Permission", "What it is for", "If you say no"]}
          rows={[
            ["Location", "Showing nearby drivers and your pickup. Drivers: matching jobs and sharing position on a trip. Only while the app is open.", "Customers can choose a pickup place by search or on the map. Drivers cannot go online."],
            ["Camera", "Taking a profile picture or a document photo", "You can choose a photo from your gallery instead."],
            ["Photos and files", "Choosing a profile picture or a document", "You cannot add documents."],
            ["Notifications", "Alerts about bookings when the app is closed", "You still see alerts inside the app and get SMS."],
          ]}
        />
        <P>You can change any of these at any time in your browser or phone settings.</P>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who sees your data",
    body: (
      <>
        <P><b>The person you are booked with.</b></P>
        <UL>
          <li>Before a driver accepts, nearby online drivers can see the pickup, the destination, the time and the price. They cannot see your name or phone number.</li>
          <li>After a driver accepts, the customer sees the driver’s name, picture, rating, phone number, car plate and description, and whether the vehicle is verified, plus the driver’s live position. The driver sees the customer’s name, picture and phone number, the pickup and destination and any note, and the customer’s car plate if the driver is using the customer’s car.</li>
          <li>After a trip, the driver can rate the customer from 1 to 5 with an optional note. Drivers see a customer&apos;s average rating, once there are at least three, before accepting a job. The customer is not shown individual ratings or notes.</li>
        </UL>
        <P><b>Our staff.</b> A small number of authorised administrators can see accounts, documents, bookings and payments, to verify drivers, handle payments and support, and keep the service safe.</P>
        <P><b>Companies that help us run the service.</b></P>
        <Table
          head={["Company", "What it does for us"]}
          rows={[
            ["Supabase", `Database, login and file storage. Servers are in ${LEGAL.region}.`],
            ["Vercel", "Hosting of the website and app"],
            ["Safaricom (M-Pesa)", "Taking payments and sending refunds"],
            ["Africa’s Talking", "Sending text messages"],
            ["Mapbox", "Maps, place search and routes. It receives what you type in the search box and locations you ask about"],
            ["Google", "Sign-in with Google, if you choose it"],
            ["An email service", "Sending sign-in and password emails"],
            ["Your browser’s push service", "Delivering phone alerts (Google, Apple or Mozilla, depending on your device)"],
          ]}
        />
        <P>We do not sell your personal data, and we do not use it for advertising. We may share data with the police, courts or regulators when the law requires it, or to protect someone’s safety.</P>
      </>
    ),
  },
  {
    id: "abroad",
    title: "Data stored or processed outside Kenya",
    body: (
      <P>
        Some of the companies above keep or process data on servers outside Kenya. Where that happens, we rely on the safeguards or consent that the Data Protection Act requires
        for transfers outside Kenya, and we choose providers that protect data in line with recognised standards.
      </P>
    ),
  },
  {
    id: "decisions",
    title: "Automatic decisions",
    body: (
      <P>
        We match requests to nearby online drivers automatically, using distance. Some checks are automatic too, for example a vehicle document passing its expiry date. Reviewing documents,
        suspending accounts and paying drivers involve a person. You can ask for a person to review any decision about your account.
      </P>
    ),
  },
  {
    id: "keep",
    title: "How long we keep data",
    body: (
      <>
        <Table
          head={["Data", "How long"]}
          rows={[
            ["Your account, profile and documents", "Until you delete your account, unless the law requires us to keep something"],
            ["Driver position", "Only the latest position is stored. We do not keep a history of where a driver has been"],
            ["Payment, refund and payout records", "For the period tax and accounting law requires. After you delete your account, they stay without your name, phone number, pickup or destination"],
            ["Alerts inside the app", "About 60 days"],
            ["Error logs", "Up to 90 days, or 30 days once fixed"],
            ["Abuse-prevention counters", "About a day"],
            ["Security logs", "As long as needed to keep the service safe"],
          ]}
        />
      </>
    ),
  },
  {
    id: "security",
    title: "How we protect your data",
    body: (
      <UL>
        <li>Everything travels over encrypted connections.</li>
        <li>Each person can only read their own data. Documents are stored privately and opened with short-lived links.</li>
        <li>Staff access is limited to what each person needs, and administrator accounts are protected with two-step sign-in.</li>
        <li>If a breach puts your data at risk, we will tell the Data Protection Commissioner within 72 hours, and tell you without undue delay where the risk to you is high.</li>
      </UL>
    ),
  },
  {
    id: "rights",
    title: "Your rights",
    body: (
      <>
        <P>Under the Data Protection Act you have the right to:</P>
        <UL>
          <li>be told how your data is used (this page);</li>
          <li>see the personal data we hold about you;</li>
          <li>correct data that is wrong or incomplete;</li>
          <li>have your data deleted;</li>
          <li>object to some uses of it, and withdraw consent you have given;</li>
          <li>receive your data in a usable form, where the law applies.</li>
        </UL>
        <P>
          <b>How:</b> change your name, phone number or picture in <b>Profile, Edit profile</b>. Delete your account and data in <b>Profile, Delete account</b>. For anything else, write to
          {" "}<A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A>. We may ask you to prove who you are first, and we will answer within the time the law allows.
        </P>
        <P>
          Deleting your account erases your login, profile, picture, documents, vehicle details and ratings. Payment records for paid trips stay without your name and contact details.
        </P>
        <P>
          If you are not happy with how we handled your data, you can complain to the Office of the Data Protection Commissioner at <A href="https://www.odpc.go.ke">www.odpc.go.ke</A>.
        </P>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: <P>KEY AND GO is for people aged 18 and over. We do not knowingly collect data from anyone under 18. If you think a child has an account, tell us and we will remove it.</P>,
  },
  {
    id: "cookies",
    title: "Cookies and similar storage",
    body: (
      <>
        <P>
          KEY AND GO does not use advertising or analytics cookies. It stores a few small things in your browser, only to make the app work:
        </P>
        <Table
          head={["What", "Why"]}
          rows={[
            ["Your login session", "Keeps you signed in"],
            ["Light or dark choice, and flags such as “I have seen this notice”", "Remembers your choices"],
            ["A short trail of the pages you visited, in your tab only", "Makes the back arrow return to the right page"],
            ["An offline page saved on your phone", "Shows a message when you have no connection"],
          ]}
        />
        <P>
          Maps (Mapbox) and Google sign-in may store their own information when you use them, under their own privacy policies.
          You can clear stored data any time in your browser settings, but you may then need to sign in again.
        </P>
        <P>If we ever add analytics or advertising tools, we will ask for your permission first, and tell you here.</P>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <P>We will update this page when what we do changes, and say so in the app when the change matters. The date at the top shows when it was last updated.</P>,
  },
  {
    id: "contact",
    title: "Contact us",
    body: (
      <P>
        {LEGAL.entity}, {LEGAL.address}. Email <A href={`mailto:${LEGAL.email}`}>{LEGAL.email}</A>. Phone {LEGAL.phone}.
      </P>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <P>
          This policy explains what personal data KEY AND GO collects, why, who sees it, how long we keep it, and what you can do about it. It should be read together with the
          {" "}<A href="/terms">Terms of Service</A>.
        </P>
      }
      sections={sections}
      other={{ href: "/terms", label: "Terms of Service" }}
    />
  );
}