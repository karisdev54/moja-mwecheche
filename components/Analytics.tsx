"use client";
import Script from "next/script";
import { ADS_ID, GA_ID, useConsent } from "@/lib/consent";

export default function Analytics() {
  const { consent } = useConsent();
  const ga = consent?.analytics && GA_ID ? GA_ID : "";
  const ads = consent?.marketing && ADS_ID ? ADS_ID : "";
  const first = ga || ads;
  if (!first) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${first}`} strategy="afterInteractive" />
      <Script id="gtag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
${ga ? `gtag('config', '${ga}');` : ""}
${ads ? `gtag('config', '${ads}');` : ""}`}
      </Script>
    </>
  );
}