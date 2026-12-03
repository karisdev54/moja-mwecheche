import type { Metadata } from "next";
import LegalPage, { A, P, UL, type Section } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The rules for using KEY AND GO, for customers and drivers.",
  alternates: { canonical: "/terms" },
};

const sections: Section[] = [
  {
    id: "about",
    title: "About KEY AND GO",
    body: (
      <>
        <P>
          KEY AND GO is an online platform that connects customers who want to hire a driver with independent drivers. It is run by {LEGAL.entity} (“we”, “us”),
          {" "}{LEGAL.address}, business registration {LEGAL.registration}.
        </P>
        <UL>
          <li>A customer can hire a driver who brings a car, or a driver to drive the customer’s own car.</li>
          <li>Drivers are independent. They are not our employees or agents. We check documents before a driver can take jobs (see section 7), but we do not control how a driver drives or how a trip is carried out.</li>
          <li>We provide the booking, payment, safety and support tools.</li>
        </UL>
      </>
    ),
  },
  {
    id: "who",
    title: "Who can use KEY AND GO",
    body: (
      <UL>
        <li>You must be at least 18 years old and able to make a binding agreement.</li>
        <li>Give us accurate details. Keep them up to date. Use one account per person. A phone number can be on one account only.</li>
        <li>Drivers must hold a valid Kenyan driving licence for the class of vehicle they drive, and must have the right to drive for hire where the law requires it.</li>
      </UL>
    ),
  },
  {
    id: "account",
    title: "Your account",
    body: (
      <UL>
        <li>Keep your password and your trip start code private. You are responsible for what happens on your account.</li>
        <li>You can sign up with an email and password, or with your Google account.</li>
        <li>Tell us straight away if you think someone else is using your account.</li>
        <li>We may suspend an account that looks unsafe, fraudulent or in breach of these terms (see section 11).</li>
      </UL>
    ),
  },
  {
    id: "booking",
    title: "Booking a driver",
    body: (
      <UL>
        <li>You can book <b>Now</b> (as soon as possible) or <b>Later</b> (at least one hour ahead). You choose a pickup place, which can be where you are or another place, and a destination.</li>
        <li>The price is worked out from the distance of the route from the pickup to the destination, and is shown before you confirm. The price shown when you book is the price for that booking.</li>
        <li>Drivers who are online near the pickup can see the pickup, the destination and the price before they accept. They cannot see your name or phone number until they accept.</li>
        <li>A booking is confirmed when a driver accepts and you have paid. A driver can start a trip up to 30 minutes before the booked time.</li>
        <li>When your driver arrives, you give them a four-digit start code shown in your app. Do not share the code with anyone else, and do not give it before your driver arrives.</li>
        <li>Check the pickup place and destination carefully. If you give the wrong place, the price and the trip may not match what you expected.</li>
        <li>Pay only through the app. Do not pay the driver directly, and do not agree to take a trip outside the app.</li>
      </UL>
    ),
  },
  {
    id: "payments",
    title: "Prices, payment and refunds",
    body: (
      <>
        <UL>
          <li>Payment is by M-Pesa, through Safaricom. We never see your M-Pesa PIN.</li>
          <li>The customer’s payment comes to us. We keep a service fee from each fare, and pay the driver the rest.</li>
          <li>Prices are in Kenya shillings. Any taxes that apply are included unless we say otherwise.</li>
          <li>If no driver accepts your request, nothing is charged. If we or your driver cancel a paid booking, you get a full refund.</li>
          <li>Refunds go to the M-Pesa number that paid. We aim to send them quickly, but the time also depends on Safaricom.</li>
          <li>If a payment fails, is taken twice, or looks wrong, contact us with the M-Pesa message code and we will put it right.</li>
        </UL>
      </>
    ),
  },
  {
    id: "cancel",
    title: "Cancellations",
    body: (
      <UL>
        <li>You can cancel a booking before it starts.</li>
        <li>Cancelling is free until the time shown in the app before the trip.</li>
        <li>If you cancel after paying, once your driver is committed and inside that time, a cancellation fee applies. The amount is shown in the app before you pay and again before you cancel. The fee goes to the driver, and the rest of your payment is refunded.</li>
        <li>Drivers who accept bookings and then cancel again and again may be suspended.</li>
        <li>When you book, you agree to be at the pickup place. If your driver arrives and waits the time shown in the app without meeting you, the driver may mark a no-show. The trip is cancelled, the cancellation fee applies and goes to the driver, and the rest is refunded.</li>
        <li>If your driver has not arrived within the time shown in the app after the booked time, you can cancel for a full refund. Drivers who are repeatedly late may be put on hold.</li>
      </UL>
    ),
  },
  {
    id: "drivers",
    title: "Rules for drivers",
    body: (
      <>
        <UL>
          <li><b>Verification.</b> You must upload a genuine national ID or passport and a valid driving licence. We may ask for more, such as a certificate of good conduct. We review documents by hand and may approve, refuse or re-check them at any time. Review takes approximately 48 hours.</li>
          <li><b>Your vehicle.</b> To take jobs where you bring the car, your vehicle must be verified: a logbook or sales agreement, a photo showing the registration plate, valid insurance, a valid NTSA inspection report and a PSV badge. Documents with an expiry date must stay valid. When one expires, the vehicle stops counting as verified until you upload the new one.</li>
          <li><b>The law.</b> You must follow the Traffic Act and the rules of the National Transport and Safety Authority (NTSA), keep valid insurance, and never drive under the influence of alcohol or drugs or while using a phone.</li>
          <li><b>You are independent.</b> You choose which jobs to accept. You are responsible for your fuel, vehicle costs, insurance, licences and your own taxes.</li>
          <li><b>Earnings and payouts.</b> You earn the fare minus our service fee. Earnings are held for a short period, shown on your Earnings page, so that a problem with a trip can be sorted out first, and a trip with an open report stays held until it is resolved. A minimum payout amount applies. Payouts are sent to the M-Pesa number on your profile. We may hold or reduce a payout in cases of fraud, a dispute, a refund owed to a customer, or a legal requirement.</li>
          <li><b>Location.</b> While you are online, your position is shared with customers on a trip with you. Go offline when you are not working.</li>
        </UL>
      </>
    ),
  },
  {
    id: "conduct",
    title: "Rules for everyone",
    body: (
      <>
        <P>You agree not to:</P>
        <UL>
          <li>break the law, or ask or help anyone else to;</li>
          <li>harass, threaten, hurt or discriminate against anyone. Everyone is treated equally whatever their ethnic or social origin, sex, religion, disability, or other personal characteristic;</li>
          <li>upload fake or stolen documents, or use another person’s identity or vehicle;</li>
          <li>misuse the start code, take payments outside the app, or try to avoid our fees;</li>
          <li>interfere with the service, test its security without our permission, or use it to send harmful code or spam.</li>
        </UL>
      </>
    ),
  },
  {
    id: "safety",
    title: "Safety",
    body: (
      <UL>
        <li>In danger, call <b>999</b> or <b>112</b> first. The Safety button in the app can alert us and share your trip details, but it is not an emergency service, and we may not be able to reach you in time.</li>
        <li>Check that the driver’s name, photo and car plate match what the app shows before you get in.</li>
        <li>A “verified” tick means we checked the documents we received. It is not a promise about how a person will behave.</li>
      </UL>
    ),
  },
  {
    id: "content",
    title: "Ratings, reports and what you post",
    body: (
      <UL>
        <li>Ratings and comments must be honest and respectful. We may remove abusive or false content.</li>
        <li>Use the Report a problem page for anything that goes wrong. We review reports, and may take action against any account.</li>
        <li>You keep ownership of what you upload, such as your picture. You allow us to use it to run the service, for example to show your photo to the person you are booked with.</li>
      </UL>
    ),
  },
  {
    id: "ending",
    title: "Suspension, ending and deleting your account",
    body: (
      <>
        <UL>
          <li>You can delete your account at any time from your Profile. Deletion is blocked while a trip is under way, a payment is still being processed, a refund is waiting, or we owe you money. Once those are cleared, deletion goes ahead.</li>
          <li>Deleting your account erases your login, profile, picture, documents and ratings. Payment records for paid trips are kept without your name and contact details, because other people and our accounts depend on them (see the <A href="/privacy">Privacy Policy</A>).</li>
          <li>We may suspend or end an account for breaking these terms, for safety, fraud, or because the law requires it. Where we can, we will tell you why. You can ask us to review the decision by contacting support.</li>
        </UL>
      </>
    ),
  },
  {
    id: "liability",
    title: "Our responsibility",
    body: (
      <>
        <UL>
          <li>We take reasonable care to run the platform, but we cannot promise that it will always work without interruption. Networks, phones, maps and M-Pesa can fail, and we are not responsible for problems outside our control.</li>
          <li>Trips are carried out by independent drivers. We are not responsible for the acts of drivers or customers, except where the law makes us responsible.</li>
          <li>Vehicle insurance is the responsibility of the vehicle owner. Check that the cover suits your trip.</li>
          <li>Nothing in these terms limits any liability that cannot be limited by law, including liability for death or personal injury caused by negligence, or for fraud.</li>
          <li>Subject to that, our total liability to you for any one booking is limited to the amount you paid for that booking.</li>
        </UL>
      </>
    ),
  },
  {
    id: "rights",
    title: "Your rights, and the Constitution",
    body: (
      <>
        <P>
          Nothing in these terms takes away rights you have under Kenyan law as a consumer. We intend these terms to be read in a way that respects the Constitution of Kenya, 2010,
          including the right to equality and freedom from discrimination (Article 27), the right to privacy (Article 31) and consumer rights (Article 46).
        </P>
        <P>
          How we handle personal data is explained in the <A href="/privacy">Privacy Policy</A>.
        </P>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: (
      <UL>
        <li>We may update the service and these terms. When a change matters, we will tell you in the app before it starts, and may ask you to accept the new version.</li>
        <li>If you keep using KEY AND GO after a change starts, you accept it. If you do not agree, you can delete your account.</li>
      </UL>
    ),
  },
  {
    id: "disputes",
    title: "Complaints, disputes and governing law",
    body: (
      <UL>
        <li>If something goes wrong, tell us first at {LEGAL.email}, or use Report a problem in the app. We aim to reply within 14 days.</li>
        <li>These terms are governed by the laws of Kenya. If we cannot settle a dispute together, the courts of Kenya can decide it. Your rights as a consumer under the Consumer Protection Act, 2012 are not affected.</li>
        <li>If one part of these terms cannot be enforced, the rest still applies. If we do not enforce a term straight away, we have not given it up.</li>
      </UL>
    ),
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

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <>
          <P>
            These terms are the agreement between you and us about your use of the KEY AND GO website and app. By creating an account or using KEY AND GO, you agree to them.
            If you do not agree, please do not use it.
          </P>
          <P>
            Please read them together with our <A href="/privacy">Privacy Policy</A>.
          </P>
        </>
      }
      sections={sections}
      other={{ href: "/privacy", label: "Privacy Policy" }}
    />
  );
}