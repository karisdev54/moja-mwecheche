import { ImageResponse } from "next/og";

export const alt = "KEY AND GO, hire a trusted driver in Nairobi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg,#312e81 0%,#4338ca 50%,#0e7490 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 700, opacity: 0.9, display: "flex" }}>KEY AND GO</div>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.05, marginTop: 24, display: "flex" }}>
          Hire a trusted driver in Nairobi
        </div>
        <div style={{ fontSize: 36, marginTop: 28, opacity: 0.9, display: "flex" }}>Verified drivers. Pay with M-Pesa.</div>
      </div>
    ),
    { ...size }
  );
}