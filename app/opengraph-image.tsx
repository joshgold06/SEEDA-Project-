import { ImageResponse } from "next/og";

// The preview card shown when the site's link is pasted into a message, LinkedIn or Slack.

export const alt = "EPCMst: find the capital projects worth calling about, before the request for proposals goes out.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0f2238", color: "white", padding: "64px 72px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="67" viewBox="130 140 440 460">
            <polygon fill="#3b9be3" points="147,283 358,160 541,275 440,277 358,227 205,314 215,477 265,509 267,577 160,508" />
          </svg>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 56, fontWeight: 700 }}>
            <span style={{ color: "#a9c1e4" }}>EPCM</span>
            <span style={{ color: "#3b9be3", fontSize: 40 }}>st</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.12, maxWidth: 1000 }}>Find the capital projects worth calling about, before the RFP.</div>
          <div style={{ fontSize: 28, color: "rgba(255,255,255,0.72)", lineHeight: 1.35, maxWidth: 1000 }}>
            Public records and news across Western Canada and Ontario, scored, researched and drafted for SEEDA&apos;s specialist network.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 22, color: "rgba(255,255,255,0.55)" }}>epcmst.vercel.app</div>
      </div>
    ),
    { ...size }
  );
}
